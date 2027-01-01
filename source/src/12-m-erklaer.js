/* vizfoo · Module: Abläufe und Erklärungen (15) */
'use strict';

(() => {
  const fb = (v) => v === true || v === 'true' || v === 'ja' || v === 1 || v === '1';

  /* ================================================================ 36 Angriffsablauf in zwei Bahnen */
  GS.modul({
    key: 'angriffsablauf', gruppe: 'ablauf', name: 'Angriffsablauf in zwei Bahnen', symbol: 'akteur',
    kurz: 'Phasen eines Angriffs oben, die Verteidigung darunter; Erkennungspunkte werden sichtbar.',
    felder: [{ k: 'phasen', typ: 'liste', label: 'Phasen', sub: [{ k: 'phase', typ: 'text', label: 'Phase' }, { k: 'angreifer', typ: 'text', label: 'Angreifer tut' }, { k: 'technik', typ: 'text', label: 'Technik (ATT&CK)' }, { k: 'verteidigung', typ: 'text', label: 'Verteidigung tut' }, { k: 'erkannt', typ: 'bool', label: 'Erkannt' }] },
      { k: 'bahnA', typ: 'text', label: 'Bezeichnung obere Bahn', std: 'Angreifer' }, { k: 'bahnV', typ: 'text', label: 'Bezeichnung untere Bahn', std: 'Verteidigung' }],
    plaene: [['phase', 'Phase für Phase'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Angriff wird in der dritten Phase erkannt, eine Phase vor dem Datenabfluss', untertitel: 'Ablauf eines Ransomware-Angriffs und die Antwort der Verteidigung', quelle: 'Übungsszenario nach MITRE ATT&CK, Beispiel',
      felder: { phasen: [
        { phase: 'Erstzugriff', angreifer: 'Phishing mit Link zu gefälschter Anmeldeseite', technik: 'T1566', verteidigung: 'Meldung durch Mitarbeiterin, Link gesperrt', erkannt: false },
        { phase: 'Zugangsdaten', angreifer: 'Sitzungs-Token abgegriffen', technik: 'T1539', verteidigung: 'Anmeldung aus neuem Land fällt nicht auf', erkannt: false },
        { phase: 'Ausbreitung', angreifer: 'Anmeldung am Server per Fernwartung', technik: 'T1021', verteidigung: 'Erkennungsregel schlägt an, SOC eskaliert', erkannt: true },
        { phase: 'Datenabfluss', angreifer: 'Daten in Cloud-Speicher kopiert', technik: 'T1567', verteidigung: 'Konto gesperrt, Verbindung blockiert', erkannt: true },
        { phase: 'Wirkung', angreifer: 'Verschlüsselung gestartet', technik: 'T1486', verteidigung: 'Systeme isoliert, Wiederanlauf aus Sicherung', erkannt: true }] }
    },
    build(g, B) {
      const T = B.T, pl = B.liste('phasen'); if (!pl.length) return B.warnung('Keine Phasen.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = pl.length;
      const laneW = GS.max([B.f('bahnA', ''), B.f('bahnV', '')].map((t) => GS.textW(t, lab, 700, T))) + 30;
      const gap = 36, cw = (box.w - laneW - gap * (n - 1)) / n, x0 = box.x + laneW;
      const headH = lab * 2, midH = 74, cardH = (box.h - headH - midH - 20) / 2;
      const yA = box.y + headH + 10, yM = yA + cardH, yV = yM + midH;
      const ya = { st: 0 };
      B.text(Object.assign({ id: 'bahnA', x: box.x, y: yA, w: laneW - 18, h: cardH, text: B.f('bahnA', ''), size: lab, weight: 700, color: GS.textFarbe(T.c.grenze, T), va: 'middle', dim: false }, ya));
      B.text(Object.assign({ id: 'bahnV', x: box.x, y: yV, w: laneW - 18, h: cardH, text: B.f('bahnV', ''), size: lab, weight: 700, color: 'title', va: 'middle', dim: false }, ya));
      B.line({ id: 'mitte', x1: x0, y1: yM + midH / 2, x2: box.x + box.w, y2: yM + midH / 2, stroke: 'line', sw: 2, dash: 'dash', st: 0, dim: false, role: 'achse' });
      pl.forEach((p, i) => {
        const x = x0 + i * (cw + gap), st = B.plan === 'phase' ? i + 1 : 0; if (B.plan === 'phase') { B.schritt(i + 1, p.phase); B.hebe(i + 1, ['ph:' + i]); }
        const base = { st, ord: 0, hgrp: 'ph:' + i };
        B.rect(Object.assign({ id: 'ph:' + i + ':h', x, y: box.y, w: cw, h: headH - 6, fill: 'panel2', rx: 4 }, base));
        B.text(Object.assign({ id: 'ph:' + i + ':ht', x: x + 10, y: box.y, w: cw - 20, h: headH - 6, text: (i + 1) + '  ' + (p.phase || ''), size: lab, weight: 700, color: 'title', va: 'middle', bind: 'felder.phasen.' + i + '.phase' }, base));
        GS.karte(B, { id: 'ph:' + i + ':a', x, y: yA, w: cw, h: cardH, fill: 'bg', stroke: 'grenze', sw: 2, titel: p.technik || '', text: p.angreifer, titelSize: sm, textSize: lab, titelColor: GS.textFarbe(T.c.grenze, T), st, ord: 1, pad: 16, bindText: 'felder.phasen.' + i + '.angreifer', base: { hgrp: 'ph:' + i } });
        const det = fb(p.erkannt);
        GS.karte(B, { id: 'ph:' + i + ':v', x, y: yV, w: cw, h: cardH, fill: det ? 'panel2' : 'panel3', text: p.verteidigung, textSize: lab, textColor: det ? 'text' : 'muted', st, ord: 2, pad: 16, akzent: det ? 'primary' : null, bindText: 'felder.phasen.' + i + '.verteidigung', base: { hgrp: 'ph:' + i } });
        const cx = x + cw / 2, cy = yM + midH / 2;
        if (det) {
          B.line(Object.assign({ id: 'ph:' + i + ':d', x1: cx, y1: yA + cardH, x2: cx, y2: yV, stroke: 'primary', sw: 3, arrow: 'end', ord: 3, dl: 0.3, ef: 'zeichnen', role: 'connector' }, base));
          GS.badge(B, { id: 'ph:' + i + ':e', cx, cy, r: 26, fill: 'primary', ref: 'erkennung', color: T.c.onPrimary, base: Object.assign({}, base, { ord: 4, dl: 0.5, tip: GS.tip(B.t('Erkannt in Phase {n}', { n: i + 1 }), [p.verteidigung]) }) });
        } else B.text(Object.assign({ id: 'ph:' + i + ':n', x: cx, y: cy - sm * 0.6, anchor: 'middle', text: B.t('nicht erkannt'), size: sm, color: 'muted', ord: 3, dl: 0.3, fill: T.c.bg }, base));
        if (i < n - 1) B.line(Object.assign({ id: 'ph:' + i + ':k', x1: x + cw + 4, y1: yA + cardH / 2, x2: x + cw + gap - 4, y2: yA + cardH / 2, stroke: 'grenze', sw: 3, arrow: 'end', ord: 5, ef: 'zeichnen', role: 'connector' }, base));
      });
    }
  });

  /* ================================================================ 37 Zeitstrahl eines Vorfalls */
  const zeitWert = (s) => {
    s = String(s || '').trim(); let m;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(s))) return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) / 6e4;
    if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?:,?\s*(\d{1,2}):(\d{2}))?/.exec(s))) return Date.UTC(m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : 2026, +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)) / 6e4;
    if ((m = /^(?:tag|day)\s*(\d+)\s*,?\s*(\d{1,2}):(\d{2})/i.exec(s))) return (+m[1]) * 1440 + (+m[2]) * 60 + (+m[3]);
    if ((m = /^(\d{1,2}):(\d{2})/.exec(s))) return (+m[1]) * 60 + (+m[2]);
    if ((m = /^(?:tag|day)\s*(\d+)/i.exec(s))) return (+m[1]) * 1440;
    return null;
  };
  GS.zeitWert = zeitWert;
  GS.modul({
    key: 'zeitstrahl', gruppe: 'plan', name: 'Zeitstrahl eines Vorfalls', symbol: 'frist',
    kurz: 'Ereignisse auf einer Zeitachse, abwechselnd oben und unten, mit Phasen darunter.',
    felder: [{ k: 'ereignisse', typ: 'liste', label: 'Ereignisse', sub: [{ k: 'zeit', typ: 'text', label: 'Zeit (z. B. 08:12, 2026-03-04 oder Tag 2 09:00)' }, { k: 'titel', typ: 'text', label: 'Titel' }, { k: 'text', typ: 'text', label: 'Beschreibung' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['info', 'Information'], ['alarm', 'Alarm'], ['massnahme', 'Maßnahme'], ['meilenstein', 'Meilenstein']] }] },
      { k: 'phasen', typ: 'liste', label: 'Phasen (optional)', sub: [{ k: 'von', typ: 'text', label: 'Von (Zeit)' }, { k: 'bis', typ: 'text', label: 'Bis (Zeit)' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }] },
      { k: 'massstab', typ: 'auswahl', label: 'Maßstab', std: 'zeit', opt: [['zeit', 'Zeitgetreu (wenn Zeiten lesbar)'], ['gleich', 'Gleichmäßige Abstände']] }],
    plaene: [['einzeln', 'Ereignis für Ereignis'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwischen erstem Alarm und Eindämmung vergingen 2 Stunden und 40 Minuten', untertitel: 'Zeitstrahl des Sicherheitsvorfalls vom 14. Mai 2026', quelle: 'Vorfallbericht, Beispiel',
      felder: { massstab: 'zeit', ereignisse: [
        { zeit: '06:52', titel: 'Erster Zugriff', text: 'Anmeldung mit gestohlenem Token', art: 'info' }, { zeit: '07:31', titel: 'Alarm im SIEM', text: 'Unmögliche Reise erkannt', art: 'alarm' },
        { zeit: '08:05', titel: 'SOC eskaliert', text: 'Bereitschaft informiert', art: 'massnahme' }, { zeit: '09:20', titel: 'Konto gesperrt', text: 'Token widerrufen', art: 'massnahme' },
        { zeit: '10:11', titel: 'Eindämmung', text: 'Zwei Server isoliert', art: 'meilenstein' }, { zeit: '13:40', titel: 'Meldung an Aufsicht', text: 'Erstmeldung nach NIS2', art: 'meilenstein' }],
        phasen: [{ von: '06:52', bis: '07:31', text: 'Verweildauer' }, { von: '07:31', bis: '10:11', text: 'Reaktion bis Eindämmung' }] }
    },
    build(g, B) {
      const T = B.T, el = B.liste('ereignisse'); if (!el.length) return B.warnung('Keine Ereignisse.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = el.length;
      const tv = el.map((e) => zeitWert(e.zeit)), prop = B.f('massstab', 'zeit') === 'zeit' && tv.every((v) => v != null) && GS.max(tv) > GS.min(tv);
      const cw = Math.min(300, (box.w / Math.max(1, n)) * 1.75);
      const xA = box.x + cw / 2, xB = box.x + box.w - cw / 2;
      const xs = prop ? GS.lin(GS.min(tv), GS.max(tv), xA, xB) : null;
      const xOf = (i) => (prop ? xs(tv[i]) : (n === 1 ? (xA + xB) / 2 : xA + i * (xB - xA) / (n - 1)));
      const pl = B.liste('phasen'), phH = pl.length ? lab * 2.1 * pl.length + 10 : 0;
      const ay = box.y + (box.h - phH) / 2;
      const col = { info: T.c.lineStrong, alarm: T.c.neg, massnahme: T.c.primary, meilenstein: T.c.accent };
      const sym = { info: 'protokoll', alarm: 'vorfall', massnahme: 'werkzeug', meilenstein: 'meilenstein' };
      B.line({ id: 'achse', x1: box.x, y1: ay, x2: box.x + box.w, y2: ay, stroke: 'achse', sw: 4, arrow: 'end', st: 0, dim: false, role: 'achse', ef: 'aufdecken' });
      const ch = GS.max(el.map((e) => GS.karteH(B, { w: cw, titel: (e.zeit ? e.zeit + '  ' : '') + (e.titel || ''), text: e.text, titelSize: lab, textSize: sm, pad: 14 })));
      /* Karten je Seite waagerecht entzerren; Führungslinien rechtwinklig */
      const side = el.map((_, i) => (i % 2 === 0 ? 'o' : 'u')), cxs = el.map((_, i) => xOf(i));
      ['o', 'u'].forEach((sd) => {
        const idx = el.map((_, i) => i).filter((i) => side[i] === sd).sort((a, b) => xOf(a) - xOf(b));
        let prev = -1e9; idx.forEach((i) => { cxs[i] = Math.max(xOf(i), prev + cw + 18); prev = cxs[i]; });
        let next = 1e9; idx.slice().reverse().forEach((i) => { cxs[i] = Math.min(cxs[i], next - cw - 18, box.x + box.w - cw / 2); next = cxs[i]; });
        idx.forEach((i) => { cxs[i] = Math.max(cxs[i], box.x + cw / 2); });
      });
      el.forEach((e, i) => {
        const x = xOf(i), art = e.art || 'info', c = col[art] || T.c.primary, up = side[i] === 'o', cx = cxs[i];
        const st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, (e.zeit ? e.zeit + ' ' : '') + (e.titel || ''));
        const stem = 70, cy = up ? ay - stem - ch : ay + stem, ym = up ? ay - stem / 2 : ay + stem / 2;
        const base = { st, ord: 0, tip: GS.tip((e.zeit || '') + '  ' + (e.titel || ''), [e.text]) };
        const pts = Math.abs(cx - x) < 1 ? [[x, ay], [x, up ? cy + ch : cy]] : [[x, ay], [x, ym], [cx, ym], [cx, up ? cy + ch : cy]];
        B.poly(Object.assign({ id: 'ev:' + i + ':s', pts, stroke: c, sw: 2, ef: 'zeichnen' }, base));
        B.circle(Object.assign({ id: 'ev:' + i + ':p', cx: x, cy: ay, r: art === 'meilenstein' ? 14 : 11, fill: c, stroke: 'bg', sw: 3, ef: 'wachsen', wvon: 0 }, base));
        GS.karte(B, { id: 'ev:' + i + ':k', x: cx - cw / 2, y: cy, w: cw, h: ch, fill: 'panel3', akzent: c, titel: (e.zeit ? e.zeit + '  ' : '') + (e.titel || ''), text: e.text, titelSize: lab, textSize: sm, pad: 14, titelLines: 2, st, ord: 1, bindText: 'felder.ereignisse.' + i + '.text', base: { tip: base.tip } });
      });
      pl.forEach((p, j) => {
        const a = zeitWert(p.von), b = zeitWert(p.bis); if (a == null || b == null || !prop) return;
        const x1 = xs(a), x2 = xs(b), y = box.y + box.h - phH + 10 + j * lab * 2.1;
        const st = B.plan === 'einzeln' ? n + 1 : 0; if (B.plan === 'einzeln') B.schritt(n + 1, B.t('Phasen'));
        const mins = b - a, dauer = mins >= 1440 ? B.t('{n} Tage', { n: GS.fmt(mins / 1440, 1) }) : (mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60 ? Math.round(mins % 60) + ' min' : '') : Math.round(mins) + ' min');
        B.rect({ id: 'pha:' + j, x: x1, y: y + j * 0, w: Math.max(4, x2 - x1), h: lab * 1.6, fill: j % 2 ? T.seq[2] : T.seq[1], rx: 4, st, ord: j, ef: 'wachsen', ori: 'links', tip: GS.tip(p.text, [dauer]) });
        const ptxt = (p.text || '') + '  ·  ' + dauer.trim(), ptw = GS.textW(ptxt, sm, 700, T) + 20, innen = ptw <= x2 - x1;
        B.text({ id: 'pha:' + j + ':t', x: innen ? x1 + 10 : x2 + 12, y: y, w: innen ? x2 - x1 - 20 : ptw, h: lab * 1.6, text: ptxt, size: sm, weight: 700, color: innen ? GS.auf(j % 2 ? T.seq[2] : T.seq[1], T) : 'text', va: 'middle', st, ord: j, dl: 0.3, maxLines: 1 });
      });
    }
  });

  /* ================================================================ 38 Prinzipbild Schritt für Schritt */
  GS.modul({
    key: 'prinzip', gruppe: 'ablauf', name: 'Prinzipbild Schritt für Schritt', symbol: 'prozess',
    kurz: 'Ein Prinzip in nummerierten Schritten erklärt, der Weg baut sich auf.',
    felder: [{ k: 'schritte', typ: 'liste', label: 'Schritte', sub: [{ k: 'titel', typ: 'text', label: 'Titel' }, { k: 'text', typ: 'area', label: 'Erklärung' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }] }],
    plaene: [['einzeln', 'Schritt für Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Phishing-resistente Anmeldung bindet den Schlüssel an die echte Website', untertitel: 'So funktioniert die Anmeldung mit Passkey (FIDO2)', quelle: 'FIDO Alliance, vereinfacht',
      felder: { schritte: [
        { titel: 'Website fordert an', text: 'Der Dienst sendet eine zufällige Aufgabe, gebunden an seine Adresse.', symbol: 'cloud' }, { titel: 'Gerät prüft Adresse', text: 'Der Browser gibt die echte Adresse mit; eine Fälschung erhält keine Antwort.', symbol: 'sicht' },
        { titel: 'Nutzer bestätigt', text: 'Fingerabdruck oder PIN entsperrt den privaten Schlüssel lokal.', symbol: 'identitaet' }, { titel: 'Signatur zurück', text: 'Das Gerät signiert die Aufgabe; der Schlüssel verlässt es nie.', symbol: 'geheimnis' },
        { titel: 'Dienst prüft', text: 'Mit dem hinterlegten öffentlichen Schlüssel wird die Signatur geprüft.', symbol: 'erfuellt' }] }
    },
    build(g, B) {
      const T = B.T, sl = B.liste('schritte'); if (!sl.length) return B.warnung('Keine Schritte.');
      const box = B.box, lab = B.fs('label'), txt = B.fs('text'), n = sl.length;
      const cw = box.w / n, r = Math.min(46, cw * 0.18);
      const tH = GS.max(sl.map((q) => B.mass(q.titel || '', txt, 700, cw - 28).h + 10 + B.mass(q.text || '', lab, 400, cw - 28).h)), totH = 70 + 2 * r + 24 + tH, oy = Math.max(0, (box.h - totH) / 2), cy = box.y + oy + 70 + r;
      sl.forEach((s, i) => {
        const cx = box.x + i * cw + cw / 2, st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') { B.schritt(i + 1, s.titel); }
        const base = { st, ord: 0, tip: GS.tip((i + 1) + '. ' + (s.titel || ''), [s.text]) };
        if (i > 0) B.line(Object.assign({ id: 'pr:' + i + ':l', x1: cx - cw + r + 6, y1: cy, x2: cx - r - 6, y2: cy, stroke: 'lineStrong', sw: 4, arrow: 'end', ef: 'zeichnen', role: 'connector' }, base));
        if (s.symbol) B.icon(Object.assign({ id: 'pr:' + i + ':i', x: cx - 26, y: cy - r - 66, s: 52, ref: s.symbol, ord: 1, dl: 0.2 }, base));
        B.circle(Object.assign({ id: 'pr:' + i + ':k', cx, cy, r, fill: 'primary', ord: 1, ef: 'wachsen', wvon: 0, dl: 0.2 }, base));
        B.text(Object.assign({ id: 'pr:' + i + ':n', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, text: String(i + 1), size: Math.round(r * 0.9), weight: 700, color: T.c.onPrimary, align: 'center', va: 'middle', ord: 1, dl: 0.3 }, base));
        const t = B.text(Object.assign({ id: 'pr:' + i + ':t', x: cx - cw / 2 + 14, y: cy + r + 24, w: cw - 28, text: s.titel || '', size: txt, weight: 700, color: 'title', align: 'center', ord: 2, dl: 0.35, bind: 'felder.schritte.' + i + '.titel' }, base));
        B.text(Object.assign({ id: 'pr:' + i + ':x', x: cx - cw / 2 + 14, y: t.y + t.h + 10, w: cw - 28, h: box.y + box.h - t.y - t.h - 10, text: s.text || '', size: lab, align: 'center', ord: 3, dl: 0.45, bind: 'felder.schritte.' + i + '.text' }, base));
      });
    }
  });

  /* ================================================================ 39 Lupe */
  GS.modul({
    key: 'lupe', gruppe: 'ablauf', name: 'Ausschnitt vergrößern (Lupe)', symbol: 'hunting',
    kurz: 'Aus einer Übersicht wird ein Element herausgelöst und im Detail gezeigt, wahlweise mit Kamerafahrt.',
    felder: [{ k: 'teile', typ: 'strs', label: 'Elemente der Übersicht (; getrennt)', std: '' }, { k: 'fokus', typ: 'zahl', label: 'Element in der Lupe (Nummer)', std: 1 },
      { k: 'detailTitel', typ: 'text', label: 'Titel in der Lupe', std: '' }, { k: 'details', typ: 'strs', label: 'Details (; getrennt)', std: '' }, { k: 'kamera', typ: 'bool', label: 'Am Ende in die Lupe fahren', std: false }],
    plaene: [['std', 'Übersicht, Auswahl, Lupe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Im Prozess Zahlungsverkehr steckt das größte Einzelrisiko: die manuelle Freigabe', untertitel: 'Prozesslandkarte mit Detail zum Zahlungsverkehr', quelle: 'Prozessrisikoanalyse, Beispiel',
      felder: { teile: 'Kontoeröffnung;Kundenstamm;Zahlungsverkehr;Auftragserfassung;Abrechnung;Meldewesen;Reklamation;Archivierung;Kündigung', fokus: 3, detailTitel: 'Zahlungsverkehr im Detail', details: 'Freigabe im Vier-Augen-Prinzip, aber per E-Mail;Grenzwert 50.000 Euro;Keine technische Sperre bei Änderung der Bankverbindung;Prüfung erst am Folgetag', kamera: false }
    },
    build(g, B) {
      const T = B.T, teile = GS.strs(B.f('teile', '')); if (!teile.length) return B.warnung('Keine Elemente.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = teile.length, f = GS.clamp(Math.round(B.fn('fokus', 1)) - 1, 0, n - 1);
      const lw = box.w * 0.48, cols = Math.ceil(Math.sqrt(n * 1.3)), rows = Math.ceil(n / cols), gp = 16;
      const cw = (lw - gp * (cols - 1)) / cols, ch = Math.min(120, (box.h - gp * (rows - 1)) / rows), y0 = box.y + (box.h - rows * ch - (rows - 1) * gp) / 2;
      const s1 = B.plan === 'alles' ? 0 : 1, s2 = B.plan === 'alles' ? 0 : 2;
      B.schritt(0, B.t('Übersicht')); B.schritt(1, B.t('Auswahl')); B.schritt(2, B.t('Lupe'));
      let fr = null;
      teile.forEach((t, i) => {
        const x = box.x + (i % cols) * (cw + gp), y = y0 + Math.floor(i / cols) * (ch + gp); if (i === f) fr = { x, y, w: cw, h: ch };
        B.rect({ id: 'tl:' + i, x, y, w: cw, h: ch, fill: 'panel2', rx: 4, st: 0, ord: i, zv: i === f ? { [s1]: { fill: T.c.primary } } : undefined });
        B.text({ id: 'tl:' + i + ':t', x: x + 12, y, w: cw - 24, h: ch, text: t, size: lab, weight: 700, color: 'text', align: 'center', va: 'middle', st: 0, ord: i, zv: i === f ? { [s1]: { color: T.c.onPrimary } } : undefined });
      });
      const R = Math.min(box.h / 2 - 10, (box.w - lw) * 0.42), ccx = box.x + box.w - R - 10, ccy = box.y + box.h / 2;
      /* rechtwinkliger Verbinder vom Element zur Lupe */
      const ex = ccx - R, gx = box.x + lw + Math.max(24, (ex - box.x - lw) / 2), letzte = (f % cols) === cols - 1 || f === n - 1;
      const pts = letzte ? [[fr.x + fr.w, fr.y + fr.h / 2], [gx, fr.y + fr.h / 2], [gx, ccy], [ex, ccy]] : [[fr.x + fr.w / 2, fr.y + fr.h], [fr.x + fr.w / 2, fr.y + fr.h + gp / 2], [gx, fr.y + fr.h + gp / 2], [gx, ccy], [ex, ccy]];
      B.poly({ id: 'lupe:l1', pts: GS.cleanPts ? GS.cleanPts(pts) : pts, stroke: 'primary', sw: 3, arrow: 'end', st: s2, ord: 0, ef: 'zeichnen', role: 'connector' });
      B.circle({ id: 'lupe', cx: ccx, cy: ccy, r: R, fill: 'bg', stroke: 'primary', sw: 6, st: s2, ord: 1, ef: 'wachsen', wvon: 0.1 });
      const dt = B.f('detailTitel', teile[f]), det = GS.strs(B.f('details', ''));
      const iw = R * 1.45, ix = ccx - iw / 2;
      const th = B.mass(dt, lab, 700, iw).h, dh = det.map((d) => B.mass('– ' + d, sm, 400, iw).h), tot = th + 14 + GS.sum(dh) + 8 * det.length;
      let y = ccy - tot / 2;
      const t = B.text({ id: 'lupe:t', x: ix, y, w: iw, text: dt, size: lab, weight: 700, color: 'title', align: 'center', st: s2, ord: 2, dl: 0.3, bind: 'felder.detailTitel' }); y += t.h + 14;
      det.forEach((d, i) => { const e = B.text({ id: 'lupe:d' + i, x: ix, y, w: iw, text: '– ' + d, size: sm, st: s2, ord: 3 + i, ef: 'gleiten', dl: 0.4 }); y += e.h + 8; });
      if (B.fb('kamera', false) && B.plan !== 'alles') { B.schritt(3, B.t('Detail')); B.root.stepKamera[3] = { x: ccx - R * 1.95, y: ccy - R * 1.1, w: R * 3.9, h: R * 3.9 * B.H / B.W > R * 2.2 ? R * 3.9 : R * 3.9 }; const k = B.root.stepKamera[3]; k.h = k.w * B.H / B.W; k.y = ccy - k.h / 2; k.x = ccx - k.w / 2; B.rect({ id: 'lupe:anker', x: ccx - 1, y: ccy - 1, w: 2, h: 2, fill: null, st: 3, dim: false }); }
    }
  });

  /* ================================================================ 40 Explosionsdarstellung */
  GS.modul({
    key: 'explosion', gruppe: 'ablauf', name: 'Explosionsdarstellung', symbol: 'architektur',
    kurz: 'Ein Ganzes fährt in seine Teile auseinander, jedes Teil wird erklärt.',
    felder: [{ k: 'ganzes', typ: 'text', label: 'Bezeichnung des Ganzen', std: '' }, { k: 'teile', typ: 'liste', label: 'Teile (von oben nach unten)', sub: [{ k: 'text', typ: 'text', label: 'Teil' }, { k: 'beschreibung', typ: 'text', label: 'Erklärung' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }] }],
    plaene: [['std', 'Ganzes, dann Teile'], ['einzeln', 'Ganzes, dann je Teil'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Eine KI-Anwendung besteht aus fünf Schichten, jede braucht eigene Kontrollen', untertitel: 'Aufbau einer RAG-Anwendung auf einer Unternehmensplattform', quelle: 'KI-Referenzarchitektur, Beispiel',
      felder: { ganzes: 'KI-Assistent für Kundenanfragen', teile: [
        { text: 'Oberfläche', beschreibung: 'Eingabe, Ausgabe, Kennzeichnung als KI', symbol: 'assistent' }, { text: 'Orchestrierung', beschreibung: 'Prompt-Vorlagen, Filter gegen Prompt Injection', symbol: 'automatisierung' },
        { text: 'Sprachmodell', beschreibung: 'Gehostet in der EU, ohne Training mit Kundendaten', symbol: 'modell' }, { text: 'Wissensbasis', beschreibung: 'Dokumente mit Berechtigungen der Nutzenden', symbol: 'daten' },
        { text: 'Plattform', beschreibung: 'Identität, Protokollierung, Schlüsselverwaltung', symbol: 'plattform' }] }
    },
    build(g, B) {
      const T = B.T, tl = B.liste('teile'); if (!tl.length) return B.warnung('Keine Teile.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), n = tl.length;
      const bw = Math.min(520, box.w * 0.36), gap = 26, bh = Math.min(96, (box.h - gap * (n - 1)) / n);
      const xA = box.x + (box.w - bw) / 2, xE = box.x + 20, y0A = box.y + (box.h - n * bh) / 2, y0E = box.y + (box.h - n * bh - (n - 1) * gap) / 2;
      const ex = B.plan === 'alles' ? 0 : 1;
      B.schritt(0, B.f('ganzes', B.t('Das Ganze'))); if (B.plan === 'std') B.schritt(1, B.t('Die Teile'));
      const cols = tl.map((_, i) => GS.mix(T.c.primary, T.c.bg, 0.15 + i * (0.6 / Math.max(1, n - 1))));
      tl.forEach((t, i) => {
        const stE = B.plan === 'einzeln' ? i + 1 : ex; if (B.plan === 'einzeln') B.schritt(i + 1, t.text);
        const yA = y0A + i * bh, yE = y0E + i * (bh + gap), c = cols[i], fc = GS.auf(c, T);
        const zvR = B.plan === 'alles' ? undefined : { [stE]: { x: xE, y: yE, rx: 6 } };
        const base = { st: 0, ord: i, tip: GS.tip(t.text, [t.beschreibung]) };
        B.rect(Object.assign({ id: 'teil:' + i, x: B.plan === 'alles' ? xE : xA, y: B.plan === 'alles' ? yE : yA, w: bw, h: bh, fill: c, stroke: 'bg', sw: 2, rx: B.plan === 'alles' ? 6 : 0, zv: zvR, zvdl: i * 0.08 }, base));
        if (t.symbol) B.icon(Object.assign({ id: 'teil:' + i + ':i', x: (B.plan === 'alles' ? xE : xA) + 20, y: (B.plan === 'alles' ? yE : yA) + (bh - 40) / 2, s: 40, ref: t.symbol, color: fc, akzent: fc, zv: B.plan === 'alles' ? undefined : { [stE]: { x: xE + 20, y: yE + (bh - 40) / 2 } }, zvdl: i * 0.08 }, base));
        B.text(Object.assign({ id: 'teil:' + i + ':t', x: (B.plan === 'alles' ? xE : xA) + (t.symbol ? 76 : 20), y: B.plan === 'alles' ? yE : yA, w: bw - (t.symbol ? 96 : 40), h: bh, text: t.text || '', size: txt, weight: 700, color: fc, va: 'middle', zv: B.plan === 'alles' ? undefined : { [stE]: { x: xE + (t.symbol ? 76 : 20), y: yE } }, zvdl: i * 0.08, bind: 'felder.teile.' + i + '.text' }, base));
        const lx = xE + bw + 20, tx = lx + 70;
        B.line({ id: 'teil:' + i + ':l', x1: lx, y1: yE + bh / 2, x2: tx - 14, y2: yE + bh / 2, stroke: 'lineStrong', sw: 2, st: stE, ord: i, dl: 0.8, ef: 'zeichnen', role: 'connector' });
        B.text({ id: 'teil:' + i + ':b', x: tx, y: yE, w: box.x + box.w - tx, h: bh, text: t.beschreibung || '', size: lab, va: 'middle', st: stE, ord: i, dl: 0.9, ef: 'gleiten', ori: 'links', bind: 'felder.teile.' + i + '.beschreibung' });
      });
      if (B.f('ganzes') && B.plan !== 'alles') B.text({ id: 'ganzes', x: xA, y: y0A - lab * 1.8, w: bw, text: B.f('ganzes'), size: lab, weight: 700, color: 'title', align: 'center', st: 0, aus: ex, bind: 'felder.ganzes' });
    }
  });

  /* ================================================================ 41 Vorher und Nachher mit Schieber */
  GS.modul({
    key: 'vorhernachher', gruppe: 'ablauf', name: 'Vorher und Nachher mit Schieber', symbol: 'umkehr',
    kurz: 'Zwei Zustände übereinander; ein Schieber deckt das Nachher auf, auch zum Ziehen.',
    felder: [{ k: 'vorherTitel', typ: 'text', label: 'Titel vorher', std: 'Heute' }, { k: 'vorher', typ: 'area', label: 'Punkte vorher (je Zeile)', std: '' },
      { k: 'nachherTitel', typ: 'text', label: 'Titel nachher', std: 'Zielbild' }, { k: 'nachher', typ: 'area', label: 'Punkte nachher (je Zeile)', std: '' }, { k: 'symbol', typ: 'symbol', label: 'Symbol', std: 'umkehr' }],
    plaene: [['std', 'Vorher, Hälfte, Nachher'], ['alles', 'Gleich geteilt']],
    beispiel: {
      titel: 'Mit Zero Trust wird nicht mehr der Ort geprüft, sondern jede einzelne Anfrage', untertitel: 'Zugriffsmodell heute und im Zielbild', quelle: 'Zero-Trust-Strategie, Beispiel',
      felder: { vorherTitel: 'Heute: Burg und Graben', vorher: 'Wer im Netz ist, gilt als vertrauenswürdig\nVPN öffnet das ganze Netz\nPasswort plus SMS-Code\nRechte wachsen über die Jahre\nProtokolle liegen verteilt', nachherTitel: 'Zielbild: Zero Trust', nachher: 'Jede Anfrage wird geprüft\nZugriff nur auf die einzelne Anwendung\nPhishing-resistente Anmeldung\nRechte nur auf Zeit\nAlle Signale im SOC', symbol: 'schutz' }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), txt = B.fs('text');
      const va = GS.strs(B.f('vorher', '')), na = GS.strs(B.f('nachher', ''));
      const panel = (pre, titel, items, fill, tcol, icol, clip) => {
        B.rect({ id: pre + ':f', x: box.x, y: box.y, w: box.w, h: box.h, fill, rx: 8, st: 0, clip, dim: false });
        B.text({ id: pre + ':t', x: box.x + 40, y: box.y + 30, w: box.w - 80, text: titel, size: GS.FS.untertitel, weight: 700, color: tcol, st: 0, clip, dim: false, bind: pre === 'vor' ? 'felder.vorherTitel' : 'felder.nachherTitel' });
        const n = Math.max(1, items.length), rh = Math.min(96, (box.h - 120) / n);
        items.forEach((it, i) => {
          const y = box.y + 100 + i * rh;
          B.rect({ id: pre + ':m' + i, x: box.x + 40, y: y + rh / 2 - 7, w: 14, h: 14, fill: icol, st: 0, clip, dim: false });
          B.text({ id: pre + ':p' + i, x: box.x + 74, y, w: box.w - 120, h: rh, text: it, size: txt, color: tcol, va: 'middle', st: 0, clip, dim: false });
        });
      };
      panel('vor', B.f('vorherTitel', B.t('Vorher')), va, T.dark ? T.c.panel3 : T.grau.g150, T.c.muted, T.c.compare, null);
      const full = box.w, half = box.w / 2, alles = B.plan === 'alles';
      B.clips.schieber = { x: box.x, y: box.y - 4, w: alles ? half : 0, h: box.h + 8, zv: alles ? undefined : { 1: { w: half }, 2: { w: full } } };
      panel('nach', B.f('nachherTitel', B.t('Nachher')), na, T.c.primary, T.c.onPrimary, T.c.accent, 'schieber');
      const hx = box.x + (alles ? half : 0);
      const zvx = (dx) => (alles ? undefined : { 1: { x1: box.x + half + dx, x2: box.x + half + dx }, 2: { x1: box.x + full + dx, x2: box.x + full + dx } });
      B.line({ id: 'schieber:l', x1: hx, y1: box.y - 4, x2: hx, y2: box.y + box.h + 4, stroke: 'accent', sw: 6, st: 0, zv: zvx(0), role: 'schieber', schieber: 'schieber', dim: false });
      B.circle({ id: 'schieber:k', cx: hx, cy: box.y + box.h / 2, r: 30, fill: 'accent', stroke: 'bg', sw: 4, st: 0, zv: alles ? undefined : { 1: { cx: box.x + half }, 2: { cx: box.x + full } }, role: 'schieber', schieber: 'schieber', dim: false, tip: GS.tip(B.t('Schieber'), [B.t('Ziehen, um das Nachher aufzudecken')]) });
      B.icon({ id: 'schieber:i', x: hx - 18, y: box.y + box.h / 2 - 18, s: 36, ref: GS.ikonRef('arrow-top-bottom'), color: GS.auf(T.c.accent, T), st: 0, zv: alles ? undefined : { 1: { x: box.x + half - 18 }, 2: { x: box.x + full - 18 } }, role: 'schieber', schieber: 'schieber', dim: false });
      B.schritt(0, B.f('vorherTitel', B.t('Vorher'))); if (!alles) { B.schritt(1, B.t('Übergang')); B.schritt(2, B.f('nachherTitel', B.t('Nachher'))); }
    }
  });

  /* ================================================================ 42 Wirkungsgefüge mit Schleifen */
  GS.modul({
    key: 'wirkung', gruppe: 'ablauf', name: 'Wirkungsgefüge mit Schleifen', symbol: 'lebenszyklus',
    kurz: 'Faktoren und ihre Wirkungen mit verstärkenden und ausgleichenden Schleifen.',
    felder: [{ k: 'faktoren', typ: 'liste', label: 'Faktoren', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }] },
      { k: 'wirkungen', typ: 'liste', label: 'Wirkungen', sub: [{ k: 'von', typ: 'text', label: 'Von' }, { k: 'nach', typ: 'text', label: 'Nach' }, { k: 'richtung', typ: 'auswahl', label: 'Richtung', opt: [['+', 'gleichgerichtet (+)'], ['-', 'entgegengesetzt (−)']] }] },
      { k: 'schleifen', typ: 'liste', label: 'Schleifen', sub: [{ k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['verstaerkend', 'verstärkend'], ['ausgleichend', 'ausgleichend']] }, { k: 'knoten', typ: 'text', label: 'Faktoren (Kennungen ; getrennt)' }] }],
    plaene: [['schleife', 'Faktoren, dann Schleife für Schleife'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Technische Schulden verstärken sich selbst, nur geplante Kapazität bricht die Schleife', untertitel: 'Wirkungsgefüge Patchrückstand', quelle: 'Ursachenanalyse, Beispiel',
      felder: { faktoren: [{ id: 'rueck', text: 'Patch-Rückstand' }, { id: 'stoer', text: 'Störungen und Ausfälle' }, { id: 'feuer', text: 'Zeit für Störungsbehebung' }, { id: 'kap', text: 'Kapazität für Wartung' }, { id: 'plan', text: 'Geplante Wartungsfenster' }],
        wirkungen: [{ von: 'rueck', nach: 'stoer', richtung: '+' }, { von: 'stoer', nach: 'feuer', richtung: '+' }, { von: 'feuer', nach: 'kap', richtung: '-' }, { von: 'kap', nach: 'rueck', richtung: '-' }, { von: 'plan', nach: 'kap', richtung: '+' }, { von: 'rueck', nach: 'plan', richtung: '+' }],
        schleifen: [{ text: 'Teufelskreis', art: 'verstaerkend', knoten: 'rueck;stoer;feuer;kap' }, { text: 'Gegensteuern', art: 'ausgleichend', knoten: 'rueck;plan;kap' }] }
    },
    async build(g, B) {
      const T = B.T, fl = B.liste('faktoren'), ids = GS.listeIds(fl, 'f'); if (!fl.length) return B.warnung('Keine Faktoren.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const sch = B.liste('schleifen').map((s) => ({ text: s.text, art: s.art, kn: GS.strs(s.knoten).filter((k) => ids.includes(k)) }));
      const wl = B.liste('wirkungen').filter((w) => ids.includes(String(w.von)) && ids.includes(String(w.nach)) && String(w.von) !== String(w.nach));
      const inLoop = (w) => sch.findIndex((s) => { const i = s.kn.indexOf(String(w.von)); return i >= 0 && s.kn[(i + 1) % s.kn.length] === String(w.nach); });
      const plan = B.plan;
      const M = fl.map((f) => { const w = GS.clamp(GS.textW(f.text || '', lab, 700, T) * 0.6 + 60, 220, 300); return GS.knotenMass(B, { text: f.text, art: 'standard' }, { w, size: 'label' }); });
      const lbox = { x: box.x, y: box.y + box.h - 64, w: box.w, h: 64 }, gbox = { x: box.x, y: box.y, w: box.w, h: box.h - (sch.length ? 84 : 0) };
      const spec = { richtung: 'RIGHT', abstand: 60, ebenenAbstand: 130, knoten: ids.map((id, i) => ({ id, w: M[i].w, h: M[i].h })), kanten: wl.map((w, i) => ({ id: 'wk' + i, von: String(w.von), nach: String(w.nach) })) };
      const lay = await GS.graphLayoutPasst(spec, gbox, { richtungFrei: true });
      const L = GS.einpassen(lay, gbox), i0 = B.root.els.length;
      const R = new Map(ids.map((id) => [id, L.nodes.get(id)]));
      wl.forEach((w, i) => {
        const e = L.edges.get('wk' + i); if (!e) return;
        const li = inLoop(w), st = plan === 'schleife' ? (li >= 0 ? li + 1 : 1) : 0;
        const neg = String(w.richtung).indexOf('-') >= 0 || String(w.richtung).indexOf('\u2212') >= 0;
        B.poly({ id: 'wk:' + i, pts: e.pts, stroke: 'lineStrong', sw: 3, arrow: 'end', st, ord: i, ef: 'zeichnen', role: 'connector', hgrp: li >= 0 ? 'loop:' + li : null, tip: GS.tip(B.t(neg ? 'entgegengesetzt' : 'gleichgerichtet'), [B.t('{a} zu {b}', { a: (fl[ids.indexOf(String(w.von))] || {}).text, b: (fl[ids.indexOf(String(w.nach))] || {}).text })]) });
        const m = GS.polyPunkt(e.pts, 0.5);
        GS.badge(B, { id: 'wk:' + i + ':p', cx: m[0], cy: m[1], r: 16, fill: neg ? 'neg' : 'primary', text: neg ? '\u2212' : '+', size: lab, base: { st, ord: i, dl: 0.5, hgrp: li >= 0 ? 'loop:' + li : null } });
      });
      fl.forEach((f, i) => { const r = R.get(ids[i]); GS.knotenZeichnen(B, { id: ids[i], text: f.text, art: 'standard', bindText: 'felder.faktoren.' + i + '.text' }, r, { st: 0, ord: i }, { align: 'center' }); });
      GS.einpassenEls(B, i0, gbox);
      let lx = lbox.x;
      sch.forEach((s, j) => {
        if (!s.kn.length) return;
        const st = plan === 'schleife' ? j + 1 : 0; if (plan === 'schleife') { B.schritt(j + 1, s.text); B.hebe(j + 1, ['loop:' + j, ...s.kn.map((k) => 'kn:' + k)]); }
        const verst = s.art !== 'ausgleichend', c = verst ? T.c.neg : T.c.primary;
        const txt = B.t(verst ? 'Verstärkende Schleife: {t}' : 'Ausgleichende Schleife: {t}', { t: s.text || '' });
        GS.badge(B, { id: 'loop:' + j + ':b', cx: lx + 26, cy: lbox.y + 32, r: 24, fill: 'bg', stroke: verst ? 'neg' : 'primary', ref: 'rotation', color: c, base: { st, ord: 50, hgrp: 'loop:' + j } });
        const tw = Math.min(GS.textW(txt, sm, 700, T) + 10, lbox.w / Math.max(1, sch.length) - 80);
        const t = B.text({ id: 'loop:' + j + ':t', x: lx + 60, y: lbox.y + 8, w: tw, h: 48, text: txt, size: sm, weight: 700, color: GS.textFarbe(c, T), va: 'middle', st, ord: 51, hgrp: 'loop:' + j, maxLines: 2 });
        lx += 60 + tw + 50;
      });
    }
  });

  /* ================================================================ 43 Ausbreitung im Zeitraffer */
  GS.modul({
    key: 'ausbreitung', gruppe: 'ablauf', name: 'Ausbreitung im Zeitraffer', symbol: 'vorfall',
    kurz: 'Ein Raster aus Systemen, in dem sich ein Befall Stufe für Stufe ausbreitet; eine Segmentierung hält ihn auf.',
    felder: [{ k: 'spalten', typ: 'zahl', label: 'Spalten', std: 14 }, { k: 'zeilen', typ: 'zahl', label: 'Zeilen', std: 7 }, { k: 'stufen', typ: 'strs', label: 'Zeitstufen (; getrennt)', std: 'Stunde 0;Stunde 2;Stunde 4;Stunde 8;Stunde 12' },
      { k: 'sperre', typ: 'zahl', label: 'Segmentierung nach Spalte (leer = keine)', std: '' }, { k: 'einheit', typ: 'text', label: 'Bezeichnung der Kacheln', std: 'Systeme' }, { k: 'geschwindigkeit', typ: 'zahl', label: 'Ausbreitung je Stufe (Kacheln)', std: 2.2 }],
    plaene: [['stufe', 'Stufe für Stufe'], ['alles', 'Nur Endzustand']],
    beispiel: { titel: 'Die Segmentierung hält die Ausbreitung nach vier Stunden auf und schützt 42 Systeme', untertitel: 'Simulation der Ausbreitung einer Schadsoftware im Netz', quelle: 'Szenario aus der Krisenübung, Beispiel', felder: { sperre: 8 } },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), txt = B.fs('text');
      const C = GS.clamp(Math.round(B.fn('spalten', 14)), 2, 40), Rw = GS.clamp(Math.round(B.fn('zeilen', 7)), 1, 24);
      const stufen = GS.strs(B.f('stufen', B.t('Stufe 1;Stufe 2;Stufe 3'))), S = Math.max(1, stufen.length), sp = B.f('sperre', '') === '' ? null : GS.num(B.f('sperre'));
      const v = Math.max(0.3, B.fn('geschwindigkeit', 2.2)), rnd = GS.rng(17);
      const infoW = Math.min(380, box.w * 0.24), gx = box.w - infoW - 30, gap = 6;
      const cs = Math.min((gx - gap * (C - 1)) / C, (box.h - gap * (Rw - 1)) / Rw), x0 = box.x, y0 = box.y + (box.h - (cs * Rw + gap * (Rw - 1))) / 2;
      const t0 = new Map(); const start = [Math.floor(Rw / 2), 0];
      for (let r = 0; r < Rw; r++) for (let c = 0; c < C; c++) { const d = Math.hypot(r - start[0], (c - start[1]) * 1.0); let t = d / v + rnd() * 0.8; if (sp != null && c >= sp) t = Infinity; t0.set(r + ':' + c, t); }
      const steps = B.plan === 'alles' ? [S - 1] : GS.range(S);
      if (B.plan !== 'alles') stufen.forEach((s, i) => B.schritt(i, s));
      const sev = (t) => (t <= 0.5 ? T.c.neg : T.c.neg);
      const counts = GS.range(S).map((k) => Array.from(t0.values()).filter((t) => t <= k).length);
      for (let r = 0; r < Rw; r++) for (let c = 0; c < C; c++) {
        const t = t0.get(r + ':' + c), zv = {};
        let first = null; steps.forEach((k, j) => { if (t <= k && first == null) first = j; });
        if (first != null && B.plan !== 'alles') zv[first] = { fill: sev(t) };
        const fill0 = B.plan === 'alles' && first != null ? sev(t) : (first === 0 ? sev(t) : (T.dark ? T.c.panel2 : T.seq[1]));
        B.rect({ id: 'z:' + r + ':' + c, x: x0 + c * (cs + gap), y: y0 + r * (cs + gap), w: cs, h: cs, rx: 3, fill: fill0, st: 0, dim: false, zv: first > 0 ? zv : undefined, zvdl: (t % 1) * 0.6, tip: GS.tip(B.t('Kachel {r}.{c}', { r: r + 1, c: c + 1 }), [t === Infinity ? B.t('geschützt durch Segmentierung') : B.t('betroffen ab {s}', { s: stufen[Math.ceil(Math.max(0, t))] || stufen[S - 1] })]) });
      }
      if (sp != null && sp > 0 && sp < C) { const wx = x0 + sp * (cs + gap) - gap / 2; B.line({ id: 'sperre', x1: wx, y1: y0 - 14, x2: wx, y2: y0 + Rw * (cs + gap) + 8, stroke: 'primary', sw: 8, st: 0, dim: false, role: 'grenze' }); B.text({ id: 'sperre:t', x: wx + 12, y: y0 - 14 - lab * 1.3, text: B.t('Segmentierung'), size: lab, weight: 700, color: 'title', st: 0, dim: false }); }
      const ix = box.x + box.w - infoW, N = C * Rw, last = counts[S - 1];
      const stTxt = B.text({ id: 'info:stufe', x: ix, y: y0, w: infoW, text: stufen[B.plan === 'alles' ? S - 1 : 0], size: GS.FS.untertitel, weight: 700, color: 'title', st: 0, dim: false, zv: B.plan === 'alles' ? undefined : Object.fromEntries(GS.range(S).slice(1).map((k) => [k, { lines: [stufen[k]], text: stufen[k] }])) });
      const c0 = B.plan === 'alles' ? last : counts[0];
      B.text({ id: 'info:zahl', x: ix, y: stTxt.y + stTxt.h + 18, w: infoW, text: GS.fmt(c0), size: GS.FS.gross, weight: 700, color: 'negText', st: 0, dim: false, zahl: { wert: c0, dec: 0 }, zv: B.plan === 'alles' ? undefined : Object.fromEntries(GS.range(S).slice(1).map((k) => [k, { zahl: { wert: counts[k], dec: 0 }, lines: [GS.fmt(counts[k])] }])) });
      B.text({ id: 'info:von', x: ix, y: stTxt.y + stTxt.h + 18 + GS.FS.gross * 1.25, w: infoW, text: B.t('von {n} {e} betroffen', { n: N, e: B.f('einheit', B.t('Systeme')) }), size: txt, color: 'muted', st: 0, dim: false });
      if (sp != null) B.text({ id: 'info:schutz', x: ix, y: stTxt.y + stTxt.h + 18 + GS.FS.gross * 1.25 + txt * 2.4, w: infoW, text: B.t('{n} {e} hinter der Segmentierung bleiben geschützt', { n: N - Array.from(t0.values()).filter((t) => t !== Infinity).length, e: B.f('einheit', B.t('Systeme')) }), size: txt, weight: 700, color: 'title', st: B.plan === 'alles' ? 0 : S - 1, dl: 0.6 });
    }
  });

  /* ================================================================ 44 Eisberg */
  GS.modul({
    key: 'eisberg', gruppe: 'ablauf', name: 'Sichtbar und verborgen (Eisberg)', symbol: 'sicht',
    kurz: 'Was sichtbar ist und was darunter liegt.',
    felder: [{ k: 'obenTitel', typ: 'text', label: 'Titel sichtbar', std: 'Sichtbar' }, { k: 'oben', typ: 'area', label: 'Sichtbare Punkte (je Zeile)', std: '' }, { k: 'untenTitel', typ: 'text', label: 'Titel verborgen', std: 'Verborgen' }, { k: 'unten', typ: 'area', label: 'Verborgene Punkte (je Zeile)', std: '' }],
    plaene: [['std', 'Sichtbar, dann verborgen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Lösegeld ist der kleinste Teil des Schadens eines Ransomware-Angriffs', untertitel: 'Sichtbare und verborgene Kosten eines Cyberangriffs', quelle: 'Schadensanalysen, Beispiel',
      felder: { obenTitel: 'Sichtbare Kosten', oben: 'Lösegeldforderung\nForensik-Dienstleister', untenTitel: 'Verborgene Kosten', unten: 'Stillstand im Geschäftsbetrieb\nWiederaufbau der Systeme\nMeldepflichten und Aufsicht\nVertrauensverlust bei Kunden\nHöhere Versicherungsprämie\nBindung von Führungskräften' }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), txt = B.fs('text');
      const ob = GS.strs(B.f('oben', '')), un = GS.strs(B.f('unten', ''));
      const wy = box.y + box.h * 0.3, cx = box.x + box.w * 0.36;
      const st2 = B.plan === 'alles' ? 0 : 1; B.schritt(0, B.f('obenTitel', B.t('Sichtbar'))); B.schritt(1, B.f('untenTitel', B.t('Verborgen')));
      B.rect({ id: 'wasser', x: box.x, y: wy, w: box.w, h: box.y + box.h - wy, fill: T.dark ? T.c.panel2 : T.seq[0], st: st2, ord: 0, dim: false, ef: 'aufdecken', ori: 'oben' });
      B.line({ id: 'wasser:l', x1: box.x, y1: wy, x2: box.x + box.w, y2: wy, stroke: 'primary', sw: 3, st: 0, dim: false, ef: 'aufdecken' });
      const tip = [[cx - 40, box.y + 10], [cx + 30, box.y + 40], [cx + 110, wy]], tipL = [[cx - 130, wy], [cx - 70, box.y + 60]];
      B.poly({ id: 'spitze', pts: tipL.concat(tip), closed: true, fill: T.dark ? T.c.line : T.c.panel, stroke: 'primary', sw: 3, st: 0, ord: 1, ef: 'einblenden' });
      const body = [[cx - 130, wy], [cx + 110, wy], [cx + 260, wy + (box.y + box.h - wy) * 0.45], [cx + 180, box.y + box.h - 20], [cx - 220, box.y + box.h - 30], [cx - 300, wy + (box.y + box.h - wy) * 0.4]];
      B.poly({ id: 'koerper', pts: body, closed: true, fill: GS.mix(T.c.primary, T.c.bg, 0.65), stroke: 'primary', sw: 3, st: st2, ord: 1, ef: 'aufdecken', ori: 'oben' });
      const tx = cx + 300, tw = box.x + box.w - tx;
      B.text({ id: 'oben:t', x: tx, y: box.y + 10, w: tw, text: B.f('obenTitel', ''), size: txt, weight: 700, color: 'title', st: 0, ord: 2, bind: 'felder.obenTitel' });
      ob.forEach((o, i) => B.text({ id: 'oben:' + i, x: tx, y: box.y + 10 + txt * 1.6 + i * lab * 1.5, w: tw, text: '– ' + o, size: lab, st: 0, ord: 3 + i, ef: 'gleiten' }));
      B.text({ id: 'unten:t', x: tx, y: wy + 30, w: tw, text: B.f('untenTitel', ''), size: txt, weight: 700, color: 'title', st: st2, ord: 2, bind: 'felder.untenTitel' });
      un.forEach((o, i) => B.text({ id: 'unten:' + i, x: tx, y: wy + 30 + txt * 1.6 + i * lab * 1.55, w: tw, text: '– ' + o, size: lab, st: st2, ord: 3 + i, ef: 'gleiten' }));
    }
  });

  /* ================================================================ 45 Filtertrichter mit K.-o.-Kriterien */
  GS.modul({
    key: 'trichter', gruppe: 'ablauf', name: 'Filtertrichter mit K.-o.-Kriterien', symbol: 'filter',
    kurz: 'Von vielen Kandidaten über harte Kriterien zu wenigen.',
    felder: [{ k: 'startText', typ: 'text', label: 'Ausgangsmenge', std: 'Kandidaten' }, { k: 'start', typ: 'zahl', label: 'Anzahl am Anfang', std: 100 },
      { k: 'stufen', typ: 'liste', label: 'Stufen', sub: [{ k: 'kriterium', typ: 'text', label: 'Kriterium' }, { k: 'verbleibend', typ: 'zahl', label: 'Verbleibend' }] }, { k: 'einheit', typ: 'text', label: 'Einheit', std: '' }],
    plaene: [['einzeln', 'Stufe für Stufe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Von 23 Anbietern erfüllen nur zwei alle Pflichtkriterien für die Auslagerung', untertitel: 'Auswahl eines Cloud-Anbieters für eine wichtige Funktion', quelle: 'Ausschreibung 2026, Beispiel',
      felder: { startText: 'Anbieter am Markt', start: 23, stufen: [{ kriterium: 'Rechenzentren in der EU', verbleibend: 14 }, { kriterium: 'Prüfungsrechte für Aufsicht vertraglich', verbleibend: 9 }, { kriterium: 'Eigene Schlüsselverwaltung möglich', verbleibend: 5 }, { kriterium: 'Ausstiegsstrategie testbar', verbleibend: 2 }] }
    },
    build(g, B) {
      const T = B.T, sl = B.liste('stufen'), box = B.box, lab = B.fs('label'), txt = B.fs('text'), ein = B.f('einheit', '');
      const st0 = B.fn('start', 100), all = [{ kriterium: B.f('startText', B.t('Ausgang')), verbleibend: st0 }].concat(sl), n = all.length;
      const rh = Math.min(110, (box.h - 10 * (n - 1)) / n), lw = box.w * 0.3, rw = box.w * 0.2, fw = box.w - lw - rw - 40, cx = box.x + lw + 20 + fw / 2;
      const y0 = box.y + (box.h - n * rh - (n - 1) * 10) / 2;
      all.forEach((s, i) => {
        const v = GS.num(s.verbleibend), w = Math.max(90, fw * Math.sqrt(v / Math.max(1, st0))), y = y0 + i * (rh + 10);
        const st = B.plan === 'einzeln' ? i : 0; if (B.plan === 'einzeln') B.schritt(i, s.kriterium);
        const col = GS.mix(T.c.primary, T.c.bg, Math.max(0, 0.65 - i * (0.65 / Math.max(1, n - 1))));
        const base = { st, ord: 0, tip: GS.tip(s.kriterium, [B.t('{v} verbleibend', { v: GS.mitEinheit(GS.fmt(v), ein) })]) };
        B.rect(Object.assign({ id: 'tr:' + i, x: cx - w / 2, y, w, h: rh, fill: col, rx: 4, ef: 'wachsen', ori: 'mitte', wvon: 0.3 }, base));
        B.text(Object.assign({ id: 'tr:' + i + ':v', x: cx - w / 2, y, w, h: rh, text: GS.mitEinheit(GS.fmt(v), ein), size: GS.FS.untertitel, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', ef: 'zaehlen', zahl: GS.D.zahl(v, 0, ein), dl: 0.2 }, base));
        B.text(Object.assign({ id: 'tr:' + i + ':k', x: box.x, y, w: lw, h: rh, text: s.kriterium || '', size: txt, weight: i === 0 ? 700 : 400, align: 'right', va: 'middle', bind: i ? 'felder.stufen.' + (i - 1) + '.kriterium' : 'felder.startText' }, base));
        if (i > 0) { const raus = GS.num(all[i - 1].verbleibend) - v; B.text(Object.assign({ id: 'tr:' + i + ':r', x: box.x + box.w - rw, y, w: rw, h: rh, text: B.t('− {n} ausgeschieden', { n: GS.fmt(raus) }), size: lab, color: 'negText', va: 'middle', dl: 0.4 }, base)); }
      });
    }
  });

  /* ================================================================ 46 Entscheidungsbaum mit Erwartungswerten */
  GS.modul({
    key: 'entscheidungsbaum', gruppe: 'entscheidung', name: 'Entscheidungsbaum mit Erwartungswerten', symbol: 'entscheidung',
    kurz: 'Optionen, Zufallsereignisse und Ergebnisse; der Erwartungswert wird zurückgerechnet.',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Knoten', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'eltern', typ: 'text', label: 'Vorgänger' }, { k: 'text', typ: 'text', label: 'Bezeichnung (Ast)' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['entscheidung', 'Entscheidung'], ['zufall', 'Zufall'], ['ergebnis', 'Ergebnis']] }, { k: 'p', typ: 'zahl', label: 'Wahrscheinlichkeit in %' }, { k: 'wert', typ: 'zahl', label: 'Wert des Ergebnisses' }] },
      { k: 'einheit', typ: 'text', label: 'Einheit', std: 'Mio. Euro' }, { k: 'ziel', typ: 'auswahl', label: 'Ziel', std: 'min', opt: [['min', 'Kosten minimieren'], ['max', 'Wert maximieren']] }],
    plaene: [['std', 'Struktur, Werte, Empfehlung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Investition in Wiederanlauf senkt die erwarteten Kosten von 3,1 auf 1,0 Mio. Euro', untertitel: 'Entscheidung über ein zweites Rechenzentrum; erwartete Kosten über drei Jahre', quelle: 'Entscheidungsvorlage, Beispielwerte',
      felder: { einheit: 'Mio. Euro', ziel: 'min', knoten: [
        { id: 'e', text: 'Entscheidung', art: 'entscheidung' },
        { id: 'a', eltern: 'e', text: 'Investieren (0,8)', art: 'zufall' }, { id: 'b', eltern: 'e', text: 'Nicht investieren', art: 'zufall' },
        { id: 'a1', eltern: 'a', text: 'Großausfall', art: 'ergebnis', p: 10, wert: 2.8 }, { id: 'a2', eltern: 'a', text: 'Kein Großausfall', art: 'ergebnis', p: 90, wert: 0.8 },
        { id: 'b1', eltern: 'b', text: 'Großausfall', art: 'ergebnis', p: 10, wert: 31 }, { id: 'b2', eltern: 'b', text: 'Kein Großausfall', art: 'ergebnis', p: 90, wert: 0 }] }
    },
    build(g, B) {
      const T = B.T, kl = B.liste('knoten'), ids = GS.listeIds(kl, 'k'); if (!kl.length) return B.warnung('Keine Knoten.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), ein = B.f('einheit', ''), minZ = B.f('ziel', 'min') === 'min';
      const el = kl.map((k) => String(k.eltern || '').trim()), kids = new Map(ids.map((id) => [id, []]));
      ids.forEach((id, i) => { if (el[i] && kids.has(el[i])) kids.get(el[i]).push(id); });
      const roots = ids.filter((id, i) => !el[i] || !kids.has(el[i])); const K = (id) => kl[ids.indexOf(id)];
      const ev = new Map(), best = new Set(), wk = new Map(); let ohneWert = 0;
      /* Wahrscheinlichkeiten eines Zufallsknotens gemeinsam lesen: Anteile, wenn alle zusammen höchstens 1 ergeben (0,1 und 0,9), sonst Prozent (1 und 99) */
      const lesenP = (ch) => { const v = ch.map((c) => Math.abs(GS.num(K(c).p))), t = !ch.some((c) => /%/.test(String(K(c).p))) && GS.sum(v) <= 1.005 ? 1 : 100; ch.forEach((c, i) => wk.set(c, v[i] / t)); return GS.sum(v) / t; };
      /* null = offen: Ein Wert fehlt, oder die Wahrscheinlichkeiten ergeben nicht 100 %. Dann gibt es weder Erwartungswert noch Empfehlung. */
      const calc = (id) => { const k = K(id), ch = kids.get(id); let v;
        if (!ch.length || k.art === 'ergebnis') { v = GS.zahlLesen(k.wert); if (v == null) ohneWert++; }
        else if (k.art === 'entscheidung') { ch.forEach(calc); const vals = ch.map((c) => ev.get(c)); v = vals.includes(null) ? null : minZ ? GS.min(vals) : GS.max(vals); if (v != null) best.add(ch[vals.indexOf(v)]); }
        else {
          ch.forEach(calc); const s = lesenP(ch), voll = Math.abs(s - 1) <= 0.005;
          if (!voll) B.warnung('Bei „{k}“ ergeben die Wahrscheinlichkeiten {p} statt 100 %: Erwartungswert und Empfehlung bleiben offen.', { k: k.text || id, p: GS.mitEinheit(GS.fmt(s * 100), '%') });
          v = !voll || ch.some((c) => ev.get(c) == null) ? null : GS.sum(ch.map((c) => wk.get(c) * ev.get(c)));
        }
        ev.set(id, v); };
      roots.forEach(calc); B.luecke(ohneWert);
      const depth = new Map(), order = []; const visit = (id, d) => { depth.set(id, d); order.push(id); kids.get(id).forEach((c) => visit(c, d + 1)); }; roots.forEach((r) => visit(r, 0));
      const leaves = order.filter((id) => !kids.get(id).length), D0 = GS.max(Array.from(depth.values())) + 1;
      const resW = 210, colW = (box.w - resW) / Math.max(1, D0 - 1 + 0.4), lh = Math.min(120, box.h / leaves.length);
      const pos = new Map(); let li = 0; const place = (id) => { const ch = kids.get(id); if (!ch.length) { pos.set(id, box.y + (li++) * lh + lh / 2); return; } ch.forEach(place); pos.set(id, (pos.get(ch[0]) + pos.get(ch[ch.length - 1])) / 2); }; roots.forEach(place);
      const X = (id) => box.x + 30 + depth.get(id) * colW;
      const s1 = 0, s2 = B.plan === 'alles' ? 0 : 1, s3 = B.plan === 'alles' ? 0 : 2; B.schritt(0, B.t('Struktur')); B.schritt(1, B.t('Erwartungswerte')); B.schritt(2, B.t('Empfehlung'));
      const onBest = (id) => { let c = id; while (c) { const p = el[ids.indexOf(c)]; if (!p || !kids.has(p)) return true; if (K(p).art === 'entscheidung' && !best.has(c)) return false; c = p; } return true; };
      order.forEach((id) => {
        kids.get(id).forEach((c) => {
          const x0 = X(id) + 24, y0 = pos.get(id), xm = X(id) + colW * 0.28, x1 = X(c) - 24, y1 = pos.get(c);
          const isBest = onBest(c);
          B.poly({ id: 'ast:' + c, pts: [[x0, y0], [xm, y0], [xm, y1], [x1, y1]], stroke: 'lineStrong', sw: 2.5, st: s1, ord: depth.get(c), ef: 'zeichnen', role: 'connector', zv: isBest && B.plan !== 'alles' ? { [s3]: { stroke: T.c.accent, sw: 6 } } : (isBest ? { 0: { stroke: T.c.accent, sw: 6 } } : undefined) });
          const k = K(c), pt = K(id).art === 'zufall' && wk.has(c) && !GS.fehlt(k.p) ? GS.mitEinheit(GS.fmt(wk.get(c) * 100), '%') : '';
          B.text({ id: 'ast:' + c + ':t', x: xm + 10, y: y1 - lab * 1.3 - 4, w: x1 - xm - 20, text: (k.text || '') + (pt ? '  ·  ' + pt : ''), size: sm, weight: 700, st: s1, ord: depth.get(c), maxLines: 1, bind: 'felder.knoten.' + ids.indexOf(c) + '.text' });
        });
      });
      order.forEach((id) => {
        const k = K(id), x = X(id), y = pos.get(id), art = kids.get(id).length ? k.art : 'ergebnis';
        const offen = ev.get(id) == null, tip = GS.tip(k.text, [B.t('Erwartungswert: {v}', { v: offen ? '–' : GS.mitEinheit(GS.fmt(ev.get(id), 1), ein) })]);
        if (art === 'entscheidung') B.rect({ id: 'kn:' + id, x: x - 22, y: y - 22, w: 44, h: 44, fill: 'primary', st: s1, ord: depth.get(id), ef: 'wachsen', wvon: 0, tip });
        else if (art === 'zufall') B.circle({ id: 'kn:' + id, cx: x, cy: y, r: 22, fill: 'accent', st: s1, ord: depth.get(id), ef: 'wachsen', wvon: 0, tip });
        else B.poly({ id: 'kn:' + id, pts: [[x - 20, y], [x + 18, y - 20], [x + 18, y + 20]], closed: true, fill: 'lineStrong', st: s1, ord: depth.get(id), tip });
        if (art === 'ergebnis') B.text({ id: 'kn:' + id + ':w', x: x + 32, y: y - lab * 0.62, text: offen ? '–' : GS.mitEinheit(GS.fmt(ev.get(id), 1), ein), size: lab, weight: 700, st: s1, ord: 9 });
        else if (offen) B.text({ id: 'kn:' + id + ':ev', x: Math.max(B.box.x, x - 90), y: y + 30, w: 180, text: B.t('EW offen'), size: sm, weight: 700, color: 'muted', align: 'center', st: s2, ord: 10 - depth.get(id), fill: T.c.bg });
        else { const evz = GS.D.zahlIn(B, 'EW {v}', ev.get(id), 1, ein); B.text({ id: 'kn:' + id + ':ev', x: Math.max(B.box.x, x - 90), y: y + 30, w: 180, text: evz.text, size: sm, weight: 700, color: 'title', align: 'center', st: s2, ord: 10 - depth.get(id), ef: 'zaehlen', zahl: evz.zahl, fill: T.c.bg }); }
      });
    }
  });

  /* ================================================================ 47 Ereignisbaum */
  GS.modul({
    key: 'ereignisbaum', gruppe: 'risiko', name: 'Ereignisbaum', symbol: 'risiko',
    kurz: 'Ein auslösendes Ereignis und Barrieren, die wirken oder versagen; Häufigkeit je Ausgang.',
    felder: [{ k: 'ausloeser', typ: 'text', label: 'Auslösendes Ereignis', std: '' }, { k: 'haeufigkeit', typ: 'zahl', label: 'Häufigkeit je Jahr', std: 10 },
      { k: 'barrieren', typ: 'liste', label: 'Barrieren (in Reihenfolge)', sub: [{ k: 'text', typ: 'text', label: 'Barriere' }, { k: 'versagen', typ: 'zahl', label: 'Versagenswahrscheinlichkeit in %' }] },
      { k: 'ausgaenge', typ: 'strs', label: 'Bezeichnung der Ausgänge (von oben, ; getrennt)', std: '' }],
    plaene: [['barriere', 'Barriere für Barriere'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ein angeklickter Phishing-Link führt nur alle 25 Jahre zu einem Schaden', untertitel: 'Ereignisbaum: angeklickte Phishing-Mail mit zwei Barrieren', quelle: 'Risikoanalyse, Beispielwerte',
      felder: { ausloeser: 'Phishing-Link angeklickt', haeufigkeit: 4, barrieren: [{ text: 'Anmeldung phishing-resistent', versagen: 5 }, { text: 'Erkennung im SOC', versagen: 20 }] }
    },
    build(g, B) {
      /* Das Feld ist „in %“ beschriftet: 1 heißt 1 %, nicht 100 %. Unmögliche Werte werden begrenzt und gemeldet */
      const pv = (b) => GS.clamp(GS.num(b.versagen), 0, 100) / 100, falsch = B.liste('barrieren').filter((b) => GS.num(b.versagen) < 0 || GS.num(b.versagen) > 100);
      if (falsch.length) B.warnung('Versagenswahrscheinlichkeiten gehen von 0 bis 100 %. Begrenzt: {n}.', { n: falsch.map((b) => b.text || '–').join(', ') });
      const werte = B.liste('barrieren').map((b) => GS.zahlLesen(b.versagen)).filter((v) => v); if (werte.length && werte.every((v) => v > 0 && v < 1)) B.warnung('Alle Versagenswahrscheinlichkeiten liegen unter 1 %. Falls Anteile gemeint sind: Das Feld erwartet Prozent, also 5 statt 0,05.');
      const T = B.T, bl = B.liste('barrieren'); const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = bl.length;
      const f0 = B.fn('haeufigkeit', 1), aus = GS.strs(B.f('ausgaenge', ''));
      const leaves = Math.pow(2, n), resW = 330, headH = lab * 2.6, colW = (box.w - resW - 230) / Math.max(1, n), lh = Math.min(110, (box.h - headH) / leaves);
      const x0 = box.x + 230, y0 = box.y + headH;
      const at = B.text({ id: 'ausl', x: box.x, y: y0 + (leaves * lh) / 2, vAnchor: 'bottom', w: 210, text: B.f('ausloeser', B.t('Auslöser')), size: lab, weight: 700, color: 'title', st: 0, bind: 'felder.ausloeser' });
      B.text({ id: 'ausl:f', x: box.x, y: y0 + (leaves * lh) / 2 + 8, w: 210, text: B.t('{f} je Jahr', { f: GS.fmt(f0, 1) }), size: sm, color: 'muted', st: 0 }); void at;
      B.line({ id: 'ausl:l', x1: box.x + 214, y1: y0 + leaves * lh / 2, x2: x0, y2: y0 + leaves * lh / 2, stroke: 'lineStrong', sw: 3, st: 0 });
      bl.forEach((b, j) => {
        const st = B.plan === 'barriere' ? j + 1 : 0; if (B.plan === 'barriere') B.schritt(j + 1, b.text);
        B.text({ id: 'bh:' + j, x: x0 + j * colW, y: box.y, w: colW - 10, text: b.text || '', size: sm, weight: 700, color: 'muted', st, maxLines: 2, bind: 'felder.barrieren.' + j + '.text' });
        const groups = Math.pow(2, j), span = leaves / groups;
        for (let k = 0; k < groups; k++) {
          const yc = y0 + (k * span + span / 2) * lh, yu = y0 + (k * span + span / 4) * lh, yd = y0 + (k * span + 3 * span / 4) * lh, x = x0 + j * colW;
          B.poly({ id: 'eb:' + j + ':' + k + ':o', pts: [[x, yc], [x + 26, yc], [x + 26, yu], [x + colW, yu]], stroke: 'pos', sw: 3, st, ord: k, ef: 'zeichnen', role: 'connector' });
          B.poly({ id: 'eb:' + j + ':' + k + ':u', pts: [[x, yc], [x + 26, yc], [x + 26, yd], [x + colW, yd]], stroke: 'neg', sw: 3, st, ord: k, ef: 'zeichnen', role: 'connector' });
          if (span * lh > 2.4 * sm) { B.text({ id: 'eb:' + j + ':' + k + ':ot', x: x + 34, y: yu - sm * 1.25, text: B.t('wirkt {p}', { p: GS.mitEinheit(GS.fmt(GS.round(100 - pv(b) * 100, 6)), '%') }), size: sm, color: 'posText', st, ord: k }); B.text({ id: 'eb:' + j + ':' + k + ':ut', x: x + 34, y: yd - sm * 1.25, text: B.t('versagt {p}', { p: GS.mitEinheit(GS.fmt(GS.round(pv(b) * 100, 6)), '%') }), size: sm, color: 'negText', st, ord: k }); }
        }
      });
      const stE = B.plan === 'barriere' ? n + 1 : 0; if (B.plan === 'barriere') B.schritt(n + 1, B.t('Ausgänge'));
      for (let l = 0; l < leaves; l++) {
        let p = 1, fails = 0; for (let j = 0; j < n; j++) { const bit = (l >> (n - 1 - j)) & 1; const q = pv(bl[j]); p *= bit ? q : 1 - q; fails += bit; }
        const f = f0 * p, y = y0 + l * lh + lh / 2, name = aus[l] || (fails === 0 ? B.t('Abgewehrt') : fails === n ? B.t('Schaden tritt ein') : B.t('{a} von {n} Barrieren versagt', { a: fails, n }));
        const per = f > 0 ? (1 / f >= 1 ? B.t('alle {n} Jahre', { n: GS.fmt(1 / f, 1 / f < 10 ? 1 : 0) }) : B.t('{f} je Jahr', { f: GS.fmt(f, 1) })) : B.t('nie');
        const col = fails === n ? 'negText' : 'text';
        B.text({ id: 'aus:' + l, x: x0 + n * colW + 16, y: y - sm * 1.3, w: resW - 16, text: name, size: sm, weight: 700, color: col, st: stE, ord: l, maxLines: 1 });
        B.text({ id: 'aus:' + l + ':f', x: x0 + n * colW + 16, y: y + 2, w: resW - 16, text: per, size: sm, color: 'muted', st: stE, ord: l, maxLines: 1 });
      }
    }
  });

  /* ================================================================ 48 Rechenweg (Formel erklärt) */
  GS.modul({
    key: 'rechenweg', gruppe: 'ablauf', name: 'Rechenweg einer Formel', symbol: 'kennzahl',
    kurz: 'Eine Formel Term für Term erklärt, das Ergebnis wird hochgezählt.',
    felder: [{ k: 'terme', typ: 'liste', label: 'Terme', sub: [{ k: 'name', typ: 'text', label: 'Bezeichnung' }, { k: 'wert', typ: 'zahl', label: 'Wert' }, { k: 'einheit', typ: 'text', label: 'Einheit' }, { k: 'erklaerung', typ: 'text', label: 'Erklärung' }, { k: 'op', typ: 'auswahl', label: 'Rechenzeichen davor', opt: [['×', '×'], ['+', '+'], ['−', '−'], ['÷', '÷']] }] },
      { k: 'ergebnis', typ: 'text', label: 'Bezeichnung Ergebnis', std: 'Ergebnis' }, { k: 'ergebnisEinheit', typ: 'text', label: 'Einheit Ergebnis', std: '' }, { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: 1 }],
    plaene: [['einzeln', 'Term für Term'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ein erwarteter Jahresverlust von 1,2 Mio. Euro rechtfertigt eine Investition von 400.000 Euro', untertitel: 'Annualisierte Verlusterwartung (ALE) für das Szenario Ransomware', quelle: 'Risikoquantifizierung, Beispielwerte',
      felder: { ergebnis: 'Erwarteter Jahresverlust', ergebnisEinheit: 'Mio. Euro', dec: 1, terme: [
        { name: 'Eintrittshäufigkeit', wert: 0.15, einheit: 'je Jahr', erklaerung: 'etwa alle 7 Jahre, aus Branchendaten' }, { name: 'Ausfallzeit', wert: 4, einheit: 'Tage', erklaerung: 'bis zum Wiederanlauf aus Sicherung', op: '×' },
        { name: 'Schaden je Tag', wert: 1.6, einheit: 'Mio. Euro', erklaerung: 'Ertragsausfall und Mehraufwand', op: '×' }, { name: 'Einmalkosten', wert: 0.24, einheit: 'Mio. Euro', erklaerung: 'Forensik und Beratung, gewichtet', op: '+' }] }
    },
    build(g, B) {
      const T = B.T, tl = B.liste('terme'); if (!tl.length) return B.warnung('Keine Terme.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = tl.length, dec = B.fn('dec', 1);
      /* Punkt vor Strich: Produkte bilden, dann der Reihe nach addieren. Durch null lässt sich nicht teilen, dann gibt es kein Ergebnis */
      const summanden = [GS.num(tl[0].wert)]; let teilbar = true;
      tl.slice(1).forEach((t) => { const x = GS.num(t.wert), l = summanden.length - 1; switch (t.op) { case '+': summanden.push(x); break; case '−': case '-': summanden.push(-x); break; case '÷': case '/': if (x) summanden[l] /= x; else teilbar = false; break; default: summanden[l] *= x; } });
      /* was von der Gleitkommarechnung übrig bleibt (1,2 − 1 − 0,2), ist null */
      const summe = GS.sum(summanden), v = Math.abs(summe) < 1e-12 * GS.max(summanden.map(Math.abs)) ? 0 : summe; if (!teilbar) B.warnung('Durch null lässt sich nicht teilen: Der Rechenweg hat kein Ergebnis.');
      /* bis zu vier Nachkommastellen, wenn die Zahl damit genau dasteht, sonst zwei; kleine Zahlen behalten zwei gültige Ziffern und stehen nie als 0 da */
      const stellen = (x, d) => { const a = Math.abs(x); if (!a) return 0; const g = [0, 1, 2, 3, 4].find((q) => Math.abs(GS.round(a, q) - a) < 1e-9 * a); return g != null ? g : Math.max(d, a < 1 ? 1 - Math.floor(Math.log10(a)) : 0); }, kurzZahl = (x) => GS.fmt(x, stellen(x, 2));
      const klein = !!v && Math.abs(v) < Math.pow(10, -dec) / 2, zaehlt = teilbar && !klein, ergText = !teilbar ? '–' : klein ? kurzZahl(v) : GS.fmt(v, dec);
      const opW = 64, rw = Math.min(380, box.w * 0.24), tw = (box.w - rw - opW * n) / n, bh = 190, y = box.y + Math.max(0, (box.h - bh - 120) / 2);
      tl.forEach((t, i) => {
        const x = box.x + i * (tw + opW), st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, t.name);
        if (i > 0) B.text({ id: 'op:' + i, x: x - opW, y, w: opW, h: bh, text: t.op || '×', size: GS.FS.zahl, weight: 700, color: 'muted', align: 'center', va: 'middle', st, ord: 0 });
        B.rect({ id: 'term:' + i, x, y, w: tw, h: bh, fill: 'panel2', rx: 6, st, ord: 1, ef: 'wachsen', wvon: 0.8 });
        B.text({ id: 'term:' + i + ':n', x: x + 16, y: y + 16, w: tw - 32, text: t.name || '', size: lab, weight: 700, color: 'title', align: 'center', st, ord: 1, maxLines: 2, bind: 'felder.terme.' + i + '.name' });
        B.text({ id: 'term:' + i + ':v', x: x + 10, y: y + bh * 0.42, w: tw - 20, text: kurzZahl(GS.num(t.wert)), size: GS.FS.zahl, weight: 700, align: 'center', st, ord: 2, dl: 0.2, bind: 'felder.terme.' + i + '.wert' });
        B.text({ id: 'term:' + i + ':e', x: x + 10, y: y + bh - sm * 1.6, w: tw - 20, text: t.einheit || '', size: sm, color: 'muted', align: 'center', st, ord: 2, dl: 0.25 });
        B.text({ id: 'term:' + i + ':x', x: x, y: y + bh + 20, w: tw, text: t.erklaerung || '', size: sm, color: 'muted', align: 'center', st, ord: 3, dl: 0.35, bind: 'felder.terme.' + i + '.erklaerung' });
      });
      const xr = box.x + box.w - rw, stR = B.plan === 'einzeln' ? n + 1 : 0; if (B.plan === 'einzeln') B.schritt(n + 1, B.f('ergebnis', B.t('Ergebnis')));
      B.text({ id: 'gleich', x: xr - opW, y, w: opW, h: bh, text: '=', size: GS.FS.zahl, weight: 700, color: 'muted', align: 'center', va: 'middle', st: stR });
      B.rect({ id: 'erg', x: xr, y, w: rw, h: bh, fill: 'primary', rx: 6, st: stR, ef: 'wachsen', wvon: 0.7 });
      B.text({ id: 'erg:n', x: xr + 16, y: y + 16, w: rw - 32, text: B.f('ergebnis', ''), size: lab, weight: 700, color: T.c.onPrimary, align: 'center', st: stR, bind: 'felder.ergebnis' });
      B.text({ id: 'erg:v', x: xr + 10, y: y + bh * 0.42, w: rw - 20, text: ergText, size: GS.FS.zahl, weight: 700, color: T.c.onPrimary, align: 'center', st: stR, ef: zaehlt ? 'zaehlen' : 'einblenden', zahl: zaehlt ? { wert: v, dec } : undefined, dl: 0.2 });
      B.text({ id: 'erg:e', x: xr + 10, y: y + bh - sm * 1.6, w: rw - 20, text: B.f('ergebnisEinheit', ''), size: sm, color: T.c.onPrimary, align: 'center', st: stR });
    }
  });

  /* ================================================================ 49 Skala erklärt */
  GS.modul({
    key: 'skala', gruppe: 'ablauf', name: 'Einordnung auf einer Skala', symbol: 'ampel',
    kurz: 'Die Stufen einer Bewertungsskala mit Bedeutung und Beispiel; eine Markierung zeigt den Stand.',
    felder: [{ k: 'stufen', typ: 'liste', label: 'Stufen (aufsteigend)', sub: [{ k: 'titel', typ: 'text', label: 'Stufe' }, { k: 'text', typ: 'text', label: 'Bedeutung' }, { k: 'beispiel', typ: 'text', label: 'Beispiel' }] },
      { k: 'aktuell', typ: 'zahl', label: 'Aktueller Stand (Stufe, auch 2,5)', std: '' }, { k: 'aktuellText', typ: 'text', label: 'Beschriftung Stand', std: 'Heute' }, { k: 'farben', typ: 'auswahl', label: 'Farben', std: 'risiko', opt: [['risiko', 'Risiko (hell bis kritisch)'], ['reife', 'Reife (Leitfarbe abgestuft)']] }],
    plaene: [['einzeln', 'Stufe für Stufe, dann Stand'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Unser Schutzbedarf für Kundendaten liegt auf Stufe 3 von 4 und verlangt Verschlüsselung', untertitel: 'Schutzbedarfsskala Vertraulichkeit', quelle: 'Klassifizierungsrichtlinie, Beispiel',
      felder: { aktuell: 3, aktuellText: 'Kundendaten', farben: 'risiko', stufen: [
        { titel: 'Öffentlich', text: 'Veröffentlichung schadet nicht', beispiel: 'Pressemitteilung' }, { titel: 'Intern', text: 'Geringer Schaden bei Bekanntwerden', beispiel: 'Organigramm' },
        { titel: 'Vertraulich', text: 'Erheblicher Schaden, Meldepflichten möglich', beispiel: 'Kundendaten' }, { titel: 'Streng vertraulich', text: 'Existenzbedrohender Schaden', beispiel: 'Schlüsselmaterial' }] }
    },
    build(g, B) {
      const T = B.T, sl = B.liste('stufen'); if (!sl.length) return B.warnung('Keine Stufen.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), n = sl.length;
      const pal = B.f('farben', 'risiko') === 'risiko' ? (n <= 4 ? T.risk.slice(4 - n) : GS.range(n).map((i) => T.risk[Math.round(i / (n - 1) * 3)])) : GS.range(n).map((i) => T.seq[1 + Math.round(i / Math.max(1, n - 1) * 4)]);
      const sw = box.w / n, by = box.y + 90, bh = 74;
      sl.forEach((s, i) => {
        const x = box.x + i * sw, st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, s.titel);
        const base = { st, ord: 0, tip: GS.tip(s.titel, [s.text, s.beispiel ? B.t('Beispiel: {b}', { b: s.beispiel }) : null]) };
        B.rect(Object.assign({ id: 'sk:' + i, x: x + 2, y: by, w: sw - 4, h: bh, fill: pal[i], ef: 'wachsen', ori: 'links' }, base));
        B.text(Object.assign({ id: 'sk:' + i + ':n', x: x + 14, y: by, w: sw - 28, h: bh, text: (i + 1) + '  ' + (s.titel || ''), size: txt, weight: 700, color: GS.auf(pal[i], T), va: 'middle', ord: 1, dl: 0.2, bind: 'felder.stufen.' + i + '.titel' }, base));
        const t = B.text(Object.assign({ id: 'sk:' + i + ':t', x: x + 14, y: by + bh + 22, w: sw - 28, text: s.text || '', size: lab, ord: 2, dl: 0.3, bind: 'felder.stufen.' + i + '.text' }, base));
        if (s.beispiel) B.text(Object.assign({ id: 'sk:' + i + ':b', x: x + 14, y: t.y + t.h + 14, w: sw - 28, text: B.t('Beispiel: {b}', { b: s.beispiel }), size: sm, color: 'muted', ord: 3, dl: 0.35 }, base));
      });
      const a = B.f('aktuell', '');
      if (a !== '' && a != null) {
        const v = GS.clamp(GS.num(a), 1, n), mx = box.x + (v - 0.5) * sw, st = B.plan === 'einzeln' ? n + 1 : 0; if (B.plan === 'einzeln') B.schritt(n + 1, B.f('aktuellText', B.t('Stand')));
        const pf = [[box.x + sw * 0.5, by - 14], [mx, by - 14]];
        B.poly({ id: 'mark', pts: [[box.x + sw * 0.5, by - 6], [box.x + sw * 0.5 - 16, by - 34], [box.x + sw * 0.5 + 16, by - 34]], closed: true, fill: 'text', st, ord: 0, ef: 'pfad', pfad: pf, dim: false });
        B.text({ id: 'mark:t', x: box.x + sw * 0.5, y: by - 34 - lab * 1.4, anchor: 'middle', text: B.f('aktuellText', ''), size: lab, weight: 700, st, ord: 0, ef: 'pfad', pfad: pf, dim: false });
      }
    }
  });

  /* ================================================================ 50 Liniennetzplan als Roadmap */
  GS.modul({
    key: 'liniennetz', gruppe: 'plan', name: 'Liniennetzplan als Roadmap', symbol: 'roadmap',
    kurz: 'Handlungsfelder als Linien, Vorhaben als Stationen; Umstiege zeigen Abhängigkeiten.',
    felder: [{ k: 'zeiten', typ: 'strs', label: 'Zeitpunkte (; getrennt)', std: 'Q1;Q2;Q3;Q4' }, { k: 'linien', typ: 'liste', label: 'Linien (Handlungsfelder)', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }] },
      { k: 'stationen', typ: 'liste', label: 'Stationen', sub: [{ k: 'linie', typ: 'text', label: 'Linie (Kennung)' }, { k: 'zeit', typ: 'text', label: 'Zeitpunkt' }, { k: 'text', typ: 'text', label: 'Vorhaben' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['station', 'Station'], ['meilenstein', 'Meilenstein'], ['umstieg', 'Umstieg (verbindet gleiche Zeit)']] }] }],
    plaene: [['zeit', 'Zeitpunkt für Zeitpunkt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Identitätsprogramm ist die Drehscheibe: Zwei Linien hängen an seinem Abschluss', untertitel: 'Roadmap Sicherheitsprogramm 2026 bis 2027', quelle: 'Programmplanung, Beispiel',
      felder: { zeiten: 'Q3 2026;Q4 2026;Q1 2027;Q2 2027;Q3 2027;Q4 2027', linien: [{ id: 'id', text: 'Identität' }, { id: 'cl', text: 'Cloud' }, { id: 'soc', text: 'Erkennung' }, { id: 'res', text: 'Resilienz' }],
        stationen: [
          { linie: 'id', zeit: 'Q3 2026', text: 'Passkeys Pilot' }, { linie: 'id', zeit: 'Q4 2026', text: 'Tresor für Admins' }, { linie: 'id', zeit: 'Q2 2027', text: 'Zugriff nur auf Zeit', art: 'umstieg' }, { linie: 'id', zeit: 'Q4 2027', text: 'Zero Trust live', art: 'meilenstein' },
          { linie: 'cl', zeit: 'Q3 2026', text: 'Haltung messen' }, { linie: 'cl', zeit: 'Q1 2027', text: 'Landing Zone neu' }, { linie: 'cl', zeit: 'Q2 2027', text: 'Zugriff nur auf Zeit', art: 'umstieg' }, { linie: 'cl', zeit: 'Q3 2027', text: 'Eigene Schlüssel' },
          { linie: 'soc', zeit: 'Q4 2026', text: 'Regeln für Identität' }, { linie: 'soc', zeit: 'Q2 2027', text: 'Zugriff nur auf Zeit', art: 'umstieg' }, { linie: 'soc', zeit: 'Q4 2027', text: 'Automatische Eindämmung', art: 'meilenstein' },
          { linie: 'res', zeit: 'Q4 2026', text: 'Isolierte Sicherung' }, { linie: 'res', zeit: 'Q2 2027', text: 'Wiederanlauftest' }, { linie: 'res', zeit: 'Q4 2027', text: 'Krisenübung mit Aufsicht', art: 'meilenstein' }] }
    },
    build(g, B) {
      const T = B.T, zeiten = GS.strs(B.f('zeiten', '')), ll = B.liste('linien'), lids = GS.listeIds(ll, 'l'), sl = B.liste('stationen');
      if (!zeiten.length || !ll.length) return B.warnung('Zeitpunkte und Linien angeben.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), nZ = zeiten.length, nL = ll.length;
      const nameW = Math.min(240, GS.max(ll.map((l) => GS.textW(l.text || '', lab, 700, T))) + 30), headH = lab * 2;
      const x0 = box.x + nameW + 40, cw = (box.w - nameW - 80) / Math.max(1, nZ - 1 + 0.6), rowH = (box.h - headH) / nL;
      const X = (z) => x0 + zeiten.indexOf(z) * cw, Y = (i) => box.y + headH + i * rowH + rowH * 0.55;
      const stZ = (zi) => (B.plan === 'zeit' ? zi + 1 : 0); if (B.plan === 'zeit') zeiten.forEach((z, i) => B.schritt(i + 1, z));
      zeiten.forEach((z, zi) => { B.text({ id: 'zt:' + zi, x: x0 + zi * cw, y: box.y, anchor: 'middle', text: z, size: lab, weight: 700, color: 'muted', st: 0, dim: false }); B.line({ id: 'zt:' + zi + ':l', x1: x0 + zi * cw, y1: box.y + headH - 8, x2: x0 + zi * cw, y2: box.y + box.h, stroke: 'line', sw: 2, dash: 'fein', st: 0, dim: false, role: 'achse' }); });
      ll.forEach((l, i) => {
        const col = B.ser(i), y = Y(i);
        const st = sl.filter((s) => String(s.linie) === lids[i]).map((s) => zeiten.indexOf(String(s.zeit))).filter((z) => z >= 0);
        const zmin = st.length ? GS.min(st) : 0, zmax = st.length ? GS.max(st) : nZ - 1;
        B.text({ id: 'ln:' + i, x: box.x, y, vAnchor: 'middle', w: nameW, text: l.text || '', size: lab, weight: 700, color: GS.textFarbe(col, T), st: 0, grp: lids[i], bind: 'felder.linien.' + i + '.text' });
        for (let z = zmin; z < zmax; z++) B.line({ id: 'ln:' + i + ':' + z, x1: x0 + z * cw, y1: y, x2: x0 + (z + 1) * cw, y2: y, stroke: col, sw: 12, cap: 'round', st: stZ(z + 1), ord: 0, ef: 'zeichnen', grp: lids[i] });
      });
      const ums = new Map();
      sl.forEach((s, j) => {
        const li = lids.indexOf(String(s.linie)), zi = zeiten.indexOf(String(s.zeit)); if (li < 0 || zi < 0) return;
        const x = X(String(s.zeit)), y = Y(li), art = s.art || 'station', st = stZ(zi);
        if (art === 'umstieg') { const k = String(s.zeit) + '|' + (s.text || ''); if (!ums.has(k)) ums.set(k, []); ums.get(k).push({ li, x, y, st, s, j }); return; }
        const base = { st, ord: 1, grp: lids[li], tip: GS.tip(s.text, [ll[li].text + '  ·  ' + s.zeit]) };
        if (art === 'meilenstein') B.circle(Object.assign({ id: 'stn:' + j, cx: x, cy: y, r: 20, fill: 'bg', stroke: 'text', sw: 7, ef: 'wachsen', wvon: 0 }, base));
        else B.circle(Object.assign({ id: 'stn:' + j, cx: x, cy: y, r: 13, fill: 'bg', stroke: B.ser(li), sw: 5, ef: 'wachsen', wvon: 0 }, base));
        B.text(Object.assign({ id: 'stn:' + j + ':t', x: x - cw * 0.48, y: y + 26, w: cw * 0.96, text: s.text || '', size: sm, weight: art === 'meilenstein' ? 700 : 400, align: 'center', maxLines: 2, dl: 0.2, bind: 'felder.stationen.' + j + '.text' }, base));
      });
      ums.forEach((list, k) => {
        list.sort((a, b) => a.y - b.y); const x = list[0].x, y1 = list[0].y, y2 = list[list.length - 1].y, st = list[0].st;
        B.rect({ id: 'ums:' + k, x: x - 20, y: y1 - 20, w: 40, h: y2 - y1 + 40, rx: 20, fill: 'bg', stroke: 'text', sw: 5, st, ord: 2, ef: 'wachsen', ori: 'oben', tip: GS.tip(list[0].s.text, [B.t('Umstieg: {l}', { l: list.map((u) => ll[u.li].text).join(', ') })]) });
        list.forEach((u) => B.circle({ id: 'ums:' + k + ':' + u.li, cx: x, cy: u.y, r: 8, fill: B.ser(u.li), st, ord: 3 }));
        B.text({ id: 'ums:' + k + ':t', x: x + 30, y: y2 + 4, w: cw * 0.9, text: list[0].s.text || '', size: sm, weight: 700, st, ord: 3, dl: 0.3, fill: T.c.bg });
      });
    }
  });
})();
