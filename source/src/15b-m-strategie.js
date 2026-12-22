/* vizfoo · Module: Management und Strategie, Teil 2 (Rahmenwerke, Bewertung, Planung) */
'use strict';

(() => {
  const S = GS.S;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };

  /* ================================================================ 72 Wertkurve (Strategy Canvas) */
  GS.modul({
    key: 'wertkurve', gruppe: 'vergleich', name: 'Wertkurve im Wettbewerbsvergleich', symbol: 'strategie',
    kurz: 'Leistungsprofil des eigenen Angebots gegen Wettbewerber über die Faktoren, auf die Kunden achten.',
    daten: { spalten: [{ k: 'faktor', label: 'Faktor', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [{ k: 'hebe', typ: 'text', label: 'Eigenes Angebot (Spaltenname)', std: '' }, { k: 'min', typ: 'zahl', label: 'Skala von', std: 0 }, { k: 'max', typ: 'zahl', label: 'Skala bis', std: 10 }, { k: 'skala', typ: 'strs', label: 'Skalenbeschriftung (niedrig;hoch)', std: 'niedrig;hoch' }],
    plaene: [['reihe', 'Angebot für Angebot'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das neue Sicherheitsangebot gewinnt über Einfachheit statt über Funktionsumfang', untertitel: 'Leistungsprofil im Vergleich zu zwei Wettbewerbern, 0 = niedrig bis 10 = hoch', quelle: 'Kundenbefragung und Marktanalyse, Beispieldaten', kennzeichnung: 'einordnung',
      felder: { hebe: 'Neues Angebot' },
      daten: { spalten: [{ k: 'faktor', label: 'Faktor', typ: 'text' }, { k: 'neu', label: 'Neues Angebot', typ: 'zahl' }, { k: 'a', label: 'Wettbewerber A', typ: 'zahl' }, { k: 'b', label: 'Wettbewerber B', typ: 'zahl' }],
        zeilen: [['Preis', 4, 7, 5], ['Funktionsumfang', 4, 9, 7], ['Einrichtung in Tagen', 9, 3, 5], ['Bedienbarkeit', 9, 4, 6], ['Berichte für die Aufsicht', 8, 6, 3], ['Persönliche Betreuung', 6, 5, 8], ['Integration Bestandssysteme', 7, 8, 4]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), R = GS.D.reihen(B); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), lo = B.fn('min', 0), hi = B.fn('max', 10) > lo ? B.fn('max', 10) : lo + 10, sk = GS.strs(B.f('skala', B.t('niedrig;hoch')));
      const hebe = B.f('hebe', ''), hk = hebe ? (R.find((r) => r.label === hebe) || {}).k : null; if (hebe && !hk) B.warnung('Angebot „{a}“ kommt in den Spalten nicht vor.', { a: hebe });
      const endW = Math.min(box.w * 0.18, GS.max(R.map((s) => GS.textW(s.label, lab, 700, T))) + 40), skW = GS.max(sk.map((t) => GS.textW(t, sm, 400, T))) + 24;
      const fx = rows.map((r) => String(r.faktor)), n = fx.length, x0 = box.x + skW + 20, x1 = box.x + box.w - endW;
      const katH = GS.katHoehe(B, fx, (x1 - x0) / n, 3), top = box.y + 16, bot = box.y + box.h - katH - 10;
      const ys = GS.lin(lo, hi, bot, top), xp = (i) => (n === 1 ? (x0 + x1) / 2 : x0 + (i + 0.5) * (x1 - x0) / n);
      B.line({ id: 'basis', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      B.line({ id: 'oben', x1: x0, y1: top, x2: x1, y2: top, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'achse' });
      if (sk[1]) B.text({ id: 'sk:h', x: box.x, y: top, vAnchor: 'middle', w: skW, text: sk[1], size: sm, color: 'muted', align: 'right', st: 0, dim: false, role: 'achse' });
      if (sk[0]) B.text({ id: 'sk:n', x: box.x, y: bot, vAnchor: 'middle', w: skW, text: sk[0], size: sm, color: 'muted', align: 'right', st: 0, dim: false, role: 'achse' });
      fx.forEach((f, i) => B.line({ id: 'fx:' + i + ':l', x1: xp(i), y1: top, x2: xp(i), y2: bot, stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster' }));
      GS.katAchse(B, fx, { bw: (x1 - x0) / n * 0.72, step: (x1 - x0) / n, mitte: xp, pos: (i) => xp(i) - (x1 - x0) / n * 0.36 }, bot, { maxLines: 3, bind: (i) => GS.D.cellBind(rows[i], B, 'faktor') });
      B.luecke(GS.sum(rows.map((r) => R.filter((s) => GS.zahlLesen(r[s.k]) == null).length)));
      GS.D.meldeSkala(B, rows, [...R.map((s) => s.k)], lo, hi);
      const ord = R.slice().sort((a, b) => (a.k === hk ? 1 : 0) - (b.k === hk ? 1 : 0)), ends = [];
      const dashes = [null, 'dash', 'dot', 'fein'];
      ord.forEach((s, oi) => {
        const eigen = hk ? s.k === hk : oi === 0, j = R.indexOf(s), st = B.plan === 'reihe' ? R.indexOf(s) + 1 : 0; if (B.plan === 'reihe') B.schritt(st, s.label);
        const col = hk ? (eigen ? T.c.primary : GS.mix(T.c.lineStrong, T.c.bg, 0.15 * (j % 3))) : s.color;
        /* fehlende Werte auslassen: keine Marke, die Linie verbindet die vorhandenen */
        const da = GS.range(n).filter((i) => GS.zahlLesen(rows[i][s.k]) != null); if (!da.length) return;
        const pts = da.map((i) => [xp(i), ys(GS.clamp(GS.num(rows[i][s.k]), lo, hi))]);
        const base = { st, grp: s.k, tip: GS.tip(s.label, da.map((i) => fx[i] + ': ' + GS.fmt(GS.num(rows[i][s.k])))) };
        B.poly(Object.assign({}, base, { id: 'l:' + s.k, pts, stroke: col, sw: eigen ? 5 : 3, dash: eigen || !hk ? null : dashes[(oi % 3) + 1], ord: 0, ef: 'zeichnen', cap: 'round' }));
        pts.forEach((p, q) => { const i = da[q]; B.circle(Object.assign({}, base, { id: 'l:' + s.k + ':' + i, cx: p[0], cy: p[1], r: eigen ? 10 : 7, fill: eigen ? col : 'bg', stroke: col, sw: 3, ord: 1 + i * 0.01, dl: 0.5 + i * 0.04, ef: 'wachsen', wvon: 0, bind: GS.D.cellBind(rows[i], B, s.k) })); });
        ends.push({ s, col, eigen, y: pts[pts.length - 1][1], h: lab * 1.3, st });
      });
      GS.entzerren(ends, top, bot);
      ends.forEach((e) => B.text({ id: 'end:' + e.s.k, x: x1 + 18, y: e.y, vAnchor: 'middle', w: endW - 18, text: e.s.label, size: lab, weight: e.eigen ? 700 : 400, color: e.eigen ? 'primary' : GS.textFarbe(e.col, T), maxLines: 1, st: e.st, grp: e.s.k, dl: 0.8 }));
    }
  });

  /* ================================================================ 73 Wertkette */
  GS.modul({
    key: 'wertkette', gruppe: 'struktur', name: 'Wertkette mit Primär- und Unterstützungsaktivitäten', symbol: 'prozess',
    kurz: 'Aktivitäten eines Geschäfts nach Porter: Primäraktivitäten als Kette, Unterstützung darüber, Marge als Spitze; Schwerpunkte hervorgehoben.',
    felder: [{ k: 'unterstuetzend', typ: 'liste', label: 'Unterstützungsaktivitäten', sub: [{ k: 'titel', typ: 'text', label: 'Aktivität' }, { k: 'text', typ: 'text', label: 'Beschreibung' }, { k: 'fokus', typ: 'bool', label: 'Schwerpunkt' }] },
      { k: 'primaer', typ: 'liste', label: 'Primäraktivitäten', sub: [{ k: 'titel', typ: 'text', label: 'Aktivität' }, { k: 'text', typ: 'text', label: 'Beschreibung' }, { k: 'fokus', typ: 'bool', label: 'Schwerpunkt' }] },
      { k: 'marge', typ: 'text', label: 'Beschriftung der Spitze', std: 'Marge' }],
    plaene: [['primaer', 'Primäraktivitäten, Unterstützung, Schwerpunkte'], ['einzeln', 'Aktivität für Aktivität'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'KI wirkt am stärksten im Vertrieb und in der Kundenbetreuung der Fondsgesellschaft', untertitel: 'Wertkette einer Kapitalverwaltungsgesellschaft mit Schwerpunkten für KI-Anwendungsfälle', quelle: 'KI-Potenzialanalyse, Beispiel', kennzeichnung: 'einordnung',
      felder: { unterstuetzend: [{ titel: 'Unternehmensführung und Aufsicht', text: 'Strategie, Risiko, Compliance' }, { titel: 'Personal und Kompetenzen', text: 'Rekrutierung, Weiterbildung' }, { titel: 'IT und Informationssicherheit', text: 'Plattformen, Daten, Schutz', fokus: true }, { titel: 'Einkauf und Dienstleister', text: 'Auslagerungen, Verträge' }],
        primaer: [{ titel: 'Produkt­entwicklung', text: 'Fondskonzepte, Strategien' }, { titel: 'Portfolio­management', text: 'Research, Anlageentscheidungen' }, { titel: 'Vertrieb', text: 'Partnerbanken, Kampagnen', fokus: true }, { titel: 'Fonds­verwaltung', text: 'Preise, Abrechnung, Berichte' }, { titel: 'Kunden­betreuung', text: 'Anfragen, Beschwerden', fokus: true }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, ua = B.liste('unterstuetzend'), pa = B.liste('primaer'); if (!pa.length) return B.warnung('Keine Primäraktivitäten.');
      const lab = B.fs('label'), sm = B.fs('klein'), tip = Math.min(220, box.w * 0.12), x0 = box.x, x1 = box.x + box.w - tip, ym = box.y + box.h / 2;
      const uH = ua.length ? box.h * 0.46 : 0, pY = box.y + uH + (ua.length ? 14 : 0), gap = 8, pad = 16;
      const plan = B.plan, nP = pa.length, nU = ua.length;
      const stP = (i) => (plan === 'einzeln' ? i + 1 : plan === 'primaer' ? 1 : 0), stU = (j) => (plan === 'einzeln' ? nP + j + 1 : plan === 'primaer' ? 2 : 0), stM = plan === 'einzeln' ? nP + nU + 1 : plan === 'primaer' ? 3 : 0;
      if (plan === 'primaer') { B.schritt(1, B.t('Primäraktivitäten')); if (nU) B.schritt(2, B.t('Unterstützung')); B.schritt(3, B.t('Schwerpunkte')); }
      if (plan === 'einzeln') { pa.forEach((p, i) => B.schritt(i + 1, p.titel)); ua.forEach((u, j) => B.schritt(nP + j + 1, u.titel)); B.schritt(stM, B.t('Schwerpunkte')); }
      B.poly({ id: 'huelle', pts: [[x0, box.y], [x1, box.y], [box.x + box.w, ym], [x1, box.y + box.h], [x0, box.y + box.h]], closed: true, fill: 'panel3', st: 0, dim: false, ef: 'aufdecken', ori: 'links' });
      B.text({ id: 'marge', x: x1 + 10, y: ym - lab, w: tip - 50, text: B.f('marge', B.t('Marge')), size: lab, weight: 700, color: 'title', st: stM, dim: false, bind: 'felder.marge' });
      const fokusIds = [];
      const zeichne = (a, id, x, y, w, h, st, kompakt) => {
        const f = S.ja(a.fokus), fill = f ? 'primary' : 'bg', tc = GS.auf(GS.farbe(T, fill), T), base = { st, ord: 0, grp: id, tip: GS.tip(a.titel, [a.text, f ? B.t('Schwerpunkt') : null]) };
        B.rect(Object.assign({}, base, { id, x, y, w, h, fill: 'bg', stroke: 'line', sw: 1.5, rx: 3 }));
        if (f) { B.rect(Object.assign({}, base, { id: id + ':fk', x, y, w, h, fill: 'primary', rx: 3, st: stM, ef: 'einblenden', dim: false })); fokusIds.push(id); }
        const t = B.text(Object.assign({}, base, { id: id + ':t', x: x + pad, y: y + (kompakt ? 0 : pad), w: w - 2 * pad, h: kompakt ? h : undefined, text: a.titel || '', size: kompakt ? lab : B.fs('text'), min: lab, weight: 700, color: 'title', va: kompakt ? 'middle' : 'top', maxLines: kompakt ? 1 : 3, dl: 0.1, bind: id.replace(/^(u|p):(\d+)$/, (m, k, n) => 'felder.' + (k === 'u' ? 'unterstuetzend' : 'primaer') + '.' + n + '.titel') }));
        if (f) B.text(Object.assign({}, base, { id: id + ':tf', x: x + pad, y: t.y, w: w - 2 * pad, h: kompakt ? h : t.h, text: a.titel || '', size: t.size, weight: 700, color: tc, va: kompakt ? 'middle' : 'top', maxLines: kompakt ? 1 : 3, st: stM, dim: false }));
        if (a.text && !kompakt) { B.text(Object.assign({}, base, { id: id + ':x', x: x + pad, y: t.y + t.h + 8, w: w - 2 * pad, h: y + h - pad - (t.y + t.h + 8), text: a.text, size: lab, min: sm, color: 'text', dl: 0.2 })); if (f) B.text(Object.assign({}, base, { id: id + ':xf', x: x + pad, y: t.y + t.h + 8, w: w - 2 * pad, h: y + h - pad - (t.y + t.h + 8), text: a.text, size: lab, min: sm, color: tc, st: stM, dim: false })); }
      };
      if (nU) {
        const rh = (uH - 14 - gap * (nU - 1)) / nU;
        ua.forEach((u, j) => {
          const y = box.y + 14 + j * (rh + gap), kompakt = rh < lab * 3, w = x1 - x0 - 28, tw = Math.min(w * 0.42, 520);
          zeichne(Object.assign({}, u, { text: '' }), 'u:' + j, x0 + 14, y, w, rh, stU(j), true);
          if (u.text) { B.text({ id: 'u:' + j + ':x', x: x0 + 14 + tw + 20, y, w: w - tw - 40, h: rh, text: u.text, size: sm, color: 'muted', va: 'middle', maxLines: 1, st: stU(j), dl: 0.2, grp: 'u:' + j }); if (S.ja(u.fokus)) B.text({ id: 'u:' + j + ':xf', x: x0 + 14 + tw + 20, y, w: w - tw - 40, h: rh, text: u.text, size: sm, color: T.c.onPrimary, va: 'middle', maxLines: 1, st: stM, dim: false }); }
        });
      }
      const ph = box.y + box.h - pY - 14, cw = (x1 - x0 - 28 - gap * (nP - 1)) / nP;
      pa.forEach((p, i) => zeichne(p, 'p:' + i, x0 + 14 + i * (cw + gap), pY, cw, ph, stP(i), false));
      if (plan !== 'alles' && fokusIds.length) B.hebe(stM, fokusIds.concat(['marge']));
    }
  });

  /* ================================================================ 74 Fünf Wettbewerbskräfte */
  GS.modul({
    key: 'fuenfkraefte', gruppe: 'strategie', name: 'Fünf Wettbewerbskräfte', symbol: 'abwaegung',
    kurz: 'Wettbewerbsintensität einer Branche aus fünf Kräften, je mit Begründung und Stärke auf einer Fünferskala.',
    felder: [{ k: 'kraefte', typ: 'liste', label: 'Kräfte (Mitte, oben, links, rechts, unten)', sub: [{ k: 'titel', typ: 'text', label: 'Kraft' }, { k: 'text', typ: 'area', label: 'Begründung' }, { k: 'staerke', typ: 'zahl', label: 'Stärke (1 bis 5)' }] }],
    plaene: [['einzeln', 'Mitte, dann Kraft für Kraft'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Druck kommt weniger von Wettbewerbern als von digitalen Ersatzangeboten', untertitel: 'Wettbewerbskräfte im Markt für Publikumsfonds, Einschätzung 2026', quelle: 'Strategieklausur, Beispiel', kennzeichnung: 'einordnung',
      felder: { kraefte: [
        { titel: 'Rivalität im Markt', text: 'Wenige große Anbieter, Preisdruck bei Standardprodukten', staerke: 3 },
        { titel: 'Neue Anbieter', text: 'Neobroker gewinnen junge Anleger mit niedrigen Gebühren', staerke: 4 },
        { titel: 'Macht der Lieferanten', text: 'Index- und Datenanbieter erhöhen Lizenzpreise', staerke: 3 },
        { titel: 'Macht der Kunden', text: 'Vergleichsportale machen Kosten sofort sichtbar', staerke: 4 },
        { titel: 'Ersatzangebote', text: 'Indexfonds und Sparpläne in Apps ersetzen aktive Fonds', staerke: 5 }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, kr = B.liste('kraefte'); if (!kr.length) return B.warnung('Keine Kräfte.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text');
      const bw = Math.min(520, box.w * 0.3), bh = Math.min(230, box.h * 0.31), cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      const lage = [[cx - bw / 2, cy - bh / 2], [cx - bw / 2, box.y], [box.x, cy - bh / 2], [box.x + box.w - bw, cy - bh / 2], [cx - bw / 2, box.y + box.h - bh]];
      const ziel = { x: lage[0][0], y: lage[0][1], w: bw, h: bh };
      kr.slice(0, 5).forEach((k, i) => {
        const [x, y] = lage[i], st = B.plan === 'einzeln' ? i : 0, mitte = i === 0; if (B.plan === 'einzeln') B.schritt(i, k.titel);
        const base = { st, ord: 0, grp: 'k' + i, tip: GS.tip(k.titel, [k.text, B.t('Stärke: {s}', { s: B.t(S.STAERKE[GS.clamp(Math.round(GS.num(k.staerke)), 1, 5) - 1] || '') })]) };
        B.rect(Object.assign({}, base, { id: 'k:' + i, x, y, w: bw, h: bh, fill: mitte ? 'panel2' : 'panel3', stroke: mitte ? 'primary' : null, sw: mitte ? 3 : 0, rx: 4 }));
        const t = B.text(Object.assign({}, base, { id: 'k:' + i + ':t', x: x + 22, y: y + 18, w: bw - 44, text: k.titel || '', size: txt, weight: 700, color: 'title', maxLines: 1, dl: 0.1, bind: 'felder.kraefte.' + i + '.titel' }));
        const sy = y + bh - 22 - 20;
        if (k.text) B.text(Object.assign({}, base, { id: 'k:' + i + ':x', x: x + 22, y: t.y + t.h + 8, w: bw - 44, h: sy - 10 - (t.y + t.h + 8), text: k.text, size: lab, dl: 0.15, bind: 'felder.kraefte.' + i + '.text' }));
        S.skala5(B, 'k:' + i + ':s', x + 22, sy, k.staerke, Object.assign({}, base, { dl: 0.3 }), { s: 20 });
        if (!mitte) {
          const b = { x, y, w: bw, h: bh }, pts = GS.route(b, ziel);
          B.poly(Object.assign({}, base, { id: 'k:' + i + ':p', pts, stroke: 'lineStrong', sw: 3, arrow: 'end', role: 'connector', ef: 'zeichnen', dl: 0.2, ord: 1 }));
        }
      });
    }
  });

  /* ================================================================ 75 Geschäftsmodell auf einer Seite */
  const BMC = [['partner', 'Schlüsselpartner', 'partner'], ['aktivitaeten', 'Schlüsselaktivitäten', 'prozess'], ['ressourcen', 'Schlüsselressourcen', 'daten'], ['nutzen', 'Nutzenversprechen', 'ziel'], ['beziehungen', 'Kundenbeziehungen', 'gruppe'], ['kanaele', 'Kanäle', 'netz'], ['segmente', 'Kundensegmente', 'mensch'], ['kosten', 'Kostenstruktur', 'geld'], ['erloese', 'Einnahmequellen', 'geld']];
  GS.modul({
    key: 'geschaeftsmodell', gruppe: 'struktur', name: 'Geschäftsmodell auf einer Seite', symbol: 'strategie',
    kurz: 'Neun Bausteine eines Geschäftsmodells im bekannten Raster; der Aufbau folgt der Logik vom Kunden zur Kostenseite.',
    felder: BMC.map((b) => ({ k: b[0], typ: 'strs', label: b[1] + ' (; getrennt)', std: '' })).concat([{ k: 'fokus', typ: 'auswahl', label: 'Hervorgehobener Baustein', opt: [['', 'keiner']].concat(BMC.map((b) => [b[0], b[1]])) }]),
    plaene: [['logik', 'Vom Kunden zur Kostenseite'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der KI-Assistent für Berater finanziert sich über Lizenzen der Partnerbanken', untertitel: 'Geschäftsmodell des geplanten Beratungsassistenten, Entwurf', quelle: 'Innovationsprogramm, Beispiel', kennzeichnung: 'vorschlag',
      felder: { fokus: 'nutzen', partner: 'Partnerbanken;Cloud-Anbieter in der EU;Datenanbieter', aktivitaeten: 'Modelle anpassen;Antworten prüfen;Betrieb und Schutz', ressourcen: 'Fondsdaten;Fachwissen der Analysten;Plattform', nutzen: 'Beratung in halber Zeit vorbereitet;Aussagen geprüft und belegbar;Aufsichtskonform dokumentiert',
        beziehungen: 'Betreuung je Partnerbank;Lernplattform', kanaele: 'Beratungsoberfläche der Bank;Schnittstelle', segmente: 'Anlageberater in Partnerbanken;Vermögensverwalter', kosten: 'Rechenleistung;Fachprüfung;Lizenzen der Datenanbieter', erloese: 'Lizenz je Berater;Gebühr je Auswertung' }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), fok = B.f('fokus', '');
      const gap = 8, cw = (box.w - 4 * gap) / 5, obH = box.h * 0.66, unH = box.h - obH - gap, halb = (obH - gap) / 2;
      const zellen = {
        partner: [box.x, box.y, cw, obH], aktivitaeten: [box.x + (cw + gap), box.y, cw, halb], ressourcen: [box.x + (cw + gap), box.y + halb + gap, cw, halb],
        nutzen: [box.x + 2 * (cw + gap), box.y, cw, obH], beziehungen: [box.x + 3 * (cw + gap), box.y, cw, halb], kanaele: [box.x + 3 * (cw + gap), box.y + halb + gap, cw, halb],
        segmente: [box.x + 4 * (cw + gap), box.y, cw, obH], kosten: [box.x, box.y + obH + gap, (box.w - gap) / 2, unH], erloese: [box.x + (box.w + gap) / 2, box.y + obH + gap, (box.w - gap) / 2, unH]
      };
      const folge = ['segmente', 'nutzen', 'kanaele', 'beziehungen', 'erloese', 'ressourcen', 'aktivitaeten', 'partner', 'kosten'];
      BMC.forEach((b, bi) => {
        const [x, y, w, h] = zellen[b[0]], schritt = B.plan === 'logik' ? folge.indexOf(b[0]) : 0; if (B.plan === 'logik') B.schritt(schritt, B.t(b[1]));
        const f = fok === b[0], base = { st: schritt, ord: 0, grp: b[0], tip: GS.tip(B.t(b[1]), GS.strs(B.f(b[0], ''))) };
        B.rect(Object.assign({}, base, { id: 'z:' + b[0], x, y, w, h, fill: f ? 'panel2' : 'panel3', stroke: f ? 'primary' : null, sw: f ? 3 : 0, rx: 4 }));
        B.icon(Object.assign({}, base, { id: 'z:' + b[0] + ':i', x: x + w - 54, y: y + 14, s: 38, ref: b[2], dl: 0.1 }));
        const t = B.text(Object.assign({}, base, { id: 'z:' + b[0] + ':t', x: x + 18, y: y + 16, w: w - 80, text: B.t(b[1]), size: lab, weight: 700, color: 'title', maxLines: 2, dl: 0.1 }));
        const inh = GS.strs(B.f(b[0], ''));
        if (inh.length) B.text(Object.assign({}, base, { id: 'z:' + b[0] + ':x', x: x + 18, y: Math.max(t.y + t.h, y + 52) + 12, w: w - 36, h: y + h - 14 - (Math.max(t.y + t.h, y + 52) + 12), text: S.punkte(inh), size: lab, min: sm, dl: 0.2, bind: 'felder.' + b[0] }));
      });
    }
  });

  /* ================================================================ 76 Strategiehaus */
  GS.modul({
    key: 'strategiehaus', gruppe: 'strategie', name: 'Strategiehaus mit Vision, Säulen und Fundament', symbol: 'organisation_haus',
    kurz: 'Vision im Dach, Ambition darunter, strategische Säulen mit Zielgröße, Befähiger und Werte als Fundament.',
    felder: [{ k: 'vision', typ: 'area', label: 'Vision (Dach)', std: '' }, { k: 'ambition', typ: 'text', label: 'Ambition oder Zielbild', std: '' },
      { k: 'saeulen', typ: 'liste', label: 'Säulen', sub: [{ k: 'titel', typ: 'text', label: 'Säule' }, { k: 'inhalte', typ: 'strs', label: 'Inhalte (; getrennt)' }, { k: 'ziel', typ: 'text', label: 'Zielgröße' }] },
      { k: 'befaehiger', typ: 'strs', label: 'Befähiger (; getrennt)', std: '' }, { k: 'werte', typ: 'strs', label: 'Werte (; getrennt)', std: '' }, { k: 'befaehigerTitel', typ: 'text', label: 'Beschriftung Befähiger', std: 'Befähiger' }, { k: 'werteTitel', typ: 'text', label: 'Beschriftung Werte', std: 'Werte' }],
    plaene: [['oben', 'Vom Dach zum Fundament'], ['unten', 'Vom Fundament zum Dach'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Vier Säulen tragen die Sicherheitsstrategie 2030 auf einem gemeinsamen Fundament', untertitel: 'Strategiehaus Informationssicherheit 2027 bis 2030', quelle: 'Sicherheitsstrategie 2030, Entwurf', kennzeichnung: 'vorschlag',
      felder: { vision: 'Wir schützen das Vertrauen unserer Anleger, auch wenn Angreifer KI nutzen.', ambition: 'Bis 2030 jeder Angriff in Minuten erkannt und jeder Kernprozess in Stunden wieder verfügbar',
        saeulen: [{ titel: 'Identität zuerst', inhalte: 'Passkeys für alle;Rechte nur auf Zeit;Agenten mit eigener Identität', ziel: '100 % phishing-resistent' }, { titel: 'Erkennen und reagieren', inhalte: 'Lagebild in Echtzeit;Automatisierte Abwehr;Übungen mit dem Vorstand', ziel: 'unter 15 min bis zur Erkennung' },
          { titel: 'Resilienz', inhalte: 'Getestete Wiederanläufe;Isolierte Sicherungen;Ausstiegspläne', ziel: '12 von 12 Kernprozessen getestet' }, { titel: 'Sichere KI', inhalte: 'KI-Inventar;Freigabe je Anwendungsfall;Prüfung der Modelle', ziel: 'jeder Agent mit Eigentümer' }],
        befaehiger: 'Kompetenzen und Rollen;Architektur und Plattform;Kennzahlen und Lagebild;Partner und Dienstleister', werte: 'Verantwortung;Transparenz;Pragmatismus' }
    },
    build(g, B) {
      const T = B.T, box = B.box, sl = B.liste('saeulen'), lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), n = Math.max(1, sl.length);
      const bef = GS.strs(B.f('befaehiger', '')), wer = GS.strs(B.f('werte', '')), vis = B.f('vision', ''), amb = B.f('ambition', '');
      const dachH = Math.min(190, box.h * 0.25), ambH = amb ? lab * 1.4 + 26 : 0, fH = bef.length ? lab * 1.3 + 40 : 0, wH = wer.length ? lab * 1.3 + 30 : 0, gap = 10;
      const y1 = box.y + dachH + gap, yS = y1 + (amb ? ambH + gap : 0), yF = box.y + box.h - fH - (wer.length ? wH + gap : 0), sH = yF - gap - yS;
      const plan = B.plan, N = 3 + (amb ? 1 : 0);
      const stD = plan === 'oben' ? 0 : plan === 'unten' ? N - 1 : 0, stA = plan === 'oben' ? 1 : plan === 'unten' ? N - 2 : 0, stS = plan === 'oben' ? (amb ? 2 : 1) : plan === 'unten' ? 1 : 0, stF = plan === 'oben' ? N - 1 : 0;
      if (plan !== 'alles') { B.schritt(stD, B.t('Vision')); if (amb) B.schritt(stA, B.t('Ambition')); B.schritt(stS, B.t('Säulen')); B.schritt(stF, B.t('Fundament')); }
      const inset = 30;
      B.poly({ id: 'dach', pts: [[box.x, box.y + dachH], [box.x + box.w / 2, box.y], [box.x + box.w, box.y + dachH]], closed: true, fill: 'primary', st: stD, ord: 0, ef: 'wachsen', ori: 'unten' });
      if (vis) B.text({ id: 'vision', x: box.x + box.w * 0.24, y: box.y + dachH * 0.36, w: box.w * 0.52, h: dachH * 0.6, text: vis, size: B.fs(30), weight: 700, color: T.c.onPrimary, align: 'center', va: 'middle', st: stD, ord: 1, dl: 0.3, bind: 'felder.vision' });
      if (amb) { B.rect({ id: 'amb:f', x: box.x + inset, y: y1, w: box.w - 2 * inset, h: ambH, fill: 'panel2', rx: 3, st: stA, ord: 0 }); B.text({ id: 'amb', x: box.x + inset + 24, y: y1, w: box.w - 2 * inset - 48, h: ambH, text: amb, size: txt, weight: 700, color: 'title', align: 'center', va: 'middle', st: stA, ord: 1, dl: 0.1, bind: 'felder.ambition' }); }
      const sg = 22, sw = (box.w - 2 * inset - sg * (n - 1)) / n;
      sl.forEach((s, i) => {
        const x = box.x + inset + i * (sw + sg), base = { st: stS, ord: i, grp: 's' + i, tip: GS.tip(s.titel, GS.strs(s.inhalte).concat([s.ziel ? B.t('Ziel: {z}', { z: s.ziel }) : null])) };
        B.rect(Object.assign({}, base, { id: 's:' + i, x, y: yS, w: sw, h: sH, fill: 'panel3', rx: 3, ef: 'wachsen', ori: 'unten' }));
        B.rect(Object.assign({}, base, { id: 's:' + i + ':k', x, y: yS, w: sw, h: 6, fill: 'primary', dl: 0.1 }));
        const t = B.text(Object.assign({}, base, { id: 's:' + i + ':t', x: x + 20, y: yS + 24, w: sw - 40, text: s.titel || '', size: txt, weight: 700, color: 'title', maxLines: 2, dl: 0.15, bind: 'felder.saeulen.' + i + '.titel' }));
        const zielH = s.ziel ? lab * 2.6 + 24 : 0;
        if (s.inhalte) B.text(Object.assign({}, base, { id: 's:' + i + ':x', x: x + 20, y: t.y + t.h + 14, w: sw - 40, h: yS + sH - zielH - 16 - (t.y + t.h + 14), text: S.punkte(s.inhalte), size: lab, dl: 0.25, bind: 'felder.saeulen.' + i + '.inhalte' }));
        if (s.ziel) { B.line(Object.assign({}, base, { id: 's:' + i + ':zl', x1: x + 20, y1: yS + sH - zielH, x2: x + sw - 20, y2: yS + sH - zielH, stroke: 'line', sw: 1.5, dl: 0.3 })); B.text(Object.assign({}, base, { id: 's:' + i + ':z', x: x + 20, y: yS + sH - zielH + 12, w: sw - 40, h: zielH - 20, text: s.ziel, size: lab, weight: 700, color: 'primary', va: 'middle', dl: 0.35, bind: 'felder.saeulen.' + i + '.ziel' })); }
      });
      const band = (id, y, h, titel, liste, fill, st) => {
        B.rect({ id: id + ':f', x: box.x, y, w: box.w, h, fill, rx: 3, st, ord: 0, ef: 'aufdecken', ori: 'links' });
        const tc = GS.auf(GS.farbe(T, fill), T), tw = Math.min(260, GS.textW(titel, lab, 700, T) + 48);
        B.text({ id: id + ':t', x: box.x + 24, y, w: tw - 24, h, text: titel, size: lab, weight: 700, color: GS.kontrast(GS.farbe(T, fill), T.c.title) >= 4.5 ? 'title' : tc, va: 'middle', st, ord: 1 });
        const ew = (box.w - tw - 24) / liste.length;
        liste.forEach((e, i) => B.text({ id: id + ':' + i, x: box.x + tw + i * ew, y, w: ew - 16, h, text: e, size: lab, color: tc, va: 'middle', align: 'center', maxLines: 2, st, ord: 2 + i * 0.1 }));
      };
      if (bef.length) band('bef', yF, fH, B.f('befaehigerTitel', B.t('Befähiger')), bef, 'flaeche', stF);
      if (wer.length) band('wer', yF + fH + gap, wH, B.f('werteTitel', B.t('Werte')), wer, 'primaryDark', stF);
    }
  });

  /* ================================================================ 77 RACI */
  const RACI = { R: ['verantwortlich (führt durch)', 'primary'], A: ['rechenschaftspflichtig (entscheidet)', 'primaryDark'], C: ['konsultiert', 'panel2', 'primary'], I: ['informiert', null, 'lineStrong'] };
  GS.modul({
    key: 'raci', gruppe: 'entscheidung', name: 'Verantwortungsmatrix (RACI)', symbol: 'organisation',
    kurz: 'Aufgaben gegen Rollen mit R, A, C und I; je Aufgabe genau eine rechenschaftspflichtige Rolle, Abweichungen werden gemeldet.',
    daten: { spalten: [{ k: 'aufgabe', label: 'Aufgabe', typ: 'text' }], frei: 'beliebig', min: 1 },
    felder: [{ k: 'legende', typ: 'bool', label: 'Legende zeigen', std: true }, { k: 'hebe', typ: 'text', label: 'Rolle hervorheben (Spaltenname)', std: '' }],
    plaene: [['zeile', 'Aufgabe für Aufgabe'], ['rolle', 'Rolle für Rolle'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Für jede Aufgabe der KI-Steuerung ist genau eine Rolle rechenschaftspflichtig', untertitel: 'Verantwortungsmatrix KI-Steuerung: R verantwortlich, A rechenschaftspflichtig, C konsultiert, I informiert', quelle: 'Rahmenwerk KI-Steuerung, Entwurf', kennzeichnung: 'vorschlag',
      felder: { hebe: 'Fachbereich' },
      daten: { spalten: [{ k: 'aufgabe', label: 'Aufgabe', typ: 'text' }, { k: 'vorstand', label: 'Vorstand', typ: 'text' }, { k: 'fach', label: 'Fachbereich', typ: 'text' }, { k: 'it', label: 'IT-Betrieb', typ: 'text' }, { k: 'sicherheit', label: 'Informations­sicherheit', typ: 'text' }, { k: 'datenschutz', label: 'Datenschutz', typ: 'text' }, { k: 'revision', label: 'Revision', typ: 'text' }],
        zeilen: [['KI-Leitlinie beschließen', 'A', 'C', 'C', 'R', 'C', 'I'], ['Anwendungsfall beantragen', 'I', 'A, R', 'C', 'C', 'C', ''], ['Risiko bewerten', '', 'C', 'C', 'A, R', 'C', 'I'], ['Agent betreiben', '', 'A', 'R', 'C', '', ''], ['Berechtigungen prüfen', '', 'A', 'R', 'C', '', 'I'], ['Wirksamkeit prüfen', 'I', 'I', 'C', 'C', 'C', 'A, R']] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), rollen = B.spalten().filter((s) => s.k !== 'aufgabe'); if (!rows.length || !rollen.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), leg = B.fb('legende', true), hebe = B.f('hebe', '');
      const hk = hebe ? (rollen.find((r) => (r.label || r.k).replace(/­/g, '') === hebe.replace(/­/g, '')) || {}).k : null; if (hebe && !hk) B.warnung('Rolle „{r}“ kommt in den Spalten nicht vor.', { r: hebe });
      const legH = leg ? sm * 2.4 : 0, aW = Math.min(box.w * 0.3, GS.max(rows.map((r) => GS.textW(String(r.aufgabe), txt, 400, T))) + 40), cw = (box.w - aW) / rollen.length;
      const kopfH = Math.max(...rollen.map((r) => B.mass(r.label || r.k, lab, 700, cw - 12).h)) + 22, rh = Math.min(84, (box.h - kopfH - legH) / rows.length), cs = Math.min(rh * 0.62, 50);
      const plan = B.plan;
      if (plan === 'zeile') rows.forEach((r, i) => B.schritt(i + 1, String(r.aufgabe)));
      if (plan === 'rolle') rollen.forEach((r, j) => B.schritt(j + 1, (r.label || r.k).replace(/­/g, '')));
      if (hk) { const j = rollen.findIndex((r) => r.k === hk); B.rect({ id: 'hebe:f', x: box.x + aW + j * cw + 4, y: box.y - 6, w: cw - 8, h: kopfH + rows.length * rh + 6, fill: 'panel3', rx: 4, st: 0, dim: false, ord: -1 }); }
      rollen.forEach((r, j) => B.text({ id: 'r:' + j, x: box.x + aW + j * cw + 6, y: box.y, w: cw - 12, h: kopfH - 16, text: r.label || r.k, size: lab, weight: 700, color: r.k === hk ? 'title' : 'muted', align: 'center', va: 'bottom', maxLines: 3, st: plan === 'rolle' ? j + 1 : 0, grp: r.k }));
      B.line({ id: 'kopf:l', x1: box.x, y1: box.y + kopfH - 6, x2: box.x + box.w, y2: box.y + kopfH - 6, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      rows.forEach((r, i) => {
        const y = box.y + kopfH + i * rh, cy = y + rh / 2, auf = String(r.aufgabe);
        const nA = rollen.filter((ro) => /A/i.test(String(r[ro.k] || ''))).length;
        if (nA > 1) B.warnung('Aufgabe „{a}“ hat {n} rechenschaftspflichtige Rollen: genau ein A je Zeile.', { a: auf, n: nA });
        else if (!nA) B.warnung('Aufgabe „{a}“ hat keine rechenschaftspflichtige Rolle: genau ein A je Zeile.', { a: auf });
        B.text({ id: 'a:' + i, x: box.x, y: cy, vAnchor: 'middle', w: aW - 24, text: auf, size: txt, maxLines: 2, st: plan === 'zeile' ? i + 1 : 0, ord: i, bind: GS.D.cellBind(r, B, 'aufgabe') });
        rollen.forEach((ro, j) => {
          const bs = String(r[ro.k] || '').toUpperCase().match(/[RACI]/g) || []; if (!bs.length) return;
          const st = plan === 'zeile' ? i + 1 : plan === 'rolle' ? j + 1 : 0, mx = box.x + aW + j * cw + cw / 2, gesamt = bs.length * cs + (bs.length - 1) * 6;
          bs.forEach((b, q) => {
            const def = RACI[b], x = mx - gesamt / 2 + q * (cs + 6), fill = def[1], tc = fill ? GS.auf(GS.farbe(T, fill), T) : T.c.text;
            const base = { st, ord: i + j * 0.05, grp: ro.k, kat: b, tip: GS.tip(auf, [(ro.label || ro.k).replace(/­/g, '') + ': ' + B.t(def[0])]), bind: GS.D.cellBind(r, B, ro.k) };
            B.rect(Object.assign({}, base, { id: 'c:' + i + ':' + ro.k + ':' + b, x, y: cy - cs / 2, w: cs, h: cs, rx: cs / 2, fill: fill || 'bg', stroke: def[2] || null, sw: def[2] ? 2 : 0, ef: 'wachsen', wvon: 0.3 }));
            B.text(Object.assign({}, base, { id: 'c:' + i + ':' + ro.k + ':' + b + ':t', x, y: cy - cs / 2, w: cs, h: cs, text: b, size: lab, weight: 700, color: tc, align: 'center', va: 'middle', dl: 0.1 }));
          });
        });
        B.line({ id: 'a:' + i + ':l', x1: box.x, y1: y + rh, x2: box.x + box.w, y2: y + rh, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
      });
      if (leg) {
        let lx = box.x; const ly = box.y + box.h - sm * 1.5;
        Object.keys(RACI).forEach((b) => { const def = RACI[b], s = sm * 1.5, fill = def[1];
          B.rect({ id: 'leg:' + b, x: lx, y: ly, w: s, h: s, rx: s / 2, fill: fill || 'bg', stroke: def[2] || null, sw: def[2] ? 2 : 0, st: 0, dim: false, role: 'legende' });
          B.text({ id: 'leg:' + b + ':b', x: lx, y: ly, w: s, h: s, text: b, size: sm, weight: 700, color: fill ? GS.auf(GS.farbe(T, fill), T) : T.c.text, align: 'center', va: 'middle', st: 0, dim: false, role: 'legende' });
          const t = B.text({ id: 'leg:' + b + ':t', x: lx + s + 10, y: ly + s / 2, vAnchor: 'middle', text: B.t(def[0]), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' }); lx += s + 10 + t.w + 36; });
      }
    }
  });

  /* ================================================================ 78 Entscheidungsvorlage */
  GS.modul({
    key: 'beschluss', gruppe: 'entscheidung', name: 'Entscheidungsvorlage auf einer Seite', symbol: 'entscheidung',
    kurz: 'Ausgangslage, bewertete Optionen mit Empfehlung, Beschlussvorschlag und nächste Schritte in drei Spalten.',
    felder: [{ k: 'anlass', typ: 'area', label: 'Ausgangslage', std: '' }, { k: 'optionen', typ: 'liste', label: 'Optionen', sub: [{ k: 'titel', typ: 'text', label: 'Option' }, { k: 'text', typ: 'area', label: 'Bewertung' }, { k: 'empfohlen', typ: 'bool', label: 'Empfohlen' }] },
      { k: 'beschluss', typ: 'area', label: 'Beschlussvorschlag', std: '' }, { k: 'schritte', typ: 'strs', label: 'Nächste Schritte (; getrennt)', std: '' }, { k: 'frist', typ: 'text', label: 'Entscheidung benötigt bis', std: '' },
      { k: 'titel1', typ: 'text', label: 'Überschrift links', std: 'Ausgangslage' }, { k: 'titel2', typ: 'text', label: 'Überschrift Mitte', std: 'Optionen' }, { k: 'titel3', typ: 'text', label: 'Überschrift rechts', std: 'Beschlussvorschlag' }],
    plaene: [['einzeln', 'Ausgangslage, Optionen, Beschluss'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Vorstand soll den Notfallbetrieb mit einem zweiten Cloud-Standort beschließen', untertitel: 'Entscheidungsvorlage Ausweichbetrieb für die Fondsbuchhaltung', quelle: 'Vorlage für die Vorstandssitzung, Entwurf', kennzeichnung: 'vorschlag',
      felder: { anlass: 'Die Fondsbuchhaltung läuft in einem einzigen Rechenzentrum. Fällt es aus, können Anteilspreise nicht berechnet werden. DORA verlangt einen getesteten Ausweichbetrieb bis Mitte 2027.',
        optionen: [{ titel: 'Zweites eigenes Rechenzentrum', text: 'Höchste Kontrolle, aber 4,8 Mio. Euro Investition und 24 Monate Aufbau' }, { titel: 'Zweiter Cloud-Standort', text: 'Ausweichbetrieb in 9 Monaten, 1,2 Mio. Euro jährlich, Ausstieg vertraglich gesichert', empfohlen: true }, { titel: 'Dienstleister übernimmt im Notfall', text: 'Günstig, aber Abhängigkeit und kein Test vor 2028 möglich' }],
        beschluss: 'Der Vorstand beauftragt den Aufbau eines Ausweichbetriebs an einem zweiten Cloud-Standort und gibt 1,2 Mio. Euro jährlich frei.', schritte: 'Vertrag bis Januar 2027 verhandeln;Erster Umschalttest im Juni 2027;Bericht an den Aufsichtsrat im Juli 2027', frist: 'Sitzung am 18. November 2026' }
    },
    build(g, B) {
      const T = B.T, box = B.box, op = B.liste('optionen'), lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text');
      const gap = 40, w1 = box.w * 0.26, w3 = box.w * 0.3, w2 = box.w - w1 - w3 - 2 * gap, x2 = box.x + w1 + gap, x3 = x2 + w2 + gap;
      const ein = B.plan === 'einzeln', st1 = 0, st2 = ein ? 1 : 0, st3 = ein ? 2 : 0;
      if (ein) { B.schritt(0, B.f('titel1', B.t('Ausgangslage'))); B.schritt(1, B.f('titel2', B.t('Optionen'))); B.schritt(2, B.t('Empfehlung und Beschluss')); }
      const y1 = S.kopf(B, 'k1', box.x, box.y, w1, B.f('titel1', B.t('Ausgangslage')), { st: st1 }, { bind: 'felder.titel1' }) + 18;
      B.text({ id: 'anlass', x: box.x, y: y1, w: w1, h: box.y + box.h - y1, text: B.f('anlass', ''), size: txt, st: st1, dl: 0.2, bind: 'felder.anlass' });
      const y2 = S.kopf(B, 'k2', x2, box.y, w2, B.f('titel2', B.t('Optionen')), { st: st2 }, { bind: 'felder.titel2' }) + 18;
      if (op.length) {
        const og = 16, oh = (box.y + box.h - y2 - og * (op.length - 1)) / op.length;
        op.forEach((o, i) => {
          const y = y2 + i * (oh + og), emp = S.ja(o.empfohlen), base = { st: st2, ord: i, grp: 'o' + i, tip: GS.tip(o.titel, [o.text, emp ? B.t('empfohlen') : null]) };
          B.rect(Object.assign({}, base, { id: 'o:' + i, x: x2, y, w: w2, h: oh, fill: 'panel3', rx: 4 }));
          S.nummer(B, 'o:' + i, x2 + 20, y + 18, String.fromCharCode(65 + i), base, { s: 40, fill: 'lineStrong' });
          const t = B.text(Object.assign({}, base, { id: 'o:' + i + ':t', x: x2 + 76, y: y + 18, w: w2 - 96 - (emp ? 54 : 0), text: o.titel || '', size: txt, weight: 700, color: 'title', maxLines: 2, dl: 0.1, bind: 'felder.optionen.' + i + '.titel' }));
          if (o.text) B.text(Object.assign({}, base, { id: 'o:' + i + ':x', x: x2 + 76, y: Math.max(t.y + t.h, y + 58) + 6, w: w2 - 96, h: y + oh - 14 - (Math.max(t.y + t.h, y + 58) + 6), text: o.text, size: lab, dl: 0.15, bind: 'felder.optionen.' + i + '.text' }));
          if (emp) {
            B.rect({ id: 'o:' + i + ':er', x: x2, y, w: w2, h: oh, fill: null, stroke: 'primary', sw: 3, rx: 4, st: st3, ord: 0, ef: 'zeichnen', dim: false });
            B.icon({ id: 'o:' + i + ':ei', x: x2 + w2 - 60, y: y + 14, s: 44, ref: 'erfuellt', st: st3, ord: 1, dl: 0.4, dim: false });
            S.nummer(B, 'o:' + i + 'e', x2 + 20, y + 18, String.fromCharCode(65 + i), { st: st3, ord: 1, dim: false }, { s: 40 });
          }
        });
      }
      const yk = S.kopf(B, 'k3', x3, box.y, w3, B.f('titel3', B.t('Beschlussvorschlag')), { st: st3 }, { bind: 'felder.titel3' }) + 18;
      const bs = B.f('beschluss', ''), bh = bs ? Math.min(box.h * 0.45, B.mass(bs, txt, 700, w3 - 48).h + 48) : 0;
      if (bs) { B.rect({ id: 'bs:f', x: x3, y: yk, w: w3, h: bh, fill: 'primary', rx: 4, st: st3, ord: 2 }); B.text({ id: 'bs', x: x3 + 24, y: yk, w: w3 - 48, h: bh, text: bs, size: txt, weight: 700, color: T.c.onPrimary, va: 'middle', st: st3, ord: 3, dl: 0.2, bind: 'felder.beschluss' }); }
      const sch = GS.strs(B.f('schritte', '')), fr = B.f('frist', '');
      let y = yk + bh + 28;
      if (sch.length) { B.text({ id: 'ns:t', x: x3, y, w: w3, text: B.t('Nächste Schritte'), size: lab, weight: 700, color: 'muted', st: st3, ord: 4 }); y += lab * 1.5;
        const frH = fr ? sm * 3.4 : 0, sh = Math.min(lab * 2.9, (box.y + box.h - frH - y) / sch.length);
        sch.forEach((s, i) => { const yy = y + i * sh; B.text({ id: 'ns:' + i + ':n', x: x3, y: yy, w: 34, text: (i + 1) + '.', size: lab, weight: 700, color: 'primary', st: st3, ord: 5 + i }); B.text({ id: 'ns:' + i, x: x3 + 36, y: yy, w: w3 - 36, h: sh - 4, text: s, size: lab, st: st3, ord: 5 + i }); }); }
      if (fr) { B.icon({ id: 'frist:i', x: x3, y: box.y + box.h - sm * 2.6, s: 34, ref: 'frist', st: st3, ord: 9 }); B.text({ id: 'frist', x: x3 + 46, y: box.y + box.h - sm * 2.6 - (sm * 2.6 - 34) / 2, w: w3 - 46, h: sm * 2.6, text: B.t('Entscheidung bis {f}', { f: fr.replace(/^(bis|by)\s+/i, '') }), size: sm, weight: 700, va: 'middle', st: st3, ord: 9, bind: 'felder.frist' }); }
    }
  });

  /* ================================================================ 79 Reifegrad Ist und Ziel */
  GS.modul({
    key: 'reifegrad', gruppe: 'vergleich', name: 'Reifegrad Ist und Ziel je Dimension', symbol: 'tiefe',
    kurz: 'Je Dimension der heutige Reifegrad, das Ziel und die Lücke auf einer Stufenskala; Vorjahr optional.',
    daten: { spalten: [{ k: 'dimension', label: 'Dimension', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'ziel', label: 'Ziel', typ: 'zahl' }, { k: 'vorjahr', label: 'Vorjahr', typ: 'zahl' }], pflicht: ['ist'] },
    felder: [{ k: 'stufen', typ: 'strs', label: 'Stufen (; getrennt)', std: 'Initial;Wiederholbar;Definiert;Gesteuert;Optimiert' }, { k: 'sortieren', typ: 'bool', label: 'Nach Lücke sortieren', std: false }],
    plaene: [['std', 'Stufen und Ist, dann Ziel und Lücke'], ['zeile', 'Dimension für Dimension'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die größte Lücke zum Zielbild liegt bei Daten und bei der Steuerung von Dienstleistern', untertitel: 'Reifegrad der Informationssicherheit je Dimension, Stufe 1 bis 5', quelle: 'Reifegradbewertung 2026, Beispieldaten', kennzeichnung: 'einordnung',
      daten: { spalten: [{ k: 'dimension', label: 'Dimension', typ: 'text' }, { k: 'ist', label: 'Ist 2026', typ: 'zahl' }, { k: 'ziel', label: 'Ziel 2028', typ: 'zahl' }, { k: 'vorjahr', label: 'Ist 2025', typ: 'zahl' }],
        zeilen: [['Identität und Zugriff', 3.4, 4.5, 2.8], ['Erkennung und Reaktion', 3.8, 4.5, 3.2], ['Daten und Verschlüsselung', 2.2, 4.0, 2.0], ['Dienstleistersteuerung', 2.0, 3.8, 1.8], ['Resilienz und Wiederanlauf', 2.9, 4.0, 2.4], ['Sichere Entwicklung', 3.1, 4.0, 3.0]] }
    },
    build(g, B) {
      const T = B.T, box = B.box; let rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const stufen = GS.strs(B.f('stufen', B.t('Initial;Wiederholbar;Definiert;Gesteuert;Optimiert'))), N = Math.max(2, stufen.length), lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text');
      GS.D.meldeSkala(B, rows, ['ist', 'ziel', 'vorjahr'], 1, N);
      rows = rows.map((r) => ({ r, d: String(r.dimension), ist: GS.num(r.ist), ziel: GS.zahlLesen(r.ziel), vj: GS.zahlLesen(r.vorjahr) }));
      if (B.fb('sortieren')) rows.sort((a, b) => ((b.ziel || b.ist) - b.ist) - ((a.ziel || a.ist) - a.ist));
      const mitVJ = rows.some((x) => x.vj != null), dW = Math.min(box.w * 0.26, GS.max(rows.map((x) => GS.textW(x.d, txt, 700, T))) + 40), gW = 130;
      B.legende([{ name: rows[0] && B.spalten()[1] ? B.spalten()[1].label : B.t('Ist'), color: T.c.primary, marker: 'kreis' }, { name: B.spalten()[2] ? B.spalten()[2].label : B.t('Ziel'), color: T.c.primary, marker: 'ring' }].concat(mitVJ ? [{ name: B.spalten()[3] ? B.spalten()[3].label : B.t('Vorjahr'), color: T.c.compare, marker: 'kreis' }] : []), { rechts: true });
      const bx = B.box, x0 = bx.x + dW, x1 = bx.x + bx.w - gW, cw = (x1 - x0) / N, kopfH = Math.max(...stufen.map((s) => B.mass(s, sm, 400, cw - 12).h)) + lab * 1.3 + 18;
      const rh = Math.min(96, (bx.h - kopfH) / rows.length), xs = (v) => x0 + (GS.clamp(v, 1, N) - 0.5) * cw;
      stufen.forEach((s, i) => {
        if (i % 2 === 0) B.rect({ id: 'band:' + i, x: x0 + i * cw, y: bx.y, w: cw, h: kopfH + rows.length * rh, fill: 'panel3', st: 0, dim: false, role: 'raster' });
        B.text({ id: 'st:' + i + ':n', x: x0 + i * cw, y: bx.y + 4, w: cw, text: String(i + 1), size: lab, weight: 700, color: 'title', align: 'center', st: 0, dim: false });
        B.text({ id: 'st:' + i, x: x0 + i * cw + 6, y: bx.y + 4 + lab * 1.3, w: cw - 12, text: s, size: sm, color: 'muted', align: 'center', maxLines: 2, st: 0, dim: false });
      });
      B.text({ id: 'gap:k', x: x1 + 16, y: bx.y + 4 + lab * 1.3, w: gW - 16, text: B.t('Lücke'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      const plan = B.plan;
      rows.forEach((x, i) => {
        const cy = bx.y + kopfH + i * rh + rh / 2, stI = plan === 'zeile' ? i + 1 : plan === 'std' ? 1 : 0, stZ = plan === 'zeile' ? i + 1 : plan === 'std' ? 2 : 0;
        if (plan === 'zeile') B.schritt(i + 1, x.d);
        const base = { ord: i, kat: x.d, tip: GS.tip(x.d, [B.t('Ist: {v}', { v: GS.fmt(x.ist, 1) }), x.ziel != null ? B.t('Ziel: {v}', { v: GS.fmt(x.ziel, 1) }) : null, x.vj != null ? B.t('Vorjahr: {v}', { v: GS.fmt(x.vj, 1) }) : null]) };
        B.text(Object.assign({}, base, { id: 'd:' + i, x: bx.x, y: cy, vAnchor: 'middle', w: dW - 24, text: x.d, size: txt, weight: 700, maxLines: 2, st: 0, bind: GS.D.cellBind(x.r, B, 'dimension') }));
        B.line({ id: 'd:' + i + ':l', x1: x0, y1: cy, x2: x1, y2: cy, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster' });
        if (x.vj != null) B.circle(Object.assign({}, base, { id: 'vj:' + i, cx: xs(x.vj), cy, r: 8, fill: 'compare', st: stI, ef: 'wachsen', wvon: 0 }));
        if (x.ziel != null && Math.abs(x.ziel - x.ist) > 0.05) B.line(Object.assign({}, base, { id: 'lu:' + i, x1: xs(x.ist) + (x.ziel > x.ist ? 14 : -14), y1: cy, x2: xs(x.ziel) + (x.ziel > x.ist ? -16 : 16), y2: cy, stroke: 'primary', sw: 3, arrow: 'end', st: stZ, ef: 'zeichnen', dl: 0.1 }));
        if (x.ziel != null) B.circle(Object.assign({}, base, { id: 'zi:' + i, cx: xs(x.ziel), cy, r: 13, fill: 'bg', stroke: 'primary', sw: 4, st: stZ, ef: 'wachsen', wvon: 0, dl: 0.4, bind: GS.D.cellBind(x.r, B, 'ziel') }));
        B.circle(Object.assign({}, base, { id: 'is:' + i, cx: xs(x.ist), cy, r: 14, fill: 'primary', st: stI, ef: 'wachsen', wvon: 0, bind: GS.D.cellBind(x.r, B, 'ist') }));
        if (x.ziel != null) { const lk = x.ziel - x.ist; B.text(Object.assign({}, base, { id: 'gap:' + i, x: x1 + 16, y: cy, vAnchor: 'middle', text: (lk > 0 ? '+' : lk < 0 ? '−' : '') + GS.fmt(Math.abs(lk), 1), size: txt, weight: 700, color: lk >= 1.5 ? 'negText' : 'text', st: stZ, ef: 'zaehlen', zahl: { wert: lk, dec: 1, vorzeichen: true }, dl: 0.5 })); }
      });
    }
  });

  /* ================================================================ 80 Business Case mit Amortisation */
  GS.modul({
    key: 'businesscase', gruppe: 'entscheidung', name: 'Business Case mit Amortisation', symbol: 'geld',
    kurz: 'Investitionen, laufende Kosten und Nutzen je Jahr mit kumuliertem Saldo, Amortisationszeitpunkt und Kapitalwert.',
    daten: { spalten: [{ k: 'jahr', label: 'Jahr', typ: 'text' }, { k: 'investition', label: 'Investition', typ: 'zahl' }, { k: 'kosten', label: 'Laufende Kosten', typ: 'zahl' }, { k: 'nutzen', label: 'Nutzen', typ: 'zahl' }] },
    felder: [F.einheit, F.dec, { k: 'zins', typ: 'zahl', label: 'Kalkulationszins in %', std: 6 }, { k: 'kennzahlen', typ: 'bool', label: 'Kennzahlen zeigen', std: true }],
    plaene: [['std', 'Investition, Nutzen, Saldo, Amortisation'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Automatisierung im SOC hat sich nach gut drei Jahren bezahlt gemacht', untertitel: 'Investitionen, laufende Kosten und eingesparter Aufwand je Jahr in Mio. Euro', quelle: 'Business Case SOC-Automatisierung, Beispieldaten', kennzeichnung: 'annahme',
      felder: { einheit: 'Mio. Euro', dec: 1, zins: 6 },
      daten: { spalten: [{ k: 'jahr', label: 'Jahr', typ: 'text' }, { k: 'investition', label: 'Investition', typ: 'zahl' }, { k: 'kosten', label: 'Laufende Kosten', typ: 'zahl' }, { k: 'nutzen', label: 'Eingesparter Aufwand', typ: 'zahl' }],
        zeilen: [['2025', 2.4, 0.3, 0.2], ['2026', 0.8, 0.5, 1.9], ['2027', 0.2, 0.5, 2.1], ['2028', 0, 0.5, 2.3], ['2029', 0, 0.5, 2.4]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), sp = B.spalten();
      /* Leere Investition heißt: in diesem Jahr keine. Kosten und Nutzen dürfen vor dem ersten Eintrag leer sein (noch nicht begonnen), danach ist eine leere Zelle eine Lücke */
      B.luecke(GS.sum(['kosten', 'nutzen'].map((s) => { const v = rows.map((r) => GS.zahlLesen(r[s])), a = v.findIndex((x) => x != null); return v.filter((x, i) => x == null && (a < 0 || i > a)).length; })));
      const inv = rows.map((r) => Math.abs(GS.num(r.investition))), ko = rows.map((r) => Math.abs(GS.num(r.kosten))), nu = rows.map((r) => GS.num(r.nutzen));
      const net = rows.map((_, i) => nu[i] - inv[i] - ko[i]); let c = 0; const cum = net.map((v) => (c += v));
      const dec = B.f('dec', '') === '' ? GS.decFor([].concat(inv, ko, nu)) : B.fn('dec', 1), zins = B.fn('zins', 6) / 100, kw = GS.sum(net.map((v, i) => v / Math.pow(1 + zins, i)));
      /* Amortisation: letzter Wechsel von negativ zu dauerhaft nicht negativ, im Jahr linear verteilt */
      const minus = (v) => v < -1e-9; let be = null, beI = -1, beF = 0;
      if (!minus(cum[cum.length - 1])) for (let i = cum.length - 1; i > 0; i--) if (minus(cum[i - 1])) { beF = -cum[i - 1] / (cum[i] - cum[i - 1]); beI = i; be = i + beF; break; }
      const nieMinus = !cum.some(minus);
      const lbl = (k, std) => (sp.find((s) => s.k === k) || {}).label || std;
      B.legende([{ name: lbl('investition', B.t('Investition')), color: T.c.lineStrong }, { name: lbl('kosten', B.t('Laufende Kosten')), color: T.c.compare }, { name: lbl('nutzen', B.t('Nutzen')), color: T.c.primary }, { name: B.t('Kumulierter Saldo'), color: T.c.text, marker: 'linie' }]);
      const box = B.box, kenn = B.fb('kennzahlen', true), kW = kenn ? Math.min(380, box.w * 0.22) : 0, x0 = box.x + 70, x1 = box.x + box.w - kW - (kenn ? 40 : 0);
      const lo = Math.min(0, GS.min(rows.map((_, i) => -(inv[i] + ko[i]))), GS.min(cum)), hi = Math.max(GS.max(nu), GS.max(cum), 0.1);
      const [nlo, nhi] = GS.nice(lo, hi, 5), katH = lab * 1.8, ys = GS.lin(nlo, nhi, box.y + box.h - katH, box.y + lab * (be == null ? 3 : 1.4)), y0 = ys(0);   /* ohne Amortisation steht der Hinweis über den Säulen */
      const band = GS.band(rows.length, x0, x1, 0.35), bw = band.bw / 2 - 3;
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(nlo, nhi, 5), { dec: GS.decFor(GS.ticks(nlo, nhi, 5)) });
      B.line({ id: 'basis', x1: x0 - 8, y1: y0, x2: x1, y2: y0, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      const plan = B.plan, s1 = plan === 'std' ? 1 : 0, s2 = plan === 'std' ? 2 : 0, s3 = plan === 'std' ? 3 : 0, s4 = plan === 'std' ? 4 : 0;
      if (plan === 'std') { B.schritt(1, B.t('Investitionen und Kosten')); B.schritt(2, B.t('Nutzen')); B.schritt(3, B.t('Kumulierter Saldo')); if (be != null) B.schritt(4, B.t('Amortisation')); }
      const fz = (v) => GS.mitEinheit(GS.fmt(v, dec), ein);
      rows.forEach((r, i) => {
        const jx = band.pos(i), j = String(r.jahr);
        B.text({ id: 'j:' + i, x: band.mitte(i) - 60, y: box.y + box.h - katH + 10, w: 120, text: j, size: lab, color: 'muted', align: 'center', st: 0, dim: false, role: 'achse', bind: GS.D.cellBind(r, B, 'jahr') });
        const tip = GS.tip(j, [lbl('investition', B.t('Investition')) + ': ' + fz(inv[i]), lbl('kosten', B.t('Laufende Kosten')) + ': ' + fz(ko[i]), lbl('nutzen', B.t('Nutzen')) + ': ' + fz(nu[i]), B.t('Saldo kumuliert: {v}', { v: fz(cum[i]) })]);
        if (inv[i]) B.rect({ id: 'inv:' + i, x: jx, y: y0, w: bw, h: ys(-inv[i]) - y0, fill: 'lineStrong', st: s1, ord: i, ef: 'wachsen', ori: 'oben', tip, grp: 'inv', bind: GS.D.cellBind(r, B, 'investition') });
        if (ko[i]) B.rect({ id: 'ko:' + i, x: jx, y: ys(-inv[i]), w: bw, h: ys(-inv[i] - ko[i]) - ys(-inv[i]), fill: 'compare', st: s1, ord: i + 0.5, ef: 'wachsen', ori: 'oben', tip, grp: 'ko', bind: GS.D.cellBind(r, B, 'kosten') });
        if (nu[i]) { B.rect({ id: 'nu:' + i, x: jx + bw + 6, y: Math.min(y0, ys(nu[i])), w: bw, h: Math.abs(y0 - ys(nu[i])), fill: 'primary', st: s2, ord: i, ef: 'wachsen', ori: 'unten', tip, grp: 'nu', bind: GS.D.cellBind(r, B, 'nutzen') });
          B.text({ id: 'nu:' + i + ':t', x: jx + bw + 6 - 30, y: ys(nu[i]) - sm * 1.35, w: bw + 60, text: GS.fmt(nu[i], dec), size: sm, align: 'center', st: s2, ord: i, dl: 0.3, grp: 'nu' }); }
        if (inv[i] + ko[i]) B.text({ id: 'ab:' + i + ':t', x: jx - 30, y: ys(-inv[i] - ko[i]) + 6, w: bw + 60, text: '−' + GS.fmt(inv[i] + ko[i], dec), size: sm, align: 'center', st: s1, ord: i, dl: 0.3, grp: 'inv' });
      });
      const pts = cum.map((v, i) => [band.mitte(i), ys(v)]);
      B.poly({ id: 'cum', pts, stroke: 'text', sw: 4, st: s3, ef: 'zeichnen', cap: 'round', grp: 'cum' });
      pts.forEach((p, i) => B.circle({ id: 'cum:' + i, cx: p[0], cy: p[1], r: 8, fill: 'bg', stroke: 'text', sw: 3, st: s3, ord: 1 + i * 0.01, dl: 0.4 + i * 0.05, ef: 'wachsen', wvon: 0, grp: 'cum', tip: GS.tip(B.t('Kumulierter Saldo {j}', { j: rows[i].jahr }), [fz(cum[i])]) }));
      B.text({ id: 'cum:t', x: pts[pts.length - 1][0] - 14, y: pts[pts.length - 1][1] - lab * 1.6, anchor: 'end', text: B.t('Saldo {v}', { v: fz(cum[cum.length - 1]) }), size: lab, weight: 700, st: s3, dl: 0.8, grp: 'cum' });
      if (be != null && rows.length > 1) {
        const xb = band.mitte(beI) - (1 - beF) * band.step;
        B.line({ id: 'be', x1: xb, y1: box.y + lab * 1.2, x2: xb, y2: y0, stroke: 'accent', sw: 3, dash: 'dash', st: s4, ef: 'aufdecken', ori: 'oben', role: 'referenz' });
        /* rechts der Linie; reicht der Platz bis zum Rand oder zu den Kennzahlen nicht, links davon */
        const bt = B.t('Amortisation nach {n} Jahren', { n: GS.fmt(be, 1) }), links = xb + 10 + GS.textW(bt, lab, 700, T) > box.x + box.w - (kenn ? kW + 10 : 0);
        B.text({ id: 'be:t', x: links ? xb - 10 : xb + 10, y: box.y, anchor: links ? 'end' : null, text: bt, size: lab, weight: 700, color: 'title', st: s4, dl: 0.2, role: 'referenz' });
      } else B.text({ id: 'be:t', x: x0 + 10, y: box.y, text: nieMinus ? B.t('Der Saldo ist in keinem Jahr negativ') : B.t('Keine Amortisation im Zeitraum'), size: lab, weight: 700, color: 'title', st: s3, dl: 0.2, role: 'referenz' });
      if (kenn) {
        const kx = box.x + box.w - kW, items = [[B.t('Kapitalwert bei {p}', { p: GS.fmt(zins * 100, 1) + GS.einheitSuffix('%') }), fz(kw)], [B.tn(rows.length, 'Saldo nach {n} Jahr', 'Saldo nach {n} Jahren'), fz(cum[cum.length - 1])], [B.t('Investition gesamt'), fz(GS.sum(inv))]];
        B.rect({ id: 'kz:f', x: kx, y: box.y, w: kW, h: Math.min(box.h, items.length * (B.fs(40) * 1.25 + sm * 1.4 + 30) + 30), fill: 'panel2', rx: 4, st: plan === 'std' ? (be != null ? 4 : 3) : 0, ord: 0 });
        items.forEach((it, i) => { const y = box.y + 24 + i * (B.fs(40) * 1.25 + sm * 1.4 + 30), st = plan === 'std' ? (be != null ? 4 : 3) : 0;
          B.text({ id: 'kz:' + i + ':t', x: kx + 22, y, w: kW - 44, text: it[0], size: sm, color: 'muted', st, ord: i + 1 });
          B.text({ id: 'kz:' + i, x: kx + 22, y: y + sm * 1.4, w: kW - 44, text: it[1], size: B.fs(40), weight: 700, color: i === 0 ? 'primary' : 'title', maxLines: 1, st, ord: i + 1, dl: 0.1 }); });
      }
    }
  });

  /* ================================================================ 81 Sensitivität (Tornado) */
  GS.modul({
    key: 'tornado', gruppe: 'verteilung', name: 'Sensitivität der Ergebnisgröße (Tornado)', symbol: 'abwaegung',
    kurz: 'Wie stark die Ergebnisgröße schwankt, wenn je ein Treiber auf seinen niedrigen oder hohen Wert gesetzt wird; nach Wirkung sortiert.',
    daten: { spalten: [{ k: 'treiber', label: 'Treiber', typ: 'text' }, { k: 'spanne', label: 'Annahme', typ: 'text' }, { k: 'niedrig', label: 'Ergebnis bei niedrigem Wert', typ: 'zahl' }, { k: 'hoch', label: 'Ergebnis bei hohem Wert', typ: 'zahl' }], pflicht: ['niedrig', 'hoch'] },
    felder: [{ k: 'basis', typ: 'zahl', label: 'Ergebnis im Basisfall', std: 0 }, { k: 'ergebnis', typ: 'text', label: 'Name der Ergebnisgröße', std: 'Ergebnis' }, F.einheit, F.dec],
    plaene: [['einzeln', 'Treiber für Treiber'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Kapitalwert hängt vor allem an der Zahl der Nutzer, kaum an den Lizenzkosten', untertitel: 'Kapitalwert des KI-Assistenten in Mio. Euro bei Variation je eines Treibers', quelle: 'Business Case KI-Assistent, Beispieldaten', kennzeichnung: 'annahme',
      felder: { basis: 4.2, ergebnis: 'Kapitalwert', einheit: 'Mio. Euro', dec: 1 },
      daten: { spalten: [{ k: 'treiber', label: 'Treiber', typ: 'text' }, { k: 'spanne', label: 'Annahme', typ: 'text' }, { k: 'niedrig', label: 'niedriger Wert', typ: 'zahl' }, { k: 'hoch', label: 'hoher Wert', typ: 'zahl' }],
        zeilen: [['Aktive Nutzer', '800 bis 1.600', 1.1, 7.0], ['Zeitersparnis je Beratung', '10 bis 25 min', 2.0, 6.1], ['Rechenkosten', '+30 % bis −20 %', 3.1, 5.0], ['Einführungsdauer', '6 bis 12 Monate', 4.9, 3.4], ['Lizenzkosten', '±15 %', 3.9, 4.5]] }
    },
    build(g, B) {
      const T = B.T, box = B.box; let rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const basis = B.fn('basis', 0), ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text');
      rows = rows.map((r) => ({ r, t: String(r.treiber), sp: r.spanne || '', a: GS.num(r.niedrig), b: GS.num(r.hoch) })).sort((p, q) => Math.abs(q.b - q.a) - Math.abs(p.b - p.a));
      const dec = B.f('dec', '') === '' ? GS.decFor(rows.map((x) => x.a).concat(rows.map((x) => x.b), [basis])) : B.fn('dec', 1), fz = (v) => GS.mitEinheit(GS.fmt(v, dec), ein);
      const sp = B.spalten(); B.legende([{ name: (sp[2] && sp[2].label) || B.t('niedriger Wert'), color: T.c.compare }, { name: (sp[3] && sp[3].label) || B.t('hoher Wert'), color: T.c.primary }], { rechts: true });
      const bx = B.box, labW = Math.min(bx.w * 0.3, GS.max(rows.map((x) => Math.max(GS.textW(x.t, txt, 700, T), GS.textW(x.sp, sm, 400, T)))) + 40), valW = 150;
      const lo = Math.min(basis, GS.min(rows.map((x) => Math.min(x.a, x.b)))), hi = Math.max(basis, GS.max(rows.map((x) => Math.max(x.a, x.b))));
      const x0 = bx.x + labW + valW, x1 = bx.x + bx.w - valW, xs = GS.lin(lo, hi === lo ? lo + 1 : hi, x0, x1), xb = xs(basis), kopf = lab * 2.2, rh = Math.min(92, (bx.h - kopf) / rows.length), bh = rh * 0.56;
      B.line({ id: 'basis', x1: xb, y1: bx.y + kopf - 8, x2: xb, y2: bx.y + kopf + rows.length * rh, stroke: 'text', sw: 2.5, st: 0, dim: false, role: 'referenz' });
      B.text({ id: 'basis:t', x: xb, y: bx.y, anchor: 'middle', text: B.t('{e} im Basisfall {v}', { e: B.f('ergebnis', B.t('Ergebnis')), v: fz(basis) }), size: lab, weight: 700, st: 0, dim: false, role: 'referenz' });
      rows.forEach((x, i) => {
        const y = bx.y + kopf + i * rh, cy = y + rh / 2, st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, x.t);
        const base = { st, ord: i, kat: x.t, tip: GS.tip(x.t, [x.sp, B.t('niedrig: {v}', { v: fz(x.a) }), B.t('hoch: {v}', { v: fz(x.b) }), B.t('Spanne: {v}', { v: GS.mitEinheit(GS.fmt(Math.abs(x.b - x.a), dec), ein) })]) };
        B.text(Object.assign({}, base, { id: 't:' + i, x: bx.x, y: cy - (x.sp ? sm * 0.7 : 0), vAnchor: 'middle', w: labW - 24, text: x.t, size: txt, weight: 700, maxLines: 1, bind: GS.D.cellBind(x.r, B, 'treiber') }));
        if (x.sp) B.text(Object.assign({}, base, { id: 't:' + i + ':s', x: bx.x, y: cy + txt * 0.62, vAnchor: 'middle', w: labW - 24, text: x.sp, size: sm, color: 'muted', maxLines: 1, bind: GS.D.cellBind(x.r, B, 'spanne') }));
        [['a', 'compare', x.a], ['b', 'primary', x.b]].forEach(([k, col, v]) => {
          const xv = xs(v), links = v < basis, w = Math.abs(xv - xb);
          B.rect(Object.assign({}, base, { id: 'b:' + i + ':' + k, x: Math.min(xv, xb), y: cy - bh / 2, w: Math.max(1, w), h: bh, fill: col, ef: 'wachsen', ori: links ? 'rechts' : 'links', ankerX: xb, grp: k, bind: GS.D.cellBind(x.r, B, k === 'a' ? 'niedrig' : 'hoch') }));
          B.text(Object.assign({}, base, { id: 'b:' + i + ':' + k + ':t', x: links ? xv - 12 : xv + 12, y: cy, vAnchor: 'middle', anchor: links ? 'end' : null, text: GS.fmt(v, dec), size: lab, color: 'text', dl: 0.35, grp: k }));
        });
      });
    }
  });

  /* ================================================================ 82 Benchmark */
  GS.modul({
    key: 'benchmark', gruppe: 'vergleich', name: 'Benchmark gegen die Vergleichsgruppe', symbol: 'kennzahl',
    kurz: 'Eigener Wert je Kennzahl in der Spanne der Vergleichsgruppe mit mittlerer Hälfte und Median; Richtung „besser“ je Zeile.',
    daten: { spalten: [{ k: 'kennzahl', label: 'Kennzahl', typ: 'text' }, { k: 'einheit', label: 'Einheit', typ: 'text' }, { k: 'eigen', label: 'Eigener Wert', typ: 'zahl' }, { k: 'min', label: 'Minimum', typ: 'zahl' }, { k: 'q1', label: 'Unteres Quartil', typ: 'zahl' }, { k: 'median', label: 'Median', typ: 'zahl' }, { k: 'q3', label: 'Oberes Quartil', typ: 'zahl' }, { k: 'max', label: 'Maximum', typ: 'zahl' }, { k: 'besser', label: 'Besser ist', typ: 'auswahl', opt: [['hoch', 'hoch'], ['niedrig', 'niedrig']] }], pflicht: ['eigen', 'min', 'max'] },
    felder: [{ k: 'gruppe', typ: 'text', label: 'Name der Vergleichsgruppe', std: 'Vergleichsgruppe' }],
    plaene: [['zeile', 'Kennzahl für Kennzahl'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Bei Erkennung und Patchen liegt das Haus im besten Viertel, beim Budget im unteren', untertitel: 'Eigene Werte im Vergleich zu 14 Kapitalverwaltungsgesellschaften, 2026', quelle: 'Branchenumfrage Informationssicherheit, Beispieldaten',
      felder: { gruppe: '14 Gesellschaften' },
      daten: { spalten: [{ k: 'kennzahl', label: 'Kennzahl', typ: 'text' }, { k: 'einheit', label: 'Einheit', typ: 'text' }, { k: 'eigen', label: 'Eigener Wert', typ: 'zahl' }, { k: 'min', label: 'Minimum', typ: 'zahl' }, { k: 'q1', label: 'Unteres Quartil', typ: 'zahl' }, { k: 'median', label: 'Median', typ: 'zahl' }, { k: 'q3', label: 'Oberes Quartil', typ: 'zahl' }, { k: 'max', label: 'Maximum', typ: 'zahl' }, { k: 'besser', label: 'Besser ist', typ: 'auswahl' }],
        zeilen: [['Zeit bis zur Erkennung', 'min', 18, 12, 31, 54, 96, 240, 'niedrig'], ['Kritische Patches in Frist', '%', 96, 61, 78, 86, 93, 99, 'hoch'], ['Sicherheitsbudget je Beschäftigten', 'Euro', 1450, 1200, 1680, 2100, 2650, 3900, 'hoch'], ['Phishing-Klickrate', '%', 3.1, 1.2, 2.4, 4.5, 7.8, 14, 'niedrig'], ['Getestete Wiederanläufe', '%', 50, 10, 35, 55, 75, 100, 'hoch']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text');
      B.legende([{ name: B.t('Spanne {g}', { g: B.f('gruppe', B.t('Vergleichsgruppe')) }), color: T.c.line, marker: 'linie' }, { name: B.t('mittlere Hälfte'), color: T.c.flaeche }, { name: B.t('Median'), color: T.c.lineStrong, marker: 'linie' }, { name: B.t('eigener Wert'), color: T.c.primary, marker: 'kreis' }]);
      const box = B.box, labW = Math.min(box.w * 0.27, GS.max(rows.map((r) => GS.textW(String(r.kennzahl), txt, 700, T))) + 40), posW = 230;
      const x0 = box.x + labW + 30, x1 = box.x + box.w - posW - 40, kopf = sm * 1.6, rh = Math.min(120, (box.h - kopf) / rows.length);
      const bT = B.t('besser');
      B.text({ id: 'k:s', x: x0, y: box.y, text: B.t('schlechter'), size: sm, color: 'muted', st: 0, dim: false });
      B.text({ id: 'k:b', x: x1, y: box.y, anchor: 'end', text: bT, size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.line({ id: 'k:p', x1: x1 - GS.textW(bT, sm, 700, T) - 70, y1: box.y + sm * 0.65, x2: x1 - GS.textW(bT, sm, 700, T) - 12, y2: box.y + sm * 0.65, stroke: 'muted', sw: 2, arrow: 'end', st: 0, dim: false });
      B.text({ id: 'k:pos', x: x1 + 40, y: box.y, text: B.t('Position'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      /* fehlende Quartile oder Median: Kasten, Strich und Position weglassen statt bei 0 zeichnen */
      const zq = (x) => GS.zahlLesen(x) != null; B.luecke(GS.sum(rows.map((r) => [r.q1, r.median, r.q3].filter((x) => !zq(x)).length)));
      rows.forEach((r, i) => {
        const v = { e: GS.num(r.eigen), mn: GS.num(r.min), q1: GS.num(r.q1), md: GS.num(r.median), q3: GS.num(r.q3), mx: GS.num(r.max) }, ein = r.einheit || '', gutHoch = r.besser !== 'niedrig';
        const hatQ = zq(r.q1) && zq(r.q3), hatM = zq(r.median), hatP = hatQ && hatM;
        const lo = Math.min(v.mn, v.e), hi = Math.max(v.mx, v.e), xs = gutHoch ? GS.lin(lo, hi, x0, x1) : GS.lin(lo, hi, x1, x0);
        const y = box.y + kopf + i * rh, cy = y + rh * 0.58, st = B.plan === 'zeile' ? i + 1 : 0, k = String(r.kennzahl); if (B.plan === 'zeile') B.schritt(i + 1, k);
        const quart = gutHoch ? (v.e >= v.q3 ? 4 : v.e >= v.md ? 3 : v.e >= v.q1 ? 2 : 1) : (v.e <= v.q1 ? 4 : v.e <= v.md ? 3 : v.e <= v.q3 ? 2 : 1);
        const posT = !hatP ? '–' : B.t(['unteres Viertel', 'unter dem Median', 'über dem Median', 'bestes Viertel'][quart - 1]);
        const fz = (x) => GS.mitEinheit(GS.fmt(x, GS.decFor([x])), ein);
        const base = { st, ord: i, kat: k, tip: GS.tip(k, [B.t('eigener Wert: {v}', { v: fz(v.e) }), hatM ? B.t('Median: {v}', { v: fz(v.md) }) : null, hatQ ? B.t('mittlere Hälfte: {a} bis {b}', { a: fz(v.q1), b: fz(v.q3) }) : null, B.t('Spanne: {a} bis {b}', { a: fz(v.mn), b: fz(v.mx) }), hatP ? posT : null]) };
        const nm = B.mass(k, txt, 700, labW), ny = cy - (nm.h + sm * 1.3) / 2;
        B.text(Object.assign({}, base, { id: 'n:' + i, x: box.x, y: ny, w: labW, text: k, size: txt, weight: 700, maxLines: 2, st: 0, bind: GS.D.cellBind(r, B, 'kennzahl') }));
        B.text(Object.assign({}, base, { id: 'n:' + i + ':e', x: box.x, y: ny + nm.h + sm * 0.65, vAnchor: 'middle', w: labW, text: (ein ? ein + ', ' : '') + (gutHoch ? B.t('hoch ist besser') : B.t('niedrig ist besser')), size: sm, color: 'muted', maxLines: 1, st: 0 }));
        B.line(Object.assign({}, base, { id: 'r:' + i, x1: xs(v.mn), y1: cy, x2: xs(v.mx), y2: cy, stroke: 'line', sw: 4, cap: 'round', ef: 'aufdecken', ori: 'links', st: 0 }));
        if (hatQ) B.rect(Object.assign({}, base, { id: 'q:' + i, x: Math.min(xs(v.q1), xs(v.q3)), y: cy - 13, w: Math.abs(xs(v.q3) - xs(v.q1)), h: 26, fill: 'flaeche', rx: 3, ef: 'wachsen', ori: 'mitte', wvon: 0.4, st: 0 }));
        if (hatM) B.line(Object.assign({}, base, { id: 'm:' + i, x1: xs(v.md), y1: cy - 19, x2: xs(v.md), y2: cy + 19, stroke: 'lineStrong', sw: 3, st: 0 }));
        [['mn', v.mn], ['mx', v.mx]].forEach(([kk, val]) => B.text(Object.assign({}, base, { id: 'r:' + i + ':' + kk, x: xs(val), y: cy + 20, anchor: 'middle', text: GS.fmt(val, GS.decFor([val])), size: sm, color: 'muted', st: 0 })));
        B.circle(Object.assign({}, base, { id: 'e:' + i, cx: xs(v.e), cy, r: 14, fill: 'primary', stroke: 'bg', sw: 3, ef: 'wachsen', wvon: 0, bind: GS.D.cellBind(r, B, 'eigen') }));
        B.text(Object.assign({}, base, { id: 'e:' + i + ':t', x: xs(v.e), y: cy - 22 - lab * 1.2, anchor: 'middle', text: fz(v.e), size: lab, weight: 700, color: 'primary', dl: 0.2 }));
        B.text(Object.assign({}, base, { id: 'p:' + i, x: x1 + 40, y: cy, vAnchor: 'middle', w: posW, text: posT, size: lab, weight: 700, color: !hatP ? 'muted' : quart >= 3 ? 'posText' : 'negText', dl: 0.3 }));
        if (i < rows.length - 1) B.line({ id: 'l:' + i, x1: box.x, y1: y + rh, x2: box.x + box.w, y2: y + rh, stroke: 'line', sw: 1, st: 0, dim: false, role: 'tabelle' });
      });
    }
  });

  /* ================================================================ 83 Potenzial nach Hebeln */
  GS.modul({
    key: 'potenzial', gruppe: 'entscheidung', name: 'Potenzial nach Hebeln mit Bandbreite', symbol: 'ziel',
    kurz: 'Ergebnispotenzial je Hebel als Spanne von vorsichtig bis ambitioniert, nach Bereichen gruppiert, mit Gesamtpotenzial.',
    daten: { spalten: [{ k: 'hebel', label: 'Hebel', typ: 'text' }, { k: 'bereich', label: 'Bereich', typ: 'text' }, { k: 'von', label: 'Von', typ: 'zahl' }, { k: 'bis', label: 'Bis', typ: 'zahl' }], pflicht: ['von', 'bis'] },
    felder: [F.einheit, F.dec, { k: 'gesamtText', typ: 'text', label: 'Beschriftung Gesamt', std: 'Gesamtpotenzial' }],
    plaene: [['einzeln', 'Hebel für Hebel'], ['bereich', 'Bereich für Bereich'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Sechs Hebel senken die IT-Kosten um 9 bis 15 Mio. Euro, die Hälfte über Automatisierung', untertitel: 'Jährliches Einsparpotenzial ab 2028 in Mio. Euro, vorsichtige bis ambitionierte Annahme', quelle: 'Kostenprogramm IT, Beispieldaten', kennzeichnung: 'annahme',
      felder: { einheit: 'Mio. Euro', dec: 1 },
      daten: { spalten: [{ k: 'hebel', label: 'Hebel', typ: 'text' }, { k: 'bereich', label: 'Bereich', typ: 'text' }, { k: 'von', label: 'Von', typ: 'zahl' }, { k: 'bis', label: 'Bis', typ: 'zahl' }],
        zeilen: [['Störungsbearbeitung mit KI', 'Automatisierung', 2.1, 3.6], ['Testautomatisierung', 'Automatisierung', 1.4, 2.3], ['Selbstbedienung für Zugänge', 'Automatisierung', 0.9, 1.5], ['Rechenzentrum konsolidieren', 'Infrastruktur', 2.4, 3.8], ['Lizenzen bereinigen', 'Einkauf', 1.3, 2.4], ['Dienstleister bündeln', 'Einkauf', 0.9, 1.6]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      B.legende([{ name: B.t('vorsichtige Annahme'), color: T.c.flaeche }, { name: B.t('zusätzlich bei ambitionierter Annahme'), color: T.c.primary }]);
      const box = B.box, ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text');
      const it = rows.map((r) => ({ r, h: String(r.hebel), b: String(r.bereich || ''), a: GS.num(r.von), e: GS.num(r.bis) }));
      const dec = B.f('dec', '') === '' ? GS.decFor(it.map((x) => x.a).concat(it.map((x) => x.e))) : B.fn('dec', 1), fz = (v) => GS.fmt(v, dec);
      const bereiche = []; it.forEach((x) => { if (!bereiche.includes(x.b)) bereiche.push(x.b); });
      const sumA = GS.sum(it.map((x) => x.a)), sumE = GS.sum(it.map((x) => x.e));
      const totW = Math.min(420, box.w * 0.26), labW = Math.min(box.w * 0.3, GS.max(it.map((x) => GS.textW(x.h, txt, 400, T))) + 40);
      const x0 = box.x + labW, x1 = box.x + box.w - totW - 60, alleW = it.map((x) => x.a).concat(it.map((x) => x.e)), lo = Math.min(0, GS.min(alleW)), hi = Math.max(0, GS.max(alleW)) || (lo < 0 ? 0 : 1), xs = GS.lin(lo, hi, x0, x1 - 160), xn = xs(0);
      /* Balken zwischen zwei Werten, auch links der Null (ein Hebel kann im vorsichtigen Fall kosten) */
      const von = (s, p, q) => ({ x: Math.min(s(p), s(q)), w: Math.abs(s(q) - s(p)) });
      const nZ = it.length + bereiche.filter(Boolean).length, rh = Math.min(76, box.h / Math.max(1, nZ)), bh = rh * 0.46;
      let y = box.y + Math.max(0, (box.h - nZ * rh) / 2), k = 0;
      bereiche.forEach((b, bi) => {
        const stB = B.plan === 'bereich' ? bi + 1 : 0; if (B.plan === 'bereich') B.schritt(bi + 1, b || B.t('Hebel'));
        if (b) { B.text({ id: 'b:' + bi, x: box.x, y, w: labW + 200, h: rh, text: b, size: lab, weight: 700, color: 'title', va: 'bottom', st: stB, ord: 0, grp: 'b' + bi }); y += rh; }
        it.filter((x) => x.b === b).forEach((x) => {
          const i = it.indexOf(x), st = B.plan === 'einzeln' ? k + 1 : stB, cy = y + rh / 2; if (B.plan === 'einzeln') B.schritt(k + 1, x.h); k++;
          const base = { st, ord: i, grp: 'b' + bi, kat: x.h, tip: GS.tip(x.h, [b, GS.mitEinheit(B.t('{a} bis {b}', { a: fz(x.a), b: fz(x.e) }), ein)]) };
          B.text(Object.assign({}, base, { id: 'h:' + i, x: box.x + 20, y: cy, vAnchor: 'middle', w: labW - 40, text: x.h, size: txt, maxLines: 1, bind: GS.D.cellBind(x.r, B, 'hebel') }));
          B.rect(Object.assign({}, base, { id: 'v:' + i, x: von(xs, 0, x.a).x, y: cy - bh / 2, w: Math.max(1, von(xs, 0, x.a).w), h: bh, fill: 'flaeche', ef: 'wachsen', ori: x.a < 0 ? 'rechts' : 'links' }));
          B.rect(Object.assign({}, base, { id: 's:' + i, x: von(xs, x.a, x.e).x, y: cy - bh / 2, w: Math.max(2, von(xs, x.a, x.e).w), h: bh, fill: 'primary', ef: 'wachsen', ori: 'links', dl: 0.25, bind: GS.D.cellBind(x.r, B, 'bis') }));
          B.text(Object.assign({}, base, { id: 's:' + i + ':t', x: Math.max(xs(x.a), xs(x.e), xn) + 12, y: cy, vAnchor: 'middle', text: B.t('{a} bis {b}', { a: fz(x.a), b: fz(x.e) }), size: lab, dl: 0.4 }));
          y += rh;
        });
      });
      const stG = B.plan === 'einzeln' ? k + 1 : B.plan === 'bereich' ? bereiche.length + 1 : 0; if (B.plan !== 'alles') B.schritt(stG, B.f('gesamtText', B.t('Gesamtpotenzial')));
      const gx = box.x + box.w - totW, gy = box.y + box.h / 2 - 150;
      B.rect({ id: 'g:f', x: gx, y: gy, w: totW, h: 300, fill: 'panel2', rx: 4, st: stG });
      B.text({ id: 'g:t', x: gx + 28, y: gy + 26, w: totW - 56, text: B.f('gesamtText', B.t('Gesamtpotenzial')), size: lab, weight: 700, color: 'muted', st: stG, bind: 'felder.gesamtText' });
      B.text({ id: 'g:v', x: gx + 28, y: gy + 26 + lab * 1.6, w: totW - 56, text: B.t('{a} bis {b}', { a: fz(sumA), b: fz(sumE) }), size: B.fs(56), weight: 700, color: 'primary', maxLines: 1, st: stG, dl: 0.15 });
      B.text({ id: 'g:e', x: gx + 28, y: gy + 26 + lab * 1.6 + B.fs(56) * 1.3, w: totW - 56, text: B.t('{e} jährlich', { e: ein }), size: lab, color: 'text', st: stG, dl: 0.2 });
      const mx = gx + 28, mw = totW - 56, my = gy + 300 - 64, skL = Math.min(0, sumA, sumE), sk = GS.lin(skL, Math.max(0, sumA, sumE) || (skL < 0 ? 0 : 1), mx, mx + mw), s0 = von(sk, 0, sumA), s1 = von(sk, sumA, sumE);
      if (lo < 0) B.line({ id: 'null', x1: xn, y1: box.y + Math.max(0, (box.h - nZ * rh) / 2), x2: xn, y2: y, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      B.rect({ id: 'g:b0', x: s0.x, y: my, w: s0.w, h: 22, fill: 'flaeche', st: stG, dl: 0.3, ef: 'wachsen', ori: 'links' });
      B.rect({ id: 'g:b1', x: s1.x, y: my, w: s1.w, h: 22, fill: 'primary', st: stG, dl: 0.45, ef: 'wachsen', ori: 'links' });
    }
  });

  /* ================================================================ 84 Szenarien als Fächer */
  GS.modul({
    key: 'faecher', gruppe: 'entscheidung', name: 'Szenarien als Fächer mit Bandbreite', symbol: 'kennzahl',
    kurz: 'Verlauf bis heute und Prognose mit Basisszenario und Bandbreite zwischen Risiko- und Chancenszenario.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'basis', label: 'Basis', typ: 'zahl' }, { k: 'hoch', label: 'Chance', typ: 'zahl' }, { k: 'niedrig', label: 'Risiko', typ: 'zahl' }] },
    felder: [F.einheit, F.dec, { k: 'prognoseText', typ: 'text', label: 'Beschriftung Prognose', std: 'Prognose' }, { k: 'null', typ: 'bool', label: 'Achse bei null beginnen', std: false }],
    plaene: [['std', 'Verlauf, Basis, Bandbreite'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Selbst im Risikoszenario wächst das verwaltete Vermögen bis 2030 um ein Fünftel', untertitel: 'Verwaltetes Vermögen in Mrd. Euro, Ist bis 2026 und Szenarien bis 2030', quelle: 'Mittelfristplanung, Beispieldaten', kennzeichnung: 'annahme',
      felder: { einheit: 'Mrd. Euro' },
      daten: { spalten: [{ k: 'x', label: 'Jahr', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'basis', label: 'Basisszenario', typ: 'zahl' }, { k: 'hoch', label: 'Chancenszenario', typ: 'zahl' }, { k: 'niedrig', label: 'Risikoszenario', typ: 'zahl' }],
        zeilen: [['2021', 412, '', '', ''], ['2022', 386, '', '', ''], ['2023', 421, '', '', ''], ['2024', 455, '', '', ''], ['2025', 478, '', '', ''], ['2026', 497, '', '', ''], ['2027', '', 535, 550, 506], ['2028', '', 576, 610, 525], ['2029', '', 610, 668, 560], ['2030', '', 640, 720, 596]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), sp = B.spalten(), lbl = (k, s) => (sp.find((q) => q.k === k) || {}).label || s;
      const v = (r, k) => GS.zahlLesen(r[k]), xs0 = rows.map((r) => String(r.x)), n = rows.length;
      const ist = rows.map((r) => v(r, 'ist')), ba = rows.map((r) => v(r, 'basis')), ho = rows.map((r) => v(r, 'hoch')), ni = rows.map((r) => v(r, 'niedrig'));
      const li = ist.map((x, i) => (x != null ? i : -1)).filter((i) => i >= 0).pop(); if (li == null) return B.warnung('Keine Ist-Werte.');
      [ba, ho, ni].forEach((a) => { a[li] = ist[li]; });
      const all = [].concat(ist, ba, ho, ni).filter((x) => x != null), dec = B.f('dec', '') === '' ? GS.decFor(all) : B.fn('dec', 0);
      let lo = GS.min(all), hi = GS.max(all); if (B.fb('null')) lo = Math.min(0, lo); [lo, hi] = GS.nice(lo, hi, 5);
      const box = B.box, endW = Math.min(box.w * 0.24, GS.max([lbl('basis', B.t('Basis')), lbl('hoch', B.t('Chance')), lbl('niedrig', B.t('Risiko'))].map((t) => GS.textW(t, sm, 400, T))) + 40, 340);
      const tickW = GS.max(GS.ticks(lo, hi, 5).map((t) => GS.textW(GS.fmt(t), sm, 400, T))) + 24, x0 = box.x + tickW, x1 = box.x + box.w - endW, top = box.y + lab * 1.6, bot = box.y + box.h - lab * 1.9;
      const ys = GS.lin(lo, hi, bot, top), xp = (i) => x0 + i * (x1 - x0) / Math.max(1, n - 1);
      GS.wertAchse(B, ys, x0 - 10, GS.ticks(lo, hi, 5), {});
      B.line({ id: 'basis', x1: x0 - 10, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      xs0.forEach((x, i) => B.text({ id: 'xl:' + i, x: xp(i), y: bot + 12, anchor: 'middle', text: x, size: lab, color: i > li ? 'muted' : 'text', st: 0, dim: false, role: 'achse', bind: GS.D.cellBind(rows[i], B, 'x') }));
      const s1 = 0, s2 = B.plan === 'std' ? 1 : 0, s3 = B.plan === 'std' ? 2 : 0;
      if (B.plan === 'std') { B.schritt(0, B.t('Verlauf bis heute')); B.schritt(1, lbl('basis', B.t('Basisszenario'))); B.schritt(2, B.t('Bandbreite')); }
      B.rect({ id: 'prog', x: xp(li), y: top - lab * 1.5, w: x1 - xp(li), h: bot - top + lab * 1.5, fill: 'panel3', st: s2, dim: false, ord: -1 });
      B.text({ id: 'prog:t', x: xp(li) + 14, y: top - lab * 1.4, text: B.f('prognoseText', B.t('Prognose')), size: sm, weight: 700, color: 'muted', st: s2, dim: false, bind: 'felder.prognoseText' });
      const idx = (a) => a.map((x, i) => (x != null && i >= li ? i : -1)).filter((i) => i >= 0);
      const ih = idx(ho), inn = idx(ni);
      if (ih.length > 1 && inn.length > 1) B.poly({ id: 'band', pts: ih.map((i) => [xp(i), ys(ho[i])]).concat(inn.slice().reverse().map((i) => [xp(i), ys(ni[i])])), fill: 'flaeche', stroke: null, st: s3, ef: 'aufdecken', ori: 'links', grp: 'band' });
      [['hoch', ho, 'lineStrong'], ['niedrig', ni, 'lineStrong']].forEach(([k, a, c]) => { const ii = idx(a); if (ii.length > 1) B.poly({ id: 'l:' + k, pts: ii.map((i) => [xp(i), ys(a[i])]), stroke: c, sw: 2, dash: 'fein', st: s3, ef: 'zeichnen', grp: 'band' }); });
      const ib = idx(ba); if (ib.length > 1) B.poly({ id: 'l:basis', pts: ib.map((i) => [xp(i), ys(ba[i])]), stroke: 'primary', sw: 5, dash: 'dash', st: s2, ef: 'zeichnen', grp: 'basis' });
      const ii0 = ist.map((x, i) => (x != null ? i : -1)).filter((i) => i >= 0);
      B.poly({ id: 'l:ist', pts: ii0.map((i) => [xp(i), ys(ist[i])]), stroke: 'primary', sw: 5, st: s1, ef: 'zeichnen', cap: 'round', grp: 'ist', tip: GS.tip(lbl('ist', B.t('Ist')), ii0.map((i) => xs0[i] + ': ' + GS.mitEinheit(GS.fmt(ist[i], dec), ein))) });
      B.circle({ id: 'heute', cx: xp(li), cy: ys(ist[li]), r: 9, fill: 'primary', stroke: 'bg', sw: 3, st: s1, dl: 0.8, ef: 'wachsen', wvon: 0 });
      B.text({ id: 'heute:t', x: xp(li) - 12, y: ys(ist[li]) - lab * 1.5, anchor: 'end', text: GS.mitEinheit(GS.fmt(ist[li], dec), ein), size: lab, weight: 700, st: s1, dl: 0.9 });
      const ends = [];
      [['basis', ba, 'primary', 700, s2], ['hoch', ho, 'text', 400, s3], ['niedrig', ni, 'text', 400, s3]].forEach(([k, a, c, w, st]) => { const ii = idx(a); if (ii.length > 1) { const L = ii[ii.length - 1]; ends.push({ k, y: ys(a[L]), h: sm * 2.6, txt: GS.mitEinheit(GS.fmt(a[L], dec), ein), name: lbl(k, k), c, w, st, cx: xp(L), cy: ys(a[L]) }); } });
      GS.entzerren(ends, top, bot);
      ends.forEach((e) => { B.circle({ id: 'end:' + e.k, cx: e.cx, cy: e.cy, r: 7, fill: e.k === 'basis' ? 'primary' : 'lineStrong', st: e.st, dl: 0.8, ef: 'wachsen', wvon: 0 }); B.text({ id: 'end:' + e.k + ':v', x: x1 + 16, y: e.y - sm * 1.25, text: e.txt, size: sm, weight: 700, color: e.c, st: e.st, dl: 0.85 }); B.text({ id: 'end:' + e.k + ':n', x: x1 + 16, y: e.y, w: endW - 16, text: e.name, size: sm, color: 'muted', maxLines: 1, st: e.st, dl: 0.9 }); });
    }
  });

  /* ================================================================ 85 Stakeholderlandkarte */
  const HALTUNG = [['unterstuetzend', 'unterstützend'], ['neutral', 'neutral'], ['kritisch', 'kritisch']];
  GS.modul({
    key: 'stakeholder', gruppe: 'entscheidung', name: 'Stakeholderlandkarte nach Einfluss und Haltung', symbol: 'gruppe',
    kurz: 'Beteiligte in Sektoren je Gruppe; je näher an der Mitte, desto größer der Einfluss; Haltung als Form und Farbe.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'einfluss', label: 'Einfluss (0 bis 100)', typ: 'zahl' }, { k: 'haltung', label: 'Haltung', typ: 'auswahl', opt: HALTUNG }], pflicht: ['einfluss'] },
    felder: [{ k: 'ringe', typ: 'strs', label: 'Ringe von innen nach außen (; getrennt)', std: 'entscheidet;gestaltet mit;betroffen' }],
    plaene: [['gruppe', 'Gruppe für Gruppe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die kritischen Stimmen sitzen nah an der Entscheidung und brauchen zuerst Aufmerksamkeit', untertitel: 'Beteiligte am Programm KI-Steuerung nach Einfluss und Haltung, Einschätzung Oktober 2026', quelle: 'Programmleitung, Beispiel', kennzeichnung: 'einordnung',
      daten: { spalten: [{ k: 'name', label: 'Beteiligte', typ: 'text' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'einfluss', label: 'Einfluss', typ: 'zahl' }, { k: 'haltung', label: 'Haltung', typ: 'auswahl' }],
        zeilen: [['Vorstand IT', 'Leitung', 92, 'unterstuetzend'], ['Vorstand Vertrieb', 'Leitung', 85, 'kritisch'], ['Betriebsrat', 'Mitbestimmung', 78, 'kritisch'], ['Datenschutz', 'Kontrolle', 70, 'neutral'], ['Revision', 'Kontrolle', 64, 'neutral'], ['Fachbereich Vertrieb', 'Fachbereiche', 52, 'unterstuetzend'], ['Portfoliomanagement', 'Fachbereiche', 40, 'neutral'], ['IT-Betrieb', 'Fachbereiche', 46, 'unterstuetzend'], ['Mitarbeitende', 'Mitbestimmung', 22, 'neutral'], ['Aufsicht', 'Kontrolle', 88, 'neutral']] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), ringe = GS.strs(B.f('ringe', B.t('entscheidet;gestaltet mit;betroffen'))), weitere = B.t('Weitere');
      const grp = []; rows.forEach((r) => { const gname = String(r.gruppe || weitere); if (!grp.includes(gname)) grp.push(gname); });
      const legW = Math.min(380, box.w * 0.24), R = Math.min((box.w - legW - 80) / 2, box.h / 2 - lab * 1.2), cx = box.x + (box.w - legW) / 2, cy = box.y + box.h / 2, nR = Math.max(1, ringe.length);
      GS.range(nR).forEach((i) => { const rr = R * (i + 1) / nR; B.circle({ id: 'ring:' + i, cx, cy, r: rr, fill: i === 0 ? 'panel2' : null, stroke: 'line', sw: 2, st: 0, dim: false, ord: -i, role: 'raster' }); B.text({ id: 'ring:' + i + ':t', x: cx + 8, y: cy - rr + 4, text: ringe[i] || '', size: sm, color: 'muted', st: 0, dim: false, role: 'raster' }); });
      GS.D.meldeSkala(B, rows, ['einfluss'], 0, 100);
      const sek = 360 / grp.length, rad = (q) => (q - 90) * Math.PI / 180, belegt = [], marken = [];
      grp.forEach((gname, gi) => {
        const a0 = gi * sek, st = B.plan === 'gruppe' ? gi + 1 : 0; if (B.plan === 'gruppe') B.schritt(gi + 1, gname);
        B.line({ id: 'sek:' + gi, x1: cx, y1: cy, x2: cx + R * Math.cos(rad(a0)), y2: cy + R * Math.sin(rad(a0)), stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster' });
        const am = rad(a0 + sek / 2), lx = cx + (R + 18) * Math.cos(am), ly = cy + (R + 18) * Math.sin(am), rechts = Math.cos(am) > 0.2, links = Math.cos(am) < -0.2;
        const gt = B.text({ id: 'g:' + gi, x: lx, y: ly + (Math.sin(am) > 0.5 ? 0 : Math.sin(am) < -0.5 ? -lab * 1.25 : -lab * 0.6), anchor: rechts ? null : links ? 'end' : 'middle', text: gname, size: lab, weight: 700, color: 'title', st, grp: gname });
        belegt.push({ x: gt.x, y: gt.y, w: gt.w, h: gt.h });
        const mitglieder = rows.filter((r) => String(r.gruppe || weitere) === gname).sort((p, q) => GS.num(q.einfluss) - GS.num(p.einfluss));
        mitglieder.forEach((r, k) => {
          const ein = GS.clamp(GS.num(r.einfluss), 0, 100), rr = R * (0.2 + 0.74 * (1 - ein / 100)), ang = rad(a0 + sek * (k + 1) / (mitglieder.length + 1));
          marken.push({ r, gname, st, k, px: cx + rr * Math.cos(ang), py: cy + rr * Math.sin(ang), ang, ein });
        });
      });
      const s0 = 13;
      marken.forEach((m) => belegt.push({ x: m.px - s0 - 2, y: m.py - s0 - 2, w: 2 * s0 + 4, h: 2 * s0 + 4 }));
      GS.range(nR).forEach((i) => { const rr = R * (i + 1) / nR; belegt.push({ x: cx + 6, y: cy - rr + 2, w: GS.textW(ringe[i] || '', sm, 400, T) + 4, h: sm * 1.3 }); });
      marken.forEach((m) => {
        const { r, gname, st, k, px, py, ang, ein } = m, h = String(r.haltung || 'neutral'), name = String(r.name);
        const base = { st, ord: k, grp: gname, kat: h, tip: GS.tip(name, [gname, B.t('Einfluss: {v}', { v: GS.fmt(ein) }), B.t('Haltung: {h}', { h: B.t((HALTUNG.find((x) => x[0] === h) || [0, h])[1]) })]), bind: GS.D.cellBind(r, B, 'name') };
        if (h === 'unterstuetzend') B.circle(Object.assign({}, base, { id: 'p:' + r._i, cx: px, cy: py, r: s0, fill: 'pos', ef: 'wachsen', wvon: 0 }));
        else if (h === 'kritisch') B.rect(Object.assign({}, base, { id: 'p:' + r._i, x: px - s0, y: py - s0, w: 2 * s0, h: 2 * s0, fill: 'neg', ef: 'wachsen', wvon: 0 }));
        else B.poly(Object.assign({}, base, { id: 'p:' + r._i, pts: [[px, py - s0 * 1.25], [px + s0 * 1.25, py], [px, py + s0 * 1.25], [px - s0 * 1.25, py]], closed: true, fill: 'lineStrong', ef: 'wachsen', wvon: 0 }));
        const tw = GS.textW(name, sm, 400, T) + 2, th = sm * 1.3, re = Math.cos(ang) >= 0;
        const b = S.platziere(belegt, S.umMarke(px, py, s0, tw, th, re ? ['r', 'ro', 'ru', 'l', 'o', 'u'] : ['l', 'lo', 'lu', 'r', 'o', 'u']));
        B.text(Object.assign({}, base, { id: 'p:' + r._i + ':t', x: b.x, y: b.y, w: tw, h: th, text: name, size: sm, color: 'text', va: 'middle', dl: 0.15 }));
      });
      const lx = box.x + box.w - legW + 30; let ly = box.y + box.h / 2 - 80;
      B.text({ id: 'leg:t', x: lx, y: ly - lab * 1.8, text: B.t('Haltung'), size: lab, weight: 700, color: 'muted', st: 0, dim: false, role: 'legende' });
      HALTUNG.forEach(([k, t], i) => { const s = 13, y = ly + i * 52, px = lx + s;
        if (k === 'unterstuetzend') B.circle({ id: 'leg:' + k, cx: px, cy: y, r: s, fill: 'pos', st: 0, dim: false, role: 'legende' });
        else if (k === 'kritisch') B.rect({ id: 'leg:' + k, x: px - s, y: y - s, w: 2 * s, h: 2 * s, fill: 'neg', st: 0, dim: false, role: 'legende' });
        else B.poly({ id: 'leg:' + k, pts: [[px, y - s * 1.25], [px + s * 1.25, y], [px, y + s * 1.25], [px - s * 1.25, y]], closed: true, fill: 'lineStrong', st: 0, dim: false, role: 'legende' });
        B.text({ id: 'leg:' + k + ':t', x: lx + 2 * s + 14, y, vAnchor: 'middle', text: B.t(t), size: lab, st: 0, dim: false, role: 'legende' }); });
      B.text({ id: 'leg:e', x: lx, y: ly + 3 * 52, w: legW - 40, text: B.t('Je näher an der Mitte, desto größer der Einfluss.'), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 86 Marktgröße */
  GS.modul({
    key: 'marktgroesse', gruppe: 'anteile', name: 'Marktgröße (gesamt, adressierbar, erreichbar)', symbol: 'ziel',
    kurz: 'Ineinanderliegende Kreise vom Gesamtmarkt bis zum realistisch erreichbaren Anteil, flächentreu, mit Erläuterung.',
    felder: [{ k: 'ebenen', typ: 'liste', label: 'Ebenen von außen nach innen', sub: [{ k: 'titel', typ: 'text', label: 'Ebene' }, { k: 'wert', typ: 'zahl', label: 'Wert' }, { k: 'text', typ: 'text', label: 'Abgrenzung' }] }, F.einheit, F.dec],
    plaene: [['einzeln', 'Von außen nach innen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Erreichbar sind 1,4 Mrd. Euro Fondsvolumen jährlich, ein Achtel des adressierbaren Markts', untertitel: 'Marktpotenzial für digitale Fondssparpläne in Deutschland, Mrd. Euro neue Mittel je Jahr', quelle: 'Marktstudie, Beispieldaten', kennzeichnung: 'annahme',
      felder: { einheit: 'Mrd. Euro', dec: 1, ebenen: [{ titel: 'Gesamtmarkt', wert: 38, text: 'Neue Mittel in Fondssparplänen insgesamt' }, { titel: 'Adressierbarer Markt', wert: 11.2, text: 'Sparpläne, die digital abgeschlossen werden' }, { titel: 'Erreichbarer Markt', wert: 1.4, text: 'Über Partnerbanken und eigene App bis 2029' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, eb = B.liste('ebenen'); if (!eb.length) return B.warnung('Keine Ebenen.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), dec = B.f('dec', '') === '' ? GS.decFor(eb.map((e) => GS.num(e.wert))) : B.fn('dec', 1);
      const vmax = Math.max(1e-9, GS.num(eb[0].wert)), R = Math.min(box.h / 2 - 4, box.w * 0.28), cx = box.x + R + 10, bot = box.y + box.h / 2 + R;
      const fills = [T.c.panel2, T.c.flaeche, T.seq[2], T.c.primary, T.c.primaryDark], lx = box.x + 2 * R + 140;
      const n = eb.length, tz = eb.map((e, i) => Math.max(0, R * Math.sqrt(GS.num(e.wert) / vmax)));
      const lyAll = eb.map((e, i) => bot - 2 * tz[i]);
      const slots = eb.map((e, i) => ({ y: box.y + (i + 0.5) * box.h / n, h: box.h / n }));
      eb.forEach((e, i) => {
        const r = tz[i], cyy = bot - r, st = B.plan === 'einzeln' ? i : 0, fill = i === n - 1 ? T.c.primary : i === 0 ? T.c.panel2 : T.seq[Math.min(3, 1 + Math.round((i - 1) * 2 / Math.max(1, n - 2)))];
        if (B.plan === 'einzeln') B.schritt(i, e.titel);
        const base = { st, ord: 0, grp: 'e' + i, tip: GS.tip(e.titel, [GS.mitEinheit(GS.fmt(GS.num(e.wert), dec), ein), e.text, i ? B.t('{p} der vorigen Ebene', { p: GS.fmt(GS.num(e.wert) / Math.max(1e-9, GS.num(eb[i - 1].wert)) * 100, 0) + GS.einheitSuffix('%') }) : null]) };
        B.circle(Object.assign({}, base, { id: 'k:' + i, cx, cy: cyy, r, fill, stroke: i === 0 ? 'line' : 'bg', sw: 2, ef: 'wachsen', ori: 'unten', ankerY: bot }));
        const ty = slots[i].y, yy = lyAll[i] + 2;
        B.poly(Object.assign({}, base, { id: 'k:' + i + ':l', pts: [[cx, yy], [cx + R + 60, yy], [cx + R + 60, ty], [lx - 16, ty]], stroke: 'lineStrong', sw: 1.5, role: 'connector', ef: 'zeichnen', dl: 0.3 }));
        B.circle(Object.assign({}, base, { id: 'k:' + i + ':p', cx, cy: yy, r: 5, fill: 'text', dl: 0.25, ef: 'wachsen', wvon: 0 }));
        const v = B.text(Object.assign({}, base, { id: 'k:' + i + ':v', x: lx, y: ty - B.fs(44) * 0.9, text: GS.mitEinheit(GS.fmt(GS.num(e.wert), dec), ein), size: B.fs(44), weight: 700, color: i === n - 1 ? 'primary' : 'title', dl: 0.35, ef: 'zaehlen', zahl: GS.D.zahl(GS.num(e.wert), dec, ein), bind: 'felder.ebenen.' + i + '.wert' }));
        const t = B.text(Object.assign({}, base, { id: 'k:' + i + ':t', x: lx, y: v.y + v.h, w: box.x + box.w - lx, text: e.titel || '', size: lab, weight: 700, maxLines: 1, dl: 0.4, bind: 'felder.ebenen.' + i + '.titel' }));
        if (e.text) B.text(Object.assign({}, base, { id: 'k:' + i + ':x', x: lx, y: t.y + t.h + 2, w: box.x + box.w - lx, text: e.text, size: sm, color: 'muted', maxLines: 2, dl: 0.45, bind: 'felder.ebenen.' + i + '.text' }));
      });
    }
  });
})();
