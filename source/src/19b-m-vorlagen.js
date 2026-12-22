/* vizfoo · Module: Vorlagen für Strategie und Architektur (Teil 2)
   Führungsspannen, Fähigkeitslandkarte, Zielarchitektur, Anwendungsportfolio nach TIME, Migrationswellen, Technologiestandards, Zielbetriebsmodell. */
'use strict';

(() => {
  const S = GS.S, stufe = GS.A.stufe, marke = GS.A.marke, quadranten = GS.A.quadranten;
  const leer = (v) => v === '' || v == null;
  const klein = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
  /* Prozentangabe in der Inhaltssprache (12 % oder 12%) */
  const pc = (v, dec) => GS.fmt(v, dec) + GS.einheitSuffix('%');
  /* Stufen hoch, mittel, niedrig auch auf Englisch erkennen */
  const stufeWort = (s) => { const a = klein(s); return { high: 'hoch', medium: 'mittel', mid: 'mittel', low: 'niedrig' }[a] || a; };

  /* ================================================================ 133 Führungsspannen und -ebenen */
  GS.modul({
    key: 'spannen', gruppe: 'struktur', name: 'Führungsspannen und Ebenen', symbol: 'organisation',
    kurz: 'Organisation je Ebene als zentrierte Balken nach Köpfen, daneben die mittlere Führungsspanne gegen den Zielkorridor und der Anteil kleiner Spannen.',
    daten: { spalten: [{ k: 'ebene', label: 'Ebene', typ: 'text' }, { k: 'koepfe', label: 'Köpfe', typ: 'zahl' }, { k: 'fuehrung', label: 'Führungskräfte', typ: 'zahl' }, { k: 'spanne', label: 'Mittlere Spanne', typ: 'zahl' }, { k: 'klein', label: 'Anteil Spannen unter 4 in %', typ: 'zahl' }] },
    felder: [{ k: 'zielVon', typ: 'zahl', label: 'Zielkorridor von', std: 6 }, { k: 'zielBis', typ: 'zahl', label: 'Zielkorridor bis', std: 8 }],
    plaene: [['ebene', 'Ebene für Ebene'], ['std', 'Struktur, dann Spannen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Sieben Ebenen und kleine Spannen in der Mitte bremsen die IT, zwei Ebenen lassen sich zusammenlegen', untertitel: 'Bereich IT und Informationssicherheit, Köpfe und Führungsspannen je Ebene, Stand September 2026', quelle: 'Organisationsdiagnose, Beispieldaten',
      daten: { spalten: [{ k: 'ebene', label: 'Ebene', typ: 'text' }, { k: 'koepfe', label: 'Köpfe', typ: 'zahl' }, { k: 'fuehrung', label: 'Führung', typ: 'zahl' }, { k: 'spanne', label: 'Spanne', typ: 'zahl' }, { k: 'klein', label: 'unter 4 in %', typ: 'zahl' }],
        zeilen: [['E1 Bereichsleitung', 1, 1, 5, 0], ['E2 Hauptabteilung', 5, 5, 4.2, 20], ['E3 Abteilung', 21, 21, 3.4, 52], ['E4 Gruppe', 71, 48, 3.1, 61], ['E5 Team', 149, 37, 5.8, 22], ['E6 Fachkräfte', 214, 6, 2.5, 83], ['E7 Fachkräfte ohne Führung', 15, 0, '', '']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Ebenen.');
      const zv = B.fn('zielVon', 6), zb = B.fn('zielBis', 8), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan;
      const labW = Math.min(300, box.w * 0.2), pyrW = box.w * 0.36, sx0 = box.x + labW + pyrW + 50, sW = box.w * 0.24, kx = sx0 + sW + 60, kW = box.x + box.w - kx, kopf = sm * 2, rh = (box.h - kopf - sm * 2) / rows.length;
      const kmax = GS.max(rows.map((r) => GS.num(r.koepfe))) || 1, smax = Math.max(zb * 1.4, ...rows.map((r) => GS.num(r.spanne) || 0)), xs = GS.lin(0, smax, sx0, sx0 + sW), cx = box.x + labW + pyrW / 2;
      const s2 = plan === 'std' ? 1 : 0; if (plan === 'std') { B.schritt(0, B.t('Köpfe je Ebene')); B.schritt(1, B.t('Spannen gegen Zielkorridor')); } if (plan === 'ebene') rows.forEach((r, i) => B.schritt(i + 1, String(r.ebene)));
      B.text({ id: 'h:p', x: cx, y: box.y, anchor: 'middle', text: B.t('Köpfe je Ebene'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'h:s', x: sx0, y: box.y, w: sW, text: B.t('Mittlere Spanne'), size: sm, weight: 700, color: 'muted', st: s2, dim: false });
      B.text({ id: 'h:k', x: kx, y: box.y, w: kW, text: B.t('Spannen unter 4'), size: sm, weight: 700, color: 'muted', st: s2, dim: false });
      const y0 = box.y + kopf, yE = y0 + rows.length * rh;
      B.rect({ id: 'z', x: xs(zv), y: y0 - 4, w: xs(zb) - xs(zv), h: yE - y0 + 8, fill: 'panel2', st: s2, dim: false, role: 'referenz' });
      B.text({ id: 'z:t', x: (xs(zv) + xs(zb)) / 2, y: yE + 8, anchor: 'middle', text: B.t('Ziel {a} bis {b}', { a: GS.fmt(zv), b: GS.fmt(zb) }), size: sm, weight: 700, color: 'title', st: s2, dim: false });
      /* Führungskräfte, Spanne und Anteil dürfen fehlen (unterste Ebene), die Köpfe nicht */
      B.luecke(rows.filter((r) => GS.zahlLesen(r.koepfe) == null).length);
      GS.D.meldeNegative(B, rows.filter((r) => GS.num(r.fuehrung) < 0).length);
      let unter = 0;
      rows.forEach((r, i) => {
        const y = y0 + i * rh, cy = y + rh / 2, hatK = GS.zahlLesen(r.koepfe) != null, hatF = GS.zahlLesen(r.fuehrung) != null && GS.num(r.fuehrung) >= 0, k = GS.num(r.koepfe), f = GS.num(r.fuehrung), sp = GS.zahlLesen(r.spanne), kl = GS.zahlLesen(r.klein), w = Math.max(6, pyrW * k / kmax), st = plan === 'ebene' ? i + 1 : 0, stS = plan === 'ebene' ? i + 1 : s2;
        const base = { grp: 'e' + i, kat: String(r.ebene), tip: GS.tip(String(r.ebene), [!hatK ? null : hatF ? B.t('{k} Köpfe, davon {f} mit Führung', { k: GS.fmt(k), f: GS.fmt(f) }) : B.t('{k} Köpfe', { k: GS.fmt(k) }), sp != null ? B.t('mittlere Spanne {s}', { s: GS.fmt(sp, 1) }) : null, kl != null ? B.t('{p} % der Spannen unter 4', { p: GS.fmt(kl) }) : null]) };
        B.text(Object.assign({}, base, { id: 'l:' + i, x: box.x, y, w: labW - 16, h: rh, text: String(r.ebene), size: sm, weight: 700, va: 'middle', maxLines: 2, st, bind: GS.D.cellBind(r, B, 'ebene') }));
        if (hatK) B.rect(Object.assign({}, base, { id: 'p:' + i, x: cx - w / 2, y: y + 4, w, h: rh - 8, fill: GS.mix(T.c.primary, T.c.bg, 0.12 + 0.5 * i / Math.max(1, rows.length - 1)), st, ef: 'wachsen', ori: 'mitte', bind: GS.D.cellBind(r, B, 'koepfe') }));
        if (f > 0 && f < k) B.rect(Object.assign({}, base, { id: 'p:' + i + ':f', x: cx - w / 2, y: y + 4, w: Math.max(3, w * f / k), h: rh - 8, fill: null, stroke: 'text', sw: 2, st, dl: 0.2 }));
        const tIn = hatK && w > GS.textW(GS.fmt(k), sm, 700, T) + 16; B.text(Object.assign({}, base, { id: 'p:' + i + ':t', x: tIn ? cx - w / 2 : cx + w / 2 + 8, y: cy, vAnchor: 'middle', w: tIn ? w : 120, text: hatK ? GS.fmt(k) : '–', size: sm, weight: 700, color: tIn ? GS.auf(GS.mix(T.c.primary, T.c.bg, 0.12 + 0.5 * i / Math.max(1, rows.length - 1)), T) : 'text', align: tIn ? 'center' : 'left', st, dl: 0.2 }));
        if (sp != null) { const aus = sp < zv || sp > zb; if (sp < zv) unter++;
          B.line(Object.assign({}, base, { id: 's:' + i + ':l', x1: sx0, y1: cy, x2: xs(sp), y2: cy, stroke: 'line', sw: 2, st: stS }));
          if (aus) B.rect(Object.assign({}, base, { id: 's:' + i, x: xs(sp) - 9, y: cy - 9, w: 18, h: 18, fill: 'neg', st: stS, ef: 'wachsen', wvon: 0, bind: GS.D.cellBind(r, B, 'spanne') }));
          else B.circle(Object.assign({}, base, { id: 's:' + i, cx: xs(sp), cy, r: 10, fill: 'primary', st: stS, ef: 'wachsen', wvon: 0, bind: GS.D.cellBind(r, B, 'spanne') }));
          B.text(Object.assign({}, base, { id: 's:' + i + ':t', x: xs(sp) + 16, y: cy, vAnchor: 'middle', text: GS.fmt(sp, 1), size: sm, weight: 700, color: aus ? 'negText' : 'text', st: stS, fill: 'bg' })); }
        if (kl != null) { const bw = kW - 80;
          B.rect(Object.assign({}, base, { id: 'k:' + i + ':g', x: kx, y: cy - 8, w: bw, h: 16, fill: 'panel2', st: stS, dim: false }));
          B.rect(Object.assign({}, base, { id: 'k:' + i, x: kx, y: cy - 8, w: bw * GS.clamp(kl, 0, 100) / 100, h: 16, fill: kl >= 50 ? 'neg' : 'lineStrong', st: stS, ef: 'wachsen', ori: 'links', bind: GS.D.cellBind(r, B, 'klein') }));
          B.text(Object.assign({}, base, { id: 'k:' + i + ':t', x: kx + bw + 10, y: cy, vAnchor: 'middle', text: pc(kl), size: sm, weight: kl >= 50 ? 700 : 400, color: kl >= 50 ? 'negText' : 'text', st: stS })); }
      });
      B.text({ id: 'f', x: box.x, y: box.y + box.h - sm * 1.4, w: box.w, text: B.t('{n} Ebenen, {u} mit mittlerer Spanne unter dem Zielkorridor. Gerahmt im Balken: Anteil der Führungskräfte.', { n: rows.length, u: unter }), size: sm, color: 'muted', maxLines: 1, st: s2, dim: false });
    }
  });

  /* ================================================================ 134 Fähigkeitslandkarte */
  GS.modul({
    key: 'capabilitymap', gruppe: 'struktur', name: 'Fähigkeitslandkarte mit Reifegradlücke', symbol: 'architektur',
    kurz: 'Fachliche Fähigkeiten nach Domänen; jede Kachel zeigt den Reifegrad heute und das Ziel auf fünf Stufen, große Lücken sind gerahmt, die Spaltenköpfe zählen sie.',
    daten: { spalten: [{ k: 'domaene', label: 'Domäne', typ: 'text' }, { k: 'faehigkeit', label: 'Fähigkeit', typ: 'text' }, { k: 'ist', label: 'Reifegrad heute 1 bis 5', typ: 'zahl' }, { k: 'soll', label: 'Ziel 1 bis 5', typ: 'zahl' }] },
    felder: [{ k: 'grenze', typ: 'zahl', label: 'Große Lücke ab Stufen', std: 2 }],
    plaene: [['domaene', 'Domäne für Domäne'], ['std', 'Landkarte, dann Lücken'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die größten Lücken liegen in Erkennung und Wiederherstellung, Schutzfähigkeiten sind weitgehend auf Zielniveau', untertitel: 'Sicherheitsfähigkeiten nach den Funktionen des NIST CSF 2.0, Reifegrad heute und Ziel 2028 auf fünf Stufen', quelle: 'Reifegradbewertung, Beispieldaten',
      daten: { spalten: [{ k: 'domaene', label: 'Domäne', typ: 'text' }, { k: 'faehigkeit', label: 'Fähigkeit', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'soll', label: 'Soll', typ: 'zahl' }],
        zeilen: [['Steuern', 'Risikostrategie', 3, 4], ['Steuern', 'Rollen und Verantwortung', 4, 4], ['Steuern', 'Lieferkette', 2, 4], ['Identifizieren', 'Inventar', 3, 4], ['Identifizieren', 'Risikobewertung', 3, 4], ['Identifizieren', 'Verbesserung', 2, 3], ['Schützen', 'Identität und Zugriff', 4, 5], ['Schützen', 'Schulung', 4, 4], ['Schützen', 'Datensicherheit', 3, 4], ['Schützen', 'Plattformen', 4, 4],
          ['Erkennen', 'Überwachung', 2, 4], ['Erkennen', 'Analyse von Ereignissen', 2, 5], ['Reagieren', 'Vorfallmanagement', 3, 4], ['Reagieren', 'Kommunikation', 3, 4], ['Reagieren', 'Eindämmung', 2, 4], ['Wiederherstellen', 'Wiederanlauf', 2, 4], ['Wiederherstellen', 'Tests', 1, 4]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Fähigkeiten.');
      const Dm = []; rows.forEach((r) => { const k = String(r.domaene || B.t('Weitere')); let d = Dm.find((x) => x.k === k); if (!d) { d = { k, r: [] }; Dm.push(d); } d.r.push(r); });
      const gr = B.fn('grenze', 2), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, gap = 14, legH = sm * 2.2, plan = B.plan, cw = (box.w - gap * (Dm.length - 1)) / Dm.length, kopf = lab * 3.3;
      const maxN = GS.max(Dm.map((d) => d.r.length)), kh = Math.min(120, (box.h - kopf - legH - (maxN - 1) * 10) / maxN), sL = plan === 'std' ? 1 : 0, luecken = [];
      if (plan === 'domaene') Dm.forEach((d, j) => B.schritt(j + 1, d.k)); if (plan === 'std') { B.schritt(0, B.t('Fähigkeiten und Reifegrad')); B.schritt(1, B.t('Große Lücken')); }
      /* ohne heutigen Reifegrad keine Stufen, ohne Ziel keine Lücke: beides wird gemeldet statt mit 0 gerechnet */
      const hatI = (r) => GS.zahlLesen(r.ist) != null, hatS = (r) => GS.zahlLesen(r.soll) != null; B.luecke(GS.sum(rows.map((r) => (hatI(r) ? 0 : 1) + (hatS(r) ? 0 : 1))));
      GS.D.meldeSkala(B, rows, ['ist', 'soll'], 0, 5);
      Dm.forEach((d, j) => {
        const x = box.x + j * (cw + gap), st = plan === 'domaene' ? j + 1 : 0, nL = d.r.filter((r) => hatI(r) && hatS(r) && GS.num(r.soll) - GS.num(r.ist) >= gr).length;
        B.rect({ id: 'd:' + j, x, y: box.y, w: cw, h: kopf - 10, fill: 'primary', rx: 3, st, grp: 'd' + j });
        B.text({ id: 'd:' + j + ':t', x: x + 10, y: box.y + 6, w: cw - 20, text: d.k, size: lab, weight: 700, color: GS.auf(T.c.primary, T), maxLines: 1, align: 'center', st, grp: 'd' + j });
        B.text({ id: 'd:' + j + ':n', x: x + 10, y: box.y + 6 + lab * 1.25, w: cw - 20, text: nL ? B.tn(nL, '1 große Lücke', '{n} große Lücken') : B.t('keine große Lücke'), size: sm, color: GS.auf(T.c.primary, T), align: 'center', maxLines: 1, st: plan === 'std' ? sL : st, grp: 'd' + j });
        d.r.forEach((r, q) => {
          const y = box.y + kopf + q * (kh + 10), ist = GS.clamp(Math.round(GS.num(r.ist)), 0, 5), soll = GS.clamp(Math.round(GS.num(r.soll)), 0, 5), voll = hatI(r) && hatS(r), l = voll ? soll - ist : 0, gross = voll && l >= gr;
          const base = { st, ord: q, grp: 'd' + j, kat: !voll ? '' : gross ? B.t('große Lücke') : l > 0 ? B.t('Lücke') : B.t('auf Ziel'), tip: GS.tip(String(r.faehigkeit), [B.t('Reifegrad heute {i}, Ziel {s}', { i: hatI(r) ? ist : '–', s: hatS(r) ? soll : '–' }), !voll ? null : l > 0 ? B.tn(l, 'Lücke 1 Stufe', 'Lücke {n} Stufen') : B.t('auf Zielniveau')]) };
          B.rect(Object.assign({}, base, { id: 'f:' + j + ':' + q, x, y, w: cw, h: kh, fill: 'panel2', rx: 3 }));
          B.text(Object.assign({}, base, { id: 'f:' + j + ':' + q + ':t', x: x + 10, y: y + 8, w: cw - 20, h: kh - 20 - 22, text: String(r.faehigkeit || ''), size: sm, weight: 700, maxLines: 2, bind: GS.D.cellBind(r, B, 'faehigkeit') }));
          const s = Math.min(22, (cw - 20 - 4 * 4) / 5), by = y + kh - s - 9;
          if (!hatI(r)) B.text(Object.assign({}, base, { id: 'f:' + j + ':' + q + ':s', x: x + 10, y: by + s / 2, vAnchor: 'middle', text: '–', size: sm, weight: 700, color: 'muted', dl: 0.1 }));
          else GS.range(5).forEach((z) => B.rect(Object.assign({}, base, { id: 'f:' + j + ':' + q + ':s' + z, x: x + 10 + z * (s + 4), y: by, w: s, h: s, fill: z < ist ? 'primary' : 'bg', stroke: z < ist ? null : z < soll ? 'primary' : 'line', sw: z < soll ? 2.5 : 1, dash: z >= ist && z < soll ? null : null, dl: 0.1 + z * 0.03, ord: q + z * 0.001 })));
          if (gross) { luecken.push('f:' + j + ':' + q + ':r'); B.rect({ id: 'f:' + j + ':' + q + ':r', x: x - 3, y: y - 3, w: cw + 6, h: kh + 6, fill: null, stroke: 'grenze', sw: 3, rx: 4, st: plan === 'std' ? sL : st, ef: 'zeichnen', grp: 'd' + j }); }
          if (l > 0) B.text(Object.assign({}, base, { id: 'f:' + j + ':' + q + ':l', x: x + cw - 10, y: by + s / 2, anchor: 'end', vAnchor: 'middle', text: '+' + l, size: sm, weight: 700, color: gross ? 'negText' : 'text', st: plan === 'std' ? sL : st, dl: 0.3 }));
        });
      });
      if (plan === 'std') B.hebe(sL, luecken);
      const ly = box.y + box.h - legH / 2; let lx = box.x;
      B.rect({ id: 'lg:a', x: lx, y: ly - 9, w: 18, h: 18, fill: 'primary', st: 0, dim: false, role: 'legende' }); let t = B.text({ id: 'lg:a:t', x: lx + 26, y: ly, vAnchor: 'middle', text: B.t('Reifegrad heute'), size: sm, st: 0, dim: false, role: 'legende' }); lx += 26 + t.w + 24;
      B.rect({ id: 'lg:b', x: lx, y: ly - 9, w: 18, h: 18, fill: 'bg', stroke: 'primary', sw: 2.5, st: 0, dim: false, role: 'legende' }); t = B.text({ id: 'lg:b:t', x: lx + 26, y: ly, vAnchor: 'middle', text: B.t('Stufen bis zum Ziel'), size: sm, st: 0, dim: false, role: 'legende' }); lx += 26 + t.w + 24;
      B.rect({ id: 'lg:c', x: lx, y: ly - 11, w: 30, h: 22, fill: null, stroke: 'grenze', sw: 3, rx: 3, st: 0, dim: false, role: 'legende' }); B.text({ id: 'lg:c:t', x: lx + 40, y: ly, vAnchor: 'middle', text: B.t('Lücke ab {n} Stufen', { n: GS.fmt(gr) }), size: sm, st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 135 Zielarchitektur */
  const ART = { neu: ['neu', 0], ausbauen: ['ausbauen', 1], beibehalten: ['beibehalten', 2], abloesen: ['ablösen', 3] };
  GS.modul({
    key: 'zielarchitektur', gruppe: 'struktur', name: 'Zielarchitektur mit Veränderungsart', symbol: 'architektur',
    kurz: 'Schichten der Zielarchitektur mit ihren Bausteinen; jede Kachel zeigt in Fläche, Rahmen und Wort, ob sie neu entsteht, ausgebaut, beibehalten oder abgelöst wird. Querschnittsfunktionen rechts über alle Schichten.',
    daten: { spalten: [{ k: 'schicht', label: 'Schicht', typ: 'text' }, { k: 'baustein', label: 'Baustein', typ: 'text' }, { k: 'art', label: 'Art (neu, ausbauen, beibehalten, ablösen)', typ: 'text' }, { k: 'hinweis', label: 'Hinweis', typ: 'text' }] },
    felder: [{ k: 'querschnitt', typ: 'strs', label: 'Querschnittsfunktionen', std: '' }, { k: 'querTitel', typ: 'text', label: 'Titel Querschnitt', std: 'Querschnitt' }],
    plaene: [['schicht', 'Schicht für Schicht'], ['art', 'Nach Veränderungsart'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Zielarchitektur 2028 ersetzt drei Altbausteine und baut die Identitätsschicht neu auf', untertitel: 'Zielarchitektur der Sicherheitsplattform nach Schichten, Veränderung gegenüber heute', quelle: 'Architekturboard, Beispielinhalte', felder: { querschnitt: 'Protokollierung\nSchlüsselverwaltung\nRichtlinien als Code\nNotfallbetrieb', querTitel: 'Querschnitt' },
      daten: { spalten: [{ k: 'schicht', label: 'Schicht', typ: 'text' }, { k: 'baustein', label: 'Baustein', typ: 'text' }, { k: 'art', label: 'Art', typ: 'text' }, { k: 'hinweis', label: 'Hinweis', typ: 'text' }],
        zeilen: [['Zugang und Kanäle', 'Portal für Kunden', 'beibehalten', ''], ['Zugang und Kanäle', 'Zugang für Partner', 'neu', 'ersetzt VPN-Zugang'], ['Zugang und Kanäle', 'VPN-Konzentrator', 'abloesen', 'bis Q2 2028'],
          ['Identität', 'Verzeichnis in der Cloud', 'ausbauen', ''], ['Identität', 'Passkeys', 'neu', ''], ['Identität', 'Tresor für Adminkonten', 'neu', ''], ['Identität', 'Altverzeichnis', 'abloesen', 'nach Migration'],
          ['Erkennung und Reaktion', 'SIEM in der Cloud', 'neu', 'ersetzt Alt-SIEM'], ['Erkennung und Reaktion', 'EDR', 'beibehalten', ''], ['Erkennung und Reaktion', 'Automatisierung', 'ausbauen', ''], ['Erkennung und Reaktion', 'Alt-SIEM', 'abloesen', 'Ende 2027'],
          ['Daten', 'Klassifizierung', 'neu', ''], ['Daten', 'Verschlüsselung', 'beibehalten', ''], ['Daten', 'Abflusskontrolle', 'ausbauen', ''],
          ['Infrastruktur', 'Rechenzentrum', 'beibehalten', ''], ['Infrastruktur', 'Cloud-Landezone', 'ausbauen', ''], ['Infrastruktur', 'Mikrosegmentierung', 'neu', '']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Bausteine.');
      const L = []; rows.forEach((r) => { const k = String(r.schicht || B.t('Weitere')); let s = L.find((x) => x.k === k); if (!s) { s = { k, r: [] }; L.push(s); } s.r.push(r); });
      const art = (r) => { const a = klein(r.art); return ART[a] ? a : a.startsWith('abl') || a.startsWith('repl') || a.startsWith('reti') ? 'abloesen' : a.startsWith('aus') || a.startsWith('exp') || a.startsWith('ext') ? 'ausbauen' : a.startsWith('neu') || a.startsWith('new') ? 'neu' : 'beibehalten'; };
      const Q = GS.strs(B.f('querschnitt', '')), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan, legH = sm * 2.4, labW = Math.min(250, box.w * 0.16), qW = Q.length ? Math.min(240, box.w * 0.16) : 0, gap = 10;
      const rh = (box.h - legH - gap * (L.length - 1)) / L.length, x0 = box.x + labW, x1 = box.x + box.w - (qW ? qW + 16 : 0), zahl = { neu: 0, ausbauen: 0, beibehalten: 0, abloesen: 0 };
      if (plan === 'schicht') L.forEach((s, i) => B.schritt(i + 1, s.k)); if (plan === 'art') ['beibehalten', 'ausbauen', 'neu', 'abloesen'].forEach((a, i) => B.schritt(i + 1, B.t(ART[a][0])));
      const stil = (a) => ({ neu: { fill: 'primary', stroke: null, sw: 0, dash: null, col: GS.auf(T.c.primary, T) }, ausbauen: { fill: GS.mix(T.c.primary, T.c.bg, 0.78), stroke: 'primary', sw: 3, dash: null, col: 'title' }, beibehalten: { fill: 'panel2', stroke: null, sw: 0, dash: null, col: 'text' }, abloesen: { fill: 'bg', stroke: 'grenze', sw: 2.5, dash: 'dash', col: 'muted' } })[a];
      L.forEach((s, i) => {
        const y = box.y + i * (rh + gap), stS = plan === 'schicht' ? i + 1 : 0;
        B.rect({ id: 'l:' + i, x: box.x, y, w: x1 - box.x, h: rh, fill: 'panel3', rx: 4, st: stS, dim: false });
        B.text({ id: 'l:' + i + ':t', x: box.x + 14, y, w: labW - 28, h: rh, text: s.k, size: lab, weight: 700, color: 'title', va: 'middle', maxLines: 3, st: stS, dim: false });
        const n = s.r.length, bw = Math.min(260, (x1 - x0 - 12 - gap * (n - 1)) / n);
        s.r.forEach((r, q) => {
          const a = art(r), st0 = stil(a), x = x0 + q * (bw + gap), st = plan === 'schicht' ? stS : plan === 'art' ? ['beibehalten', 'ausbauen', 'neu', 'abloesen'].indexOf(a) + 1 : 0; zahl[a]++;
          const base = { st, ord: q, grp: a, kat: B.t(ART[a][0]), tip: GS.tip(String(r.baustein), [B.t(ART[a][0]), r.hinweis || null]) };
          B.rect(Object.assign({}, base, { id: 'b:' + i + ':' + q, x, y: y + 8, w: bw, h: rh - 16, fill: st0.fill, stroke: st0.stroke, sw: st0.sw, dash: st0.dash, rx: 4 }));
          B.text(Object.assign({}, base, { id: 'b:' + i + ':' + q + ':t', x: x + 10, y: y + 14, w: bw - 20, h: rh - 28 - (r.hinweis ? sm * 1.3 : 0) - sm * 1.3, text: String(r.baustein || ''), size: sm, weight: 700, color: st0.col, va: 'middle', align: 'center', maxLines: 2, bind: GS.D.cellBind(r, B, 'baustein') }));
          B.text(Object.assign({}, base, { id: 'b:' + i + ':' + q + ':a', x: x + 10, y: y + rh - 14 - sm * 1.3 * (r.hinweis ? 2 : 1), w: bw - 20, text: B.t(ART[a][0]), size: sm, color: st0.col === 'title' || st0.col === 'text' ? 'muted' : st0.col, align: 'center', maxLines: 1, dl: 0.1 }));
          if (r.hinweis) B.text(Object.assign({}, base, { id: 'b:' + i + ':' + q + ':h', x: x + 10, y: y + rh - 14 - sm * 1.3, w: bw - 20, text: String(r.hinweis), size: sm, color: st0.col === GS.auf(T.c.primary, T) ? st0.col : 'muted', align: 'center', maxLines: 1, dl: 0.15, bind: GS.D.cellBind(r, B, 'hinweis') }));
        });
      });
      if (qW) { const qx = box.x + box.w - qW, qh = box.h - legH;
        B.rect({ id: 'q', x: qx, y: box.y, w: qW, h: qh, fill: 'panel2', rx: 4, st: 0, dim: false });
        B.text({ id: 'q:t', x: qx + 14, y: box.y + 12, w: qW - 28, text: B.f('querTitel', B.t('Querschnitt')), size: lab, weight: 700, color: 'title', st: 0, dim: false, bind: 'felder.querTitel' });
        const zh = (qh - lab * 2.4 - 10) / Q.length;
        Q.forEach((t, i) => { const y = box.y + lab * 2.2 + i * zh; B.rect({ id: 'q:' + i, x: qx + 12, y: y + 4, w: qW - 24, h: zh - 8, fill: 'bg', stroke: 'line', sw: 1.5, rx: 3, st: 0, dim: false });
          B.text({ id: 'q:' + i + ':t', x: qx + 20, y: y + 4, w: qW - 40, h: zh - 8, text: t, size: sm, weight: 700, align: 'center', va: 'middle', maxLines: 2, st: 0, dim: false }); }); }
      const ly = box.y + box.h - legH / 2 + 4; let lx = box.x;
      ['neu', 'ausbauen', 'beibehalten', 'abloesen'].forEach((a) => { const st0 = stil(a); B.rect({ id: 'lg:' + a, x: lx, y: ly - 11, w: 34, h: 22, fill: st0.fill, stroke: st0.stroke || (a === 'beibehalten' ? 'lineStrong' : null), sw: st0.sw || 1.5, dash: st0.dash, rx: 3, st: 0, dim: false, role: 'legende' });
        const t = B.text({ id: 'lg:' + a + ':t', x: lx + 44, y: ly, vAnchor: 'middle', text: B.t(ART[a][0]) + ' (' + zahl[a] + ')', size: sm, st: 0, dim: false, role: 'legende' }); lx += 44 + t.w + 30; });
    }
  });

  /* ================================================================ 136 Anwendungsportfolio nach TIME */
  GS.modul({
    key: 'time', gruppe: 'entscheidung', name: 'Anwendungsportfolio nach TIME', symbol: 'inventar',
    kurz: 'Anwendungen nach fachlichem Wert und technischem Zustand in den Feldern Investieren, Migrieren, Tolerieren und Eliminieren; Kreisgröße nach Betriebskosten, Summen je Feld.',
    daten: { spalten: [{ k: 'anwendung', label: 'Anwendung', typ: 'text' }, { k: 'fachwert', label: 'Fachlicher Wert 1 bis 5', typ: 'zahl' }, { k: 'technik', label: 'Technischer Zustand 1 bis 5', typ: 'zahl' }, { k: 'kosten', label: 'Betriebskosten', typ: 'zahl' }], pflicht: ['fachwert', 'technik'] },
    felder: [{ k: 'einheit', typ: 'text', label: 'Einheit Kosten', std: 'Mio. Euro' }, { k: 'felder', typ: 'strs', label: 'Feldnamen (oben links, oben rechts, unten links, unten rechts)', std: 'Migrieren\nInvestieren\nEliminieren\nTolerieren' }],
    plaene: [['std', 'Felder, Anwendungen, Summen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ein Viertel der Betriebskosten steckt in Anwendungen, die wir eliminieren sollten', untertitel: 'Sicherheitsanwendungen nach fachlichem Wert und technischem Zustand, Kreisgröße nach Betriebskosten in Mio. Euro je Jahr', quelle: 'Anwendungsinventar, Beispieldaten',
      daten: { spalten: [{ k: 'anwendung', label: 'Anwendung', typ: 'text' }, { k: 'fachwert', label: 'Fachwert', typ: 'zahl' }, { k: 'technik', label: 'Technik', typ: 'zahl' }, { k: 'kosten', label: 'Kosten', typ: 'zahl' }],
        zeilen: [['EDR-Plattform', 4.6, 4.4, 1.2], ['Cloud-Verzeichnis', 4.8, 4.1, 0.9], ['Alt-SIEM', 4.2, 1.7, 1.6], ['Ticketsystem Sicherheit', 3.4, 2.2, 0.4], ['VPN-Konzentrator', 2.1, 1.8, 0.7], ['Eigenes Schwachstellentool', 1.6, 1.4, 0.5], ['Schulungsportal', 2.4, 4.0, 0.2], ['Zertifikatsverwaltung', 4.0, 3.6, 0.3], ['Altverzeichnis', 2.6, 1.2, 0.6], ['Datenschutzportal', 2.0, 3.4, 0.15]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Anwendungen.');
      const fn = GS.strs(B.f('felder', '')), ein = B.f('einheit', ''), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, listW = Math.min(420, box.w * 0.28);
      const it = rows.map((r, i) => ({ r, i, k: String(r.anwendung), f: GS.clamp(GS.num(r.fachwert), 1, 5), t: GS.clamp(GS.num(r.technik), 1, 5), hatC: GS.zahlLesen(r.kosten) != null && GS.num(r.kosten) >= 0, c: Math.max(0, GS.num(r.kosten)) })); it.forEach((x) => { x.q = (x.f >= 3 ? 0 : 2) + (x.t >= 3 ? 1 : 0); });
      /* Kosten bestimmen Kreisgröße und Summe je Feld: ohne sie kleiner Kreis, in der Summe nicht enthalten, gemeldet, wenn andere welche haben */
      GS.D.meldeNegative(B, rows.filter((r) => GS.num(r.kosten) < 0).length); GS.D.meldeSkala(B, rows, ['fachwert', 'technik'], 1, 5);
      const ohneC = it.filter((x) => GS.zahlLesen(x.r.kosten) == null).length; if (ohneC < it.length) B.luecke(ohneC);
      const x0 = box.x + 60, x1 = box.x + box.w - listW - 30, y0 = box.y + 10, y1 = box.y + box.h - sm * 3.2, xs = GS.lin(1, 5, x0, x1), ys = GS.lin(1, 5, y1, y0), d = GS.decFor(it.map((x) => x.c)) ? 1 : 0;
      const plan = B.plan === 'std', s = (k) => (plan ? k : 0); if (plan) { B.schritt(0, B.t('Felder')); B.schritt(1, B.t('Anwendungen')); B.schritt(2, B.t('Kosten je Feld')); }
      quadranten(B, x0, y0, x1, y1, xs(3), ys(3), fn, 0, { hebe: 2 });
      B.text({ id: 'ax:t', x: x1, y: y1 + 8, anchor: 'end', text: B.t('technischer Zustand →'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'ay:t', x: x0 - 10, y: y0 - 2, anchor: 'end', text: B.t('Wert ↑'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      [1, 3, 5].forEach((v) => { if (v < 5) B.text({ id: 'xt' + v, x: xs(v), y: y1 + 8, anchor: 'middle', text: String(v), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); if (v < 5) B.text({ id: 'yt' + v, x: x0 - 10, y: ys(v), anchor: 'end', vAnchor: 'middle', text: String(v), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); });
      const cmax = GS.max(it.map((x) => x.c)) || 1, rmax = Math.min(46, (x1 - x0) * 0.055), formen = ['raute', 'kreis', 'quadrat', 'dreieck'], tot = GS.sum(it.map((x) => x.c)) || 1;
      it.slice().sort((a, b) => b.c - a.c).forEach((x) => { const r = Math.max(12, rmax * Math.sqrt(x.c / cmax)), cx = xs(x.t), cy = ys(x.f), col = x.q === 2 ? T.c.neg : x.q === 1 ? T.c.primary : GS.mix(T.c.primary, T.c.bg, 0.5);
        const base = { st: s(1), ord: x.i * 0.01, grp: 'q' + x.q, kat: fn[x.q] || '', tip: GS.tip((x.i + 1) + '  ' + x.k, [fn[x.q] || '', B.t('fachlicher Wert {v}', { v: GS.fmt(x.f, 1) }), B.t('technischer Zustand {v}', { v: GS.fmt(x.t, 1) }), !x.hatC ? null : B.t('Kosten {v}', { v: GS.mitEinheit(GS.fmt(x.c, 2), ein) })]), bind: GS.D.cellBind(x.r, B, 'fachwert') };
        B.circle(Object.assign({}, base, { id: 'a:' + x.i, cx, cy, r, fill: col, stroke: 'bg', sw: 2.5, ef: 'wachsen', wvon: 0 }));
        B.text(Object.assign({}, base, { id: 'a:' + x.i + ':n', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, text: String(x.i + 1), size: sm, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', noshrink: true, dl: 0.1 })); });
      /* Liste je Feld mit Kostensumme */
      const lx = box.x + box.w - listW; let ly = box.y;
      [1, 0, 3, 2].forEach((q) => { const arr = it.filter((x) => x.q === q), sumC = GS.sum(arr.map((x) => x.c));
        B.text({ id: 'l:' + q, x: lx, y: ly, w: listW - 130, text: fn[q] || '', size: lab, weight: 700, color: q === 2 ? 'negText' : 'title', st: s(2), dim: false, grp: 'q' + q });
        B.text({ id: 'l:' + q + ':s', x: box.x + box.w, y: ly, anchor: 'end', text: GS.mitEinheit(GS.fmt(sumC, d + 1), ein) + ' · ' + pc(sumC / tot * 100, 0), size: sm, weight: 700, st: s(2), dim: false, grp: 'q' + q });
        ly += lab * 1.35;
        arr.forEach((x) => { B.text({ id: 'l:' + q + ':' + x.i, x: lx + 8, y: ly, w: listW - 8, text: (x.i + 1) + '  ' + x.k, size: sm, maxLines: 1, st: s(1), grp: 'q' + q, bind: GS.D.cellBind(x.r, B, 'anwendung') }); ly += sm * 1.3; });
        ly += sm * 0.6; });
      if (plan) B.hebe(2, it.filter((x) => x.q === 2).map((x) => 'a:' + x.i).concat(['l:2', 'l:2:s']));
    }
  });

  /* ================================================================ 137 Migrationswellen */
  const KRIT = { hoch: 'quadrat', mittel: 'dreieck', niedrig: 'kreis' };
  GS.modul({
    key: 'migrationswellen', gruppe: 'plan', name: 'Migrationswellen zur Zielplattform', symbol: 'roadmap',
    kurz: 'Anwendungen in Wellen von heute bis zur Zielplattform, gruppiert nach Ziel; Kritikalität als Form, der kumulierte Fortschritt als Treppe über den Wellen.',
    daten: { spalten: [{ k: 'anwendung', label: 'Anwendung', typ: 'text' }, { k: 'welle', label: 'Welle (0 = bleibt)', typ: 'zahl' }, { k: 'ziel', label: 'Zielplattform', typ: 'text' }, { k: 'kritikalitaet', label: 'Kritikalität (hoch, mittel, niedrig)', typ: 'text' }], pflicht: ['welle'] },
    felder: [{ k: 'wellen', typ: 'strs', label: 'Namen der Wellen', std: '' }, { k: 'bleibtText', typ: 'text', label: 'Beschriftung für Welle 0', std: 'bleibt vorerst' }],
    plaene: [['welle', 'Welle für Welle'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Wellen bringen 15 von 18 Anwendungen bis Ende 2028 auf die Zielplattform, kritische zuletzt', untertitel: 'Migration der Sicherheitsanwendungen in die Cloud-Landezone und auf Plattformdienste', quelle: 'Migrationsplanung, Beispielinhalte', felder: { wellen: 'Welle 1  ·  bis Q2 2027\nWelle 2  ·  bis Q4 2027\nWelle 3  ·  bis Q4 2028' },
      daten: { spalten: [{ k: 'anwendung', label: 'Anwendung', typ: 'text' }, { k: 'welle', label: 'Welle', typ: 'zahl' }, { k: 'ziel', label: 'Ziel', typ: 'text' }, { k: 'kritikalitaet', label: 'Kritikalität', typ: 'text' }],
        zeilen: [['Schulungsportal', 1, 'SaaS', 'niedrig'], ['Phishing-Simulation', 1, 'SaaS', 'niedrig'], ['Datenschutzportal', 1, 'SaaS', 'mittel'], ['Zertifikatsdienst', 1, 'Landezone', 'mittel'], ['Schwachstellenscanner', 1, 'Landezone', 'mittel'], ['Ticketsystem Sicherheit', 2, 'SaaS', 'mittel'], ['Bedrohungsdaten', 2, 'Landezone', 'niedrig'], ['Protokollsammler', 2, 'Landezone', 'hoch'], ['Sandbox', 2, 'Landezone', 'mittel'], ['Richtlinienverwaltung', 2, 'Plattformdienst', 'mittel'],
          ['SIEM', 3, 'Plattformdienst', 'hoch'], ['Tresor für Adminkonten', 3, 'Landezone', 'hoch'], ['Verzeichnisdienst', 3, 'Plattformdienst', 'hoch'], ['Netzwerkzugangskontrolle', 3, 'Landezone', 'hoch'], ['Forensik-Labor', 3, 'Landezone', 'mittel'], ['Hardware-Sicherheitsmodul', 0, 'Rechenzentrum', 'hoch'], ['Netzwerksensoren', 0, 'Rechenzentrum', 'hoch'], ['Notfall-Arbeitsplätze', 0, 'Rechenzentrum', 'mittel']] }
    },
    build(g, B) {
      const T = B.T, alleZ = GS.D.ohneNegative(B, B.zeilen(), 'welle'), MAXW = 24, rows = alleZ.filter((r) => GS.num(r.welle) <= MAXW); if (!alleZ.length) return B.warnung('Keine Anwendungen.');
      if (rows.length < alleZ.length) B.warnung('Mehr als {m} Wellen lassen sich nicht zeigen: Anwendungen mit einer höheren Nummer fehlen in der Grafik.', { m: MAXW }); if (!rows.length) return;
      const W = Math.max(1, ...rows.map((r) => Math.round(GS.num(r.welle)))), wn = GS.strs(B.f('wellen', '')), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan === 'welle', n = rows.length, nMig = rows.filter((r) => GS.num(r.welle) > 0).length;
      const spalten = GS.range(W).map((i) => i + 1).concat(rows.some((r) => !(GS.num(r.welle) > 0)) ? [0] : []), gap = 16, cw = (box.w - gap * (spalten.length - 1)) / spalten.length;
      const kurveH = lab * 3.4, kopf = lab * 2.6, legH = sm * 2.2, yTop = box.y + kurveH, yC = yTop + kopf;
      if (plan) spalten.forEach((w, j) => B.schritt(j + 1, w ? (wn[w - 1] || B.t('Welle {n}', { n: w })) : B.f('bleibtText', '')));
      let cum = 0; const stufen = [];
      spalten.forEach((w, j) => {
        const x = box.x + j * (cw + gap), st = plan ? j + 1 : 0, arr = rows.filter((r) => (w ? Math.round(GS.num(r.welle)) === w : !(GS.num(r.welle) > 0)));
        if (w) { cum += arr.length; stufen.push([x, x + cw, cum]); }
        B.rect({ id: 'w:' + j, x, y: yTop, w: cw, h: kopf - 10, fill: w ? 'primary' : 'panel2', rx: 3, st, grp: 'w' + j });
        B.text({ id: 'w:' + j + ':t', x: x + 12, y: yTop, w: cw - 24, h: kopf - 10, text: (w ? (wn[w - 1] || B.t('Welle {n}', { n: w })) : B.f('bleibtText', B.t('bleibt vorerst'))) + '  ·  ' + arr.length, size: lab, weight: 700, color: w ? GS.auf(T.c.primary, T) : 'text', va: 'middle', maxLines: 2, st, grp: 'w' + j });
        const ziele = []; arr.forEach((r) => { const z = String(r.ziel || B.t('ohne Ziel')); if (!ziele.includes(z)) ziele.push(z); });
        let y = yC; const ch = Math.min(lab * 2.3, (box.y + box.h - legH - yC - ziele.length * sm * 1.8) / Math.max(1, arr.length));
        ziele.forEach((z, zi) => { B.text({ id: 'z:' + j + ':' + zi, x, y, w: cw, text: z, size: sm, weight: 700, color: 'muted', st, grp: 'w' + j }); y += sm * 1.5;
          arr.filter((r) => String(r.ziel || B.t('ohne Ziel')) === z).forEach((r, q) => { const k0 = klein(r.kritikalitaet), k = stufeWort(r.kritikalitaet), form = KRIT[k] || 'kreis', base = { st, ord: q * 0.01, grp: 'w' + j, kat: k0, tip: GS.tip(String(r.anwendung), [B.t('Ziel: {z}', { z }), B.t('Kritikalität {k}', { k: k0 || B.t('offen') })]) };
            B.rect(Object.assign({}, base, { id: 'a:' + r._i, x, y, w: cw, h: ch - 6, fill: w ? 'bg' : 'panel3', stroke: 'line', sw: 1.5, rx: 3 }));
            marke(B, 'a:' + r._i + ':m', form, x + 18, y + (ch - 6) / 2, 7, k === 'hoch' ? T.c.neg : T.c.primary, base, false);
            B.text(Object.assign({}, base, { id: 'a:' + r._i + ':t', x: x + 34, y, w: cw - 44, h: ch - 6, text: String(r.anwendung), size: sm, va: 'middle', maxLines: 1, bind: GS.D.cellBind(r, B, 'anwendung') })); y += ch; }); y += sm * 0.3; });
      });
      /* Fortschritt als Treppe */
      const ky = (v) => box.y + kurveH - 14 - (kurveH - lab * 1.6) * v / n, pts = [[box.x, ky(0)]];
      stufen.forEach(([a, b, c]) => { pts.push([a, pts[pts.length - 1][1]]); pts.push([a, ky(c)]); pts.push([b, ky(c)]); });
      B.line({ id: 'k:b', x1: box.x, y1: ky(0), x2: stufen.length ? stufen[stufen.length - 1][1] : box.x, y2: ky(0), stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster' });
      B.poly({ id: 'k', pts, stroke: 'primary', sw: 3.5, st: 0, ef: 'zeichnen', dim: false });
      stufen.forEach(([a, b, c], q) => B.text({ id: 'k:' + q, x: b - 8, y: ky(c) - sm * 1.4, anchor: 'end', text: B.t('{c} von {n} ({p} %)', { c, n, p: GS.fmt(c / n * 100, 0) }), size: sm, weight: 700, color: 'title', st: plan ? q + 1 : 0, fill: 'bg' }));
      B.text({ id: 'k:t', x: box.x, y: box.y, text: B.t('Kumuliert migriert'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      const ly = box.y + box.h - legH / 2; let lx = box.x;
      [['hoch', 'kritisch hoch'], ['mittel', 'mittel'], ['niedrig', 'niedrig']].forEach(([k, t]) => { marke(B, 'lg:' + k, KRIT[k], lx + 9, ly, 8, k === 'hoch' ? T.c.neg : T.c.primary, { st: 0, dim: false, role: 'legende' }); const tt = B.text({ id: 'lg:' + k + ':t', x: lx + 24, y: ly, vAnchor: 'middle', text: B.t(t), size: sm, st: 0, dim: false, role: 'legende' }); lx += 24 + tt.w + 26; });
      B.text({ id: 'lg:n', x: box.x + box.w, y: ly, anchor: 'end', vAnchor: 'middle', text: B.t('{m} von {n} Anwendungen werden migriert', { m: nMig, n }), size: sm, weight: 700, st: 0, dim: false });
    }
  });

  /* ================================================================ 138 Technologiestandards */
  const STD = [['strategisch', 'strategisch', 'für Neues verpflichtend'], ['zulaessig', 'zulässig', 'im Einsatz, nicht für Neues'], ['auslaufend', 'auslaufend', 'Ablösung mit Termin'], ['untersagt', 'untersagt', 'nicht mehr einsetzen']];
  GS.modul({
    key: 'technologiestandards', gruppe: 'plan', name: 'Technologiestandards nach Lebenszyklus', symbol: 'schichten',
    kurz: 'Technologien je Schicht des Stacks in den Spalten strategisch, zulässig, auslaufend und untersagt; auslaufende mit Termin, Zählung je Spalte.',
    daten: { spalten: [{ k: 'schicht', label: 'Schicht', typ: 'text' }, { k: 'technologie', label: 'Technologie', typ: 'text' }, { k: 'status', label: 'Status (strategisch, zulässig, auslaufend, untersagt)', typ: 'text' }, { k: 'bis', label: 'Termin', typ: 'text' }] },
    felder: [],
    plaene: [['spalte', 'Status für Status'], ['schicht', 'Schicht für Schicht'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Für jede Schicht gibt es einen strategischen Standard, sechs Technologien laufen aus, fünf davon bis 2028', untertitel: 'Technologiestandards der Sicherheitsarchitektur, gültig ab Januar 2027', quelle: 'Architekturboard, Beispielinhalte',
      daten: { spalten: [{ k: 'schicht', label: 'Schicht', typ: 'text' }, { k: 'technologie', label: 'Technologie', typ: 'text' }, { k: 'status', label: 'Status', typ: 'text' }, { k: 'bis', label: 'Termin', typ: 'text' }],
        zeilen: [['Anmeldung', 'Passkeys (FIDO2)', 'strategisch', ''], ['Anmeldung', 'App mit Push', 'zulaessig', ''], ['Anmeldung', 'SMS-Code', 'auslaufend', 'Q4 2027'], ['Anmeldung', 'Passwort allein', 'untersagt', ''],
          ['Verschlüsselung', 'TLS 1.3', 'strategisch', ''], ['Verschlüsselung', 'TLS 1.2', 'zulaessig', ''], ['Verschlüsselung', 'TLS 1.0 und 1.1', 'untersagt', ''], ['Verschlüsselung', 'RSA 2048', 'auslaufend', '2030'],
          ['Fernzugang', 'Zugang nach Identität (ZTNA)', 'strategisch', ''], ['Fernzugang', 'VPN mit Zertifikat', 'auslaufend', 'Q2 2028'], ['Fernzugang', 'VPN mit Passwort', 'untersagt', ''],
          ['Protokollierung', 'SIEM in der Cloud', 'strategisch', ''], ['Protokollierung', 'Syslog-Sammler', 'zulaessig', ''], ['Protokollierung', 'Alt-SIEM', 'auslaufend', 'Q4 2027'],
          ['Endgeräte', 'EDR mit Reaktion', 'strategisch', ''], ['Endgeräte', 'Virenscanner klassisch', 'auslaufend', 'Q1 2027'], ['Endgeräte', 'Lokale Adminrechte', 'untersagt', ''],
          ['Geheimnisse', 'Tresor mit Rotation', 'strategisch', ''], ['Geheimnisse', 'Schlüssel in Konfigurationsdateien', 'untersagt', ''], ['Geheimnisse', 'Tabellen mit Kennwörtern', 'auslaufend', 'sofort']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Technologien.');
      const L = []; rows.forEach((r) => { const k = String(r.schicht || B.t('Weitere')); if (!L.includes(k)) L.push(k); });
      const sid = (r) => { const a = klein(r.status); return a.startsWith('str') ? 0 : a.startsWith('zul') ? 1 : a.startsWith('aus') || a.startsWith('pha') || a.startsWith('sun') || a.startsWith('ret') || a.startsWith('depr') ? 2 : a.startsWith('unt') || a.startsWith('verb') || a.startsWith('proh') || a.startsWith('ban') || a.startsWith('forb') ? 3 : 1; };
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan, labW = Math.min(240, box.w * 0.16), gap = 10, cw = (box.w - labW - gap * 3) / 4, kopf = lab * 2.8, fussH = sm * 1.9;
      const rh = (box.h - kopf - fussH) / L.length, stil = [{ fill: 'primary', stroke: null, col: GS.auf(T.c.primary, T) }, { fill: 'panel2', stroke: null, col: 'text' }, { fill: 'bg', stroke: 'lineStrong', dash: 'dash', col: 'text' }, { fill: 'bg', stroke: 'grenze', col: 'negText' }];
      if (plan === 'spalte') STD.forEach((s, j) => B.schritt(j + 1, B.t(s[1]))); if (plan === 'schicht') L.forEach((l, i) => B.schritt(i + 1, l));
      const zahl = [0, 0, 0, 0];
      STD.forEach((s, j) => { const x = box.x + labW + j * (cw + gap), st = plan === 'spalte' ? j + 1 : 0;
        B.rect({ id: 'h:' + j, x, y: box.y, w: cw, h: 6, fill: j === 0 ? 'primary' : j === 3 ? 'neg' : j === 2 ? 'lineStrong' : 'line', st, dim: false });
        B.text({ id: 'h:' + j + ':t', x, y: box.y + 12, w: cw, text: B.t(s[1]), size: lab, weight: 700, color: j === 3 ? 'negText' : 'title', st, dim: false });
        B.text({ id: 'h:' + j + ':s', x, y: box.y + 12 + lab * 1.25, w: cw, text: B.t(s[2]), size: sm, color: 'muted', maxLines: 1, st, dim: false }); });
      L.forEach((l, i) => {
        const y = box.y + kopf + i * rh, stL = plan === 'schicht' ? i + 1 : 0;
        if (i % 2 === 0) B.rect({ id: 'r:' + i, x: box.x, y, w: box.w, h: rh, fill: 'panel3', st: 0, dim: false, role: 'raster' });
        B.text({ id: 'l:' + i, x: box.x + 10, y, w: labW - 20, h: rh, text: l, size: lab, weight: 700, va: 'middle', maxLines: 2, st: stL, dim: false });
        STD.forEach((s, j) => {
          const x = box.x + labW + j * (cw + gap), arr = rows.filter((r) => String(r.schicht || B.t('Weitere')) === l && sid(r) === j), n = arr.length; zahl[j] += n; if (!n) return;
          const ch = Math.min(sm * 2.1, (rh - 12 - (n - 1) * 6) / n), y0 = y + (rh - (n * ch + (n - 1) * 6)) / 2;
          arr.forEach((r, q) => { const st = plan === 'spalte' ? j + 1 : stL, base = { st, ord: q * 0.01, grp: 's' + j, kat: B.t(s[1]), tip: GS.tip(String(r.technologie), [l, r.bis ? B.t('{s}, bis {b}', { s: B.t(s[1]), b: r.bis }) : B.t(s[1])]) }, yy = y0 + q * (ch + 6);
            B.rect(Object.assign({}, base, { id: 't:' + r._i, x, y: yy, w: cw, h: ch, fill: stil[j].fill, stroke: stil[j].stroke, sw: stil[j].stroke ? 2 : 0, dash: stil[j].dash, rx: 3 }));
            const bisW = r.bis ? GS.textW(String(r.bis), sm, 700, T) + 16 : 0;
            B.text(Object.assign({}, base, { id: 't:' + r._i + ':t', x: x + 10, y: yy, w: cw - 20 - bisW, h: ch, text: String(r.technologie), size: sm, weight: j === 0 ? 700 : 400, color: stil[j].col, va: 'middle', maxLines: 1, bind: GS.D.cellBind(r, B, 'technologie') }));
            if (r.bis) B.text(Object.assign({}, base, { id: 't:' + r._i + ':b', x: x + cw - 10, y: yy + ch / 2, anchor: 'end', vAnchor: 'middle', text: String(r.bis), size: sm, weight: 700, color: 'negText', dl: 0.1, bind: GS.D.cellBind(r, B, 'bis') })); });
        });
      });
      STD.forEach((s, j) => B.text({ id: 'f:' + j, x: box.x + labW + j * (cw + gap), y: box.y + box.h - sm * 1.4, w: cw, text: B.tn(zahl[j], '1 Technologie', '{n} Technologien'), size: sm, weight: 700, color: j === 3 ? 'negText' : 'text', st: plan === 'spalte' ? j + 1 : 0, dim: false }));
    }
  });

  /* ================================================================ 139 Zielbetriebsmodell */
  GS.modul({
    key: 'betriebsmodell', gruppe: 'struktur', name: 'Zielbetriebsmodell heute und morgen', symbol: 'organisation',
    kurz: 'Dimensionen des Betriebsmodells mit Zustand heute, Zielbild und Stärke der Veränderung als Harvey Ball; die stärksten Veränderungen sind hervorgehoben.',
    felder: [{ k: 'dimensionen', typ: 'liste', label: 'Dimensionen', sub: [{ k: 'name', typ: 'text', label: 'Dimension' }, { k: 'heute', typ: 'area', label: 'Heute' }, { k: 'ziel', typ: 'area', label: 'Zielbild' }, { k: 'veraenderung', typ: 'zahl', label: 'Veränderung 0 bis 4' }] }, { k: 'heuteTitel', typ: 'text', label: 'Titel Spalte heute', std: 'Heute' }, { k: 'zielTitel', typ: 'text', label: 'Titel Spalte Ziel', std: 'Zielbild' }],
    plaene: [['zeile', 'Dimension für Dimension'], ['std', 'Heute, Ziel, Veränderung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Zielbetriebsmodell verändert vor allem Prozesse und Steuerung, die Organisation bleibt weitgehend stabil', untertitel: 'Betriebsmodell der Informationssicherheit heute und 2028 in sechs Dimensionen', quelle: 'Zielbild-Workshop, Beispielinhalte', felder: { heuteTitel: 'Heute', zielTitel: 'Zielbild 2028',
        dimensionen: [
          { name: 'Organisation', heute: 'Zentrales Team, Ansprechpersonen in drei Bereichen', ziel: 'Zentrales Team plus Sicherheitsverantwortliche in allen Bereichen', veraenderung: 1 },
          { name: 'Prozesse', heute: 'Manuelle Freigaben, Excel-Nachweise', ziel: 'Freigaben im Werkzeug, Nachweise automatisch', veraenderung: 4 },
          { name: 'Menschen und Fähigkeiten', heute: 'Generalisten, Wissen bei wenigen', ziel: 'Rollenprofile, Vertretung für jede Schlüsselrolle', veraenderung: 2 },
          { name: 'Technologie', heute: 'Zwölf Einzelwerkzeuge', ziel: 'Drei Plattformen mit gemeinsamer Datenbasis', veraenderung: 3 },
          { name: 'Lieferanten', heute: 'Viele kleine Verträge', ziel: 'Zwei strategische Partner mit klaren Leistungszielen', veraenderung: 2 },
          { name: 'Steuerung', heute: 'Jahresbericht an den Vorstand', ziel: 'Quartalslage mit Kennzahlen gegen Risikoappetit', veraenderung: 4 }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('dimensionen'); if (!L.length) return B.warnung('Keine Dimensionen.');
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan, nW = Math.min(260, box.w * 0.17), vW = 200, pfW = 60, tW = (box.w - nW - vW - pfW - 30) / 2;
      const xH = box.x + nW, xP = xH + tW, xZ = xP + pfW, xV = xZ + tW + 30, kopf = lab * 1.9, rh = (box.h - kopf) / L.length, maxV = GS.max(L.map((d) => GS.num(d.veraenderung)));
      const sH = plan === 'std' ? 0 : 0, sZ = plan === 'std' ? 1 : 0, sV = plan === 'std' ? 2 : 0; if (plan === 'std') { B.schritt(0, B.f('heuteTitel', B.t('Heute'))); B.schritt(1, B.f('zielTitel', B.t('Zielbild'))); B.schritt(2, B.t('Stärke der Veränderung')); } if (plan === 'zeile') L.forEach((d, i) => B.schritt(i + 1, String(d.name || '')));
      B.text({ id: 'h:h', x: xH + 14, y: box.y, w: tW - 28, text: B.f('heuteTitel', B.t('Heute')), size: lab, weight: 700, color: 'muted', st: sH, dim: false, bind: 'felder.heuteTitel' });
      B.text({ id: 'h:z', x: xZ + 14, y: box.y, w: tW - 28, text: B.f('zielTitel', B.t('Zielbild')), size: lab, weight: 700, color: 'title', st: sZ, dim: false, bind: 'felder.zielTitel' });
      B.text({ id: 'h:v', x: xV, y: box.y, w: vW, text: B.t('Veränderung'), size: lab, weight: 700, color: 'muted', st: sV, dim: false });
      const stark = [];
      L.forEach((d, i) => {
        const y = box.y + kopf + i * rh, v = GS.clamp(Math.round(GS.num(d.veraenderung)), 0, 4), st = (k) => (plan === 'zeile' ? i + 1 : k), top = v === maxV && v >= 3, base = { grp: 'd' + i, kat: String(d.name || '') };
        if (top) stark.push('z:' + i, 'v:' + i + ':r');
        B.line({ id: 'r:' + i, x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: 'line', sw: 1, st: 0, dim: false, role: 'tabelle' });
        B.text(Object.assign({}, base, { id: 'n:' + i, x: box.x, y: y + 6, w: nW - 16, h: rh - 12, text: String(d.name || ''), size: lab, weight: 700, color: 'title', va: 'middle', maxLines: 2, st: st(0), bind: 'felder.dimensionen.' + i + '.name' }));
        B.rect(Object.assign({}, base, { id: 'h:' + i, x: xH, y: y + 6, w: tW, h: rh - 12, fill: 'panel3', rx: 3, st: st(sH) }));
        B.text(Object.assign({}, base, { id: 'h:' + i + ':t', x: xH + 14, y: y + 6, w: tW - 28, h: rh - 12, text: String(d.heute || ''), size: sm, color: 'text', va: 'middle', st: st(sH), dl: 0.1, bind: 'felder.dimensionen.' + i + '.heute' }));
        B.poly(Object.assign({}, base, { id: 'p:' + i, pts: S.chevron(xP + 10, y + rh / 2 - 16, pfW - 20, 32, 14, true), closed: true, fill: v ? GS.mix(T.c.primary, T.c.bg, 0.75 - 0.15 * v) : 'line', st: st(sZ) }));
        B.rect(Object.assign({}, base, { id: 'z:' + i, x: xZ, y: y + 6, w: tW, h: rh - 12, fill: 'panel2', stroke: top ? 'primary' : null, sw: 3, rx: 3, st: st(sZ) }));
        B.text(Object.assign({}, base, { id: 'z:' + i + ':t', x: xZ + 14, y: y + 6, w: tW - 28, h: rh - 12, text: String(d.ziel || ''), size: sm, weight: 700, color: 'title', va: 'middle', st: st(sZ), dl: 0.1, bind: 'felder.dimensionen.' + i + '.ziel' }));
        S.harvey(B, 'v:' + i, xV + 20, y + rh / 2, 16, v, 4, Object.assign({}, base, { st: st(sV), tip: GS.tip(String(d.name || ''), [B.t('Veränderung {v} von 4: {w}', { v, w: B.t(['keine', 'gering', 'mittel', 'groß', 'grundlegend'][v]) })]), bind: 'felder.dimensionen.' + i + '.veraenderung' }));
        B.text(Object.assign({}, base, { id: 'v:' + i + ':w', x: xV + 48, y: y + rh / 2, vAnchor: 'middle', w: vW - 48, text: B.t(['keine', 'gering', 'mittel', 'groß', 'grundlegend'][v]), size: sm, weight: v >= 3 ? 700 : 400, st: st(sV), dl: 0.1 }));
        if (top) B.rect({ id: 'v:' + i + ':r', x: xV - 4, y: y + rh / 2 - 26, w: vW, h: 52, fill: null, stroke: 'primary', sw: 2.5, rx: 4, st: plan === 'zeile' ? i + 1 : sV, dim: false });
      });
      if (plan === 'std') B.hebe(sV, stark);
    }
  });
})();
