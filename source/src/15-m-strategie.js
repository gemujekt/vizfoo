/* vizfoo · Module: Strategie, Argumentation und Entscheidung (24)
   Beraterfolien nach dem Pyramidenprinzip, Bewertungs- und Entscheidungsvorlagen, Rahmenwerke und Planungsdarstellungen. */
'use strict';

(() => {
  const S = GS.S = {};
  const ja = (v) => v === true || v === 'true' || v === 'ja' || v === 1 || v === '1';
  S.ja = ja;
  /* Nummer im Quadrat */
  S.nummer = (B, id, x, y, n, base, opt) => {
    opt = opt || {}; const s = opt.s || 44, T = B.T, f = opt.fill || 'primary';
    B.rect(Object.assign({}, base, { id: id + ':n', x, y, w: s, h: s, fill: f, rx: 3, ef: 'wachsen', ori: 'mitte', wvon: 0.6 }));
    B.text(Object.assign({}, base, { id: id + ':nt', x, y, w: s, h: s, text: String(n), size: opt.size || B.fs('label'), weight: 700, color: GS.auf(GS.farbe(T, f), T), align: 'center', va: 'middle', dl: 0.1 }));
  };
  /* Kopfzeile einer Spalte mit Linie */
  S.kopf = (B, id, x, y, w, text, base, opt) => {
    opt = opt || {};
    const t = B.text(Object.assign({}, base, { id, x, y, w, text, size: opt.size || B.fs('label'), weight: 700, color: opt.color || 'title', maxLines: opt.maxLines || 2, align: opt.align || 'left', bind: opt.bind }));
    B.line(Object.assign({}, base, { id: id + ':l', x1: x, y1: t.y + t.h + 8, x2: x + w, y2: t.y + t.h + 8, stroke: opt.linie || 'primary', sw: 2, ef: 'aufdecken', ori: 'links', role: 'tabelle' }));
    return t.y + t.h + 8;
  };
  /* Aufzählung als ein Textfeld mit Punkten */
  S.punkte = (liste) => GS.strs(liste).map((x) => '•  ' + x).join('\n');
  /* Intensität als fünf Felder plus Wort: nie nur Farbe */
  S.STAERKE = ['sehr gering', 'gering', 'mittel', 'hoch', 'sehr hoch'];
  S.skala5 = (B, id, x, y, v, base, opt) => {
    opt = opt || {}; const s = opt.s || 18, gap = 5, n = GS.clamp(Math.round(GS.num(v)), 0, 5);
    GS.range(5).forEach((i) => B.rect(Object.assign({}, base, { id: id + ':' + i, x: x + i * (s + gap), y, w: s, h: s, rx: 2, fill: i < n ? (opt.fill || 'primary') : null, stroke: i < n ? null : 'lineStrong', sw: i < n ? 0 : 1.5, ord: (base.ord || 0) + i * 0.01, dl: (base.dl || 0) + 0.05 * i, ef: 'wachsen', ori: 'mitte', wvon: 0.3 })));
    if (opt.wort !== false && n > 0) B.text(Object.assign({}, base, { id: id + ':w', x: x + 5 * (s + gap) + 8, y: y + s / 2, vAnchor: 'middle', text: B.t(S.STAERKE[n - 1]), size: B.fs('klein'), color: 'muted', dl: (base.dl || 0) + 0.3 }));
    return 5 * (s + gap) + (opt.wort !== false ? 8 + GS.textW(B.t('sehr hoch'), B.fs('klein'), 400, B.T) : 0);
  };
  /* Beschriftungen ohne Überlappung platzieren: erster freier Kandidat */
  S.frei = (belegt, b) => !belegt.some((p) => !(b.x >= p.x + p.w || b.x + b.w <= p.x || b.y >= p.y + p.h || b.y + b.h <= p.y));
  S.platziere = (belegt, kandidaten, bereich) => { const ok = (b) => !bereich || (b.x >= bereich.x && b.y >= bereich.y && b.x + b.w <= bereich.x + bereich.w && b.y + b.h <= bereich.y + bereich.h); const k = kandidaten.find((b) => ok(b) && S.frei(belegt, b)) || kandidaten.find(ok) || kandidaten[0]; belegt.push(k); return k; };
  S.umMarke = (px, py, r, w, h, zuerst) => { const c = { r: { x: px + r + 10, y: py - h / 2, w, h }, l: { x: px - r - 10 - w, y: py - h / 2, w, h }, o: { x: px - w / 2, y: py - r - 6 - h, w, h }, u: { x: px - w / 2, y: py + r + 6, w, h }, ro: { x: px + r * 0.7 + 6, y: py - r - h + 4, w, h }, lo: { x: px - r * 0.7 - 6 - w, y: py - r - h + 4, w, h }, ru: { x: px + r * 0.7 + 6, y: py + r - 4, w, h }, lu: { x: px - r * 0.7 - 6 - w, y: py + r - 4, w, h } }; return (zuerst || ['r', 'l', 'o', 'u', 'ro', 'lo', 'ru', 'lu']).concat(['r', 'l', 'o', 'u', 'ro', 'lo', 'ru', 'lu']).map((k) => c[k]); };
  /* Pfeilform (Chevron) als Polygon */
  S.chevron = (x, y, w, h, spitze, erster) => {
    const t = Math.min(spitze, w * 0.3);
    return erster ? [[x, y], [x + w - t, y], [x + w, y + h / 2], [x + w - t, y + h], [x, y + h]] : [[x, y], [x + w - t, y], [x + w, y + h / 2], [x + w - t, y + h], [x, y + h], [x + t, y + h / 2]];
  };
  /* Zeitachse der Planung: Beginn direkt, Ende ganzzahlig = Ende des Abschnitts, mit Nachkommastellen = Lage im Abschnitt */
  S.beginn = (p) => GS.num(p.von) || 1;
  S.ende = (p) => { const b = p.bis === '' || p.bis == null ? S.beginn(p) : GS.num(p.bis); return Math.abs(b - Math.round(b)) < 1e-9 ? Math.round(b) + 1 : b; };
  /* Harvey Ball: Ring und Sektor */
  S.harvey = (B, id, cx, cy, r, v, max, base) => {
    const f = GS.clamp(GS.num(v) / (max || 4), 0, 1), T = B.T;
    B.circle(Object.assign({}, base, { id: id + ':r', cx, cy, r, fill: 'bg', stroke: 'primary', sw: 2.5, ef: 'wachsen', wvon: 0.2 }));
    if (f >= 0.999) B.circle(Object.assign({}, base, { id: id + ':f', cx, cy, r: r - 0.5, fill: 'primary', ef: 'einblenden', dl: (base.dl || 0) + 0.15 }));
    else if (f > 0.001) B.path(Object.assign({}, base, { id: id + ':f', segs: GS.P.sektor(cx, cy, r - 0.5, 0, 0, 360 * f), fill: T.c.primary, ef: 'einblenden', dl: (base.dl || 0) + 0.15 }));
  };
  /* Bus-Verbinder: von einer Quelle über eine gemeinsame Schiene zu mehreren Zielen (rechtwinklig) */
  S.busNachUnten = (B, id, x0, y0, ziele, yBus, base, opt) => {
    opt = opt || {};
    B.line(Object.assign({}, base, { id: id + ':s', x1: x0, y1: y0, x2: x0, y2: yBus, stroke: 'lineStrong', sw: 2, role: 'connector', ef: 'zeichnen' }));
    if (ziele.length > 1) B.line(Object.assign({}, base, { id: id + ':b', x1: GS.min(ziele.map((z) => z[0])), y1: yBus, x2: GS.max(ziele.map((z) => z[0])), y2: yBus, stroke: 'lineStrong', sw: 2, role: 'connector', ef: 'aufdecken', ori: 'links' }));
    ziele.forEach((z, i) => B.line(Object.assign({}, base, opt.base ? opt.base(i) : {}, { id: id + ':z' + i, x1: z[0], y1: yBus, x2: z[0], y2: z[1], stroke: 'lineStrong', sw: 2, arrow: opt.pfeil === false ? null : 'end', role: 'connector', ef: 'zeichnen' })));
  };

  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  const D = () => GS.D;

  /* ================================================================ 63 Kernbotschaft (Pyramide) */
  GS.modul({
    key: 'kernbotschaft', gruppe: 'strategie', name: 'Kernbotschaft mit Begründung (Pyramide)', symbol: 'merksatz',
    kurz: 'Eine Kernaussage, darunter zwei bis vier tragende Argumente mit Beleg und eine Folgerung: Aufbau nach dem Pyramidenprinzip.',
    felder: [{ k: 'kernaussage', typ: 'area', label: 'Kernaussage', std: '' },
      { k: 'argumente', typ: 'liste', label: 'Argumente', sub: [{ k: 'titel', typ: 'text', label: 'Argument als Satz' }, { k: 'text', typ: 'area', label: 'Begründung' }, { k: 'beleg', typ: 'text', label: 'Beleg oder Kennzahl' }] },
      { k: 'folgerung', typ: 'area', label: 'Folgerung oder Empfehlung', std: '' }, { k: 'folgerungTitel', typ: 'text', label: 'Beschriftung der Folgerung', std: 'Daraus folgt' }],
    plaene: [['std', 'Kernaussage, dann je Argument'], ['induktiv', 'Argumente zuerst, Kernaussage zuletzt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Sicherheitsprogramm 2027 sollte die Identität vor dem Netz priorisieren', untertitel: 'Empfehlung an den Vorstand in drei Argumenten', quelle: 'Lagebild und Programmplanung, Beispiel', kennzeichnung: 'vorschlag',
      felder: { kernaussage: 'Wir senken das Restrisiko am stärksten, wenn wir 2027 zuerst Identitäten härten und erst danach das Netz neu segmentieren.',
        argumente: [
          { titel: 'Angreifer kommen über Identitäten', text: 'Sieben von zehn Vorfällen begannen mit gestohlenen Zugangsdaten oder Phishing; das Netz war selten der Einstieg.', beleg: '72 % der Vorfälle 2026' },
          { titel: 'Die Wirkung tritt schneller ein', text: 'Phishing-resistente Anmeldung ist in sechs Monaten flächendeckend möglich; die Segmentierung braucht zwei Jahre.', beleg: '6 statt 24 Monate' },
          { titel: 'Die Aufsicht erwartet es', text: 'Die interne Vorgabe und die Prüfungsfeststellungen 2026 verlangen starke Authentisierung für privilegierte Zugänge.', beleg: '2 offene Feststellungen' }],
        folgerung: 'Budget 2027 zu 60 % für Identität und Zugriff, Segmentierung als zweite Welle ab 2028 einplanen.' }
    },
    build(g, B) {
      const T = B.T, box = B.box, ar = B.liste('argumente'), n = Math.max(1, ar.length);
      const txt = B.fs('text'), lab = B.fs('label'), sm = B.fs('klein'), kern = B.f('kernaussage', ''), folg = B.f('folgerung', '');
      const ind = B.plan === 'induktiv', alles = B.plan === 'alles';
      const stKern = alles ? 0 : ind ? n : 0, stArg = (i) => (alles ? 0 : ind ? i : i + 1), stFolg = alles ? 0 : n + 1;
      if (!alles) { if (!ind) B.schritt(0, B.t('Kernaussage')); ar.forEach((a, i) => B.schritt(stArg(i), a.titel || B.t('Argument {n}', { n: i + 1 }))); if (ind) B.schritt(n, B.t('Kernaussage')); if (folg) B.schritt(n + 1, B.f('folgerungTitel', B.t('Daraus folgt'))); }
      const kSize = B.fs(36);
      const kernH = kern ? Math.min(box.h * 0.26, B.mass(kern, kSize, 700, box.w - 64).h + 48) : 0;
      const folgH = folg ? Math.min(box.h * 0.2, B.mass(folg, txt, 400, box.w - 300).h + 40) : 0;
      const busH = 70, colTop = box.y + kernH + (kern ? busH : 0), colBot = box.y + box.h - (folg ? folgH + 28 : 0);
      if (kern) {
        B.rect({ id: 'kern:f', x: box.x, y: box.y, w: box.w, h: kernH, fill: 'primary', rx: 4, st: stKern, ord: 0, ef: 'aufdecken', ori: 'links' });
        B.text({ id: 'kern', x: box.x + 32, y: box.y, w: box.w - 64, h: kernH, text: kern, size: kSize, weight: 700, color: T.c.onPrimary, va: 'middle', st: stKern, ord: 1, dl: 0.2, bind: 'felder.kernaussage' });
      }
      const gap = 36, cw = (box.w - gap * (n - 1)) / n;
      if (kern && ar.length) S.busNachUnten(B, 'bus', box.x + box.w / 2, box.y + kernH, ar.map((a, i) => [box.x + i * (cw + gap) + cw / 2, colTop]), box.y + kernH + busH / 2, { st: ind ? n : 1, ord: 2, dim: false }, { base: (i) => ({ st: ind ? n : stArg(i) }) });
      ar.forEach((a, i) => {
        const x = box.x + i * (cw + gap), st = stArg(i), base = { st, ord: 0, grp: 'arg' + i, tip: GS.tip(a.titel, [a.beleg]) };
        B.rect(Object.assign({}, base, { id: 'arg:' + i + ':f', x, y: colTop, w: cw, h: colBot - colTop, fill: 'panel3', rx: 4 }));
        S.nummer(B, 'arg:' + i, x + 24, colTop + 24, i + 1, Object.assign({}, base, { ord: 1 }));
        const t = B.text(Object.assign({}, base, { id: 'arg:' + i + ':t', x: x + 84, y: colTop + 22, w: cw - 108, text: a.titel || '', size: txt, weight: 700, color: 'title', maxLines: 3, ord: 2, bind: 'felder.argumente.' + i + '.titel' }));
        const y1 = Math.max(colTop + 24 + 44, t.y + t.h) + 18;
        const belegH = a.beleg ? lab * 1.3 + 36 : 0;
        if (a.text) B.text(Object.assign({}, base, { id: 'arg:' + i + ':x', x: x + 24, y: y1, w: cw - 48, h: colBot - y1 - belegH - 16, text: a.text, size: txt, min: lab, ord: 3, bind: 'felder.argumente.' + i + '.text' }));
        if (a.beleg) {
          B.line(Object.assign({}, base, { id: 'arg:' + i + ':bl', x1: x + 24, y1: colBot - belegH, x2: x + cw - 24, y2: colBot - belegH, stroke: 'line', sw: 2, ord: 4 }));
          B.text(Object.assign({}, base, { id: 'arg:' + i + ':b', x: x + 24, y: colBot - belegH + 14, w: cw - 48, text: a.beleg, size: lab, weight: 700, color: 'primary', maxLines: 1, ord: 4, bind: 'felder.argumente.' + i + '.beleg' }));
        }
      });
      if (folg) {
        const y = colBot + 28, bs = { st: stFolg, ord: 0 };
        B.rect(Object.assign({}, bs, { id: 'folg:f', x: box.x, y, w: box.w, h: folgH, fill: 'panel2', stroke: 'accent', sw: 2, rx: 4 }));
        B.text(Object.assign({}, bs, { id: 'folg:t', x: box.x + 32, y, w: 230, h: folgH, text: B.f('folgerungTitel', B.t('Daraus folgt')), size: txt, weight: 700, color: 'title', va: 'middle', bind: 'felder.folgerungTitel' }));
        B.text(Object.assign({}, bs, { id: 'folg', x: box.x + 280, y, w: box.w - 310, h: folgH, text: folg, size: txt, va: 'middle', dl: 0.15, bind: 'felder.folgerung' }));
      }
    }
  });

  /* ================================================================ 64 Storyline SCQA */
  GS.modul({
    key: 'scqa', gruppe: 'strategie', name: 'Storyline (Situation, Komplikation, Frage, Antwort)', symbol: 'strategie',
    kurz: 'Die Argumentationslinie einer Vorlage in vier Bausteinen; die Antwort ist hervorgehoben.',
    felder: [{ k: 'situation', typ: 'area', label: 'Situation', std: '' }, { k: 'komplikation', typ: 'area', label: 'Komplikation', std: '' }, { k: 'frage', typ: 'area', label: 'Frage', std: '' }, { k: 'antwort', typ: 'area', label: 'Antwort', std: '' },
      { k: 'beschriftungen', typ: 'strs', label: 'Beschriftungen (; getrennt)', std: 'Situation;Komplikation;Frage;Antwort' }],
    plaene: [['einzeln', 'Baustein für Baustein'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ohne Inventar der KI-Agenten können wir die neuen Aufsichtsfragen nicht beantworten', untertitel: 'Argumentationslinie der Vorstandsvorlage KI-Steuerung', quelle: 'Vorstandsvorlage, Beispielinhalte', kennzeichnung: 'vorschlag',
      felder: { situation: 'Fachbereiche setzen seit 2025 KI-Assistenten und erste Agenten ein. Die Nutzung wächst monatlich um rund 15 %.', komplikation: 'Agenten handeln mit eigenen Berechtigungen. Niemand kann heute sagen, welche Agenten auf Kundendaten zugreifen.', frage: 'Wie stellen wir bis zur nächsten Prüfung nachweisbar fest, welche Agenten mit welchen Rechten laufen?', antwort: 'Ein zentrales Agenten-Inventar mit Eigentümer, Zweck und Berechtigungen, verbindlich für jeden produktiven Agenten ab dem ersten Quartal 2027.' }
    },
    build(g, B) {
      const T = B.T, box = B.box, txt = B.fs('text'), lab = B.fs('label');
      const namen = GS.strs(B.f('beschriftungen', B.t('Situation;Komplikation;Frage;Antwort')));
      const teile = ['situation', 'komplikation', 'frage', 'antwort'].map((k, i) => ({ k, name: namen[i] || k, text: B.f(k, '') }));
      const gap = 14, cw = (box.w - gap * 3) / 4, ch = Math.min(110, box.h * 0.18), spitze = 34;
      teile.forEach((t, i) => {
        const x = box.x + i * (cw + gap), st = B.plan === 'einzeln' ? i : 0, antwort = i === 3; if (B.plan === 'einzeln') B.schritt(i, t.name);
        const base = { st, ord: 0, grp: t.k };
        const fill = antwort ? 'primary' : 'panel2';
        B.poly(Object.assign({}, base, { id: 'ch:' + i, pts: S.chevron(x, box.y, cw + (i < 3 ? gap * 0.6 : 0), ch, spitze, i === 0), closed: true, fill, stroke: null, ef: 'aufdecken', ori: 'links' }));
        B.text(Object.assign({}, base, { id: 'ch:' + i + ':t', x: x + (i ? spitze + 10 : 28), y: box.y, w: cw - spitze - (i ? 40 : 30), h: ch, text: t.name, size: B.fs(30), weight: 700, color: antwort ? T.c.onPrimary : 'title', va: 'middle', dl: 0.15, maxLines: 2 }));
        const ty = box.y + ch + 32, th = box.y + box.h - ty, ah = Math.min(th, B.mass(t.text || ' ', txt, 700, cw - 48).h + 48);
        if (antwort) B.rect(Object.assign({}, base, { id: 'aw:f', x, y: ty - 12, w: cw, h: ah + 12, fill: 'panel2', rx: 4, ord: 1 }));
        B.text(Object.assign({}, base, { id: 'tx:' + i, x: x + (antwort ? 24 : 6), y: ty + (antwort ? 12 : 0), w: cw - (antwort ? 48 : 18), h: antwort ? ah - 24 : th, text: t.text, size: txt, weight: antwort ? 700 : 400, color: antwort ? 'title' : 'text', ord: 2, dl: 0.25, bind: 'felder.' + t.k }));
      });
    }
  });

  /* ================================================================ 65 Management Summary */
  GS.modul({
    key: 'zusammenfassung', gruppe: 'strategie', name: 'Management Summary mit Kernaussagen', symbol: 'merksatz',
    kurz: 'Nummerierte Kernaussagen mit Erläuterung und je einer tragenden Kennzahl am rechten Rand.',
    felder: [{ k: 'punkte', typ: 'liste', label: 'Kernaussagen', sub: [{ k: 'aussage', typ: 'text', label: 'Aussage (Satz)' }, { k: 'text', typ: 'area', label: 'Erläuterung' }, { k: 'kennzahl', typ: 'text', label: 'Kennzahl' }, { k: 'kennzahlText', typ: 'text', label: 'Beschriftung der Kennzahl' }] }],
    plaene: [['einzeln', 'Aussage für Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Cyberresilienz ist 2026 deutlich gestiegen, zwei Lücken bleiben für 2027', untertitel: 'Management Summary zum Jahresbericht Informationssicherheit', quelle: 'Jahresbericht Informationssicherheit 2026, Beispieldaten',
      felder: { punkte: [
        { aussage: 'Angriffe werden fast dreimal so schnell erkannt wie im Vorjahr', text: 'Neue Erkennungsregeln und die Automatisierung im SOC verkürzen die Zeit bis zur Erkennung.', kennzahl: '18 min', kennzahlText: 'mittlere Erkennungszeit, Vorjahr 52 min' },
        { aussage: 'Kritische Schwachstellen sind innerhalb der Frist geschlossen', text: 'Die Patchquote bei kritischen Schwachstellen liegt seit dem zweiten Quartal stabil über dem Ziel.', kennzahl: '96 %', kennzahlText: 'in Frist geschlossen, Ziel 95 %' },
        { aussage: 'Dienstleisterrisiken sind die größte offene Lücke', text: 'Für drei kritische Dienstleister fehlen getestete Ausstiegsstrategien.', kennzahl: '3 von 11', kennzahlText: 'kritische Dienstleister ohne Ausstiegsplan' },
        { aussage: 'Der Wiederanlauf ist für die Hälfte der Kernprozesse erprobt', text: 'Bis Ende 2027 sollen alle zwölf Kernprozesse einmal vollständig getestet sein.', kennzahl: '6 von 12', kennzahlText: 'Kernprozesse mit getestetem Wiederanlauf' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, pk = B.liste('punkte'); if (!pk.length) return B.warnung('Keine Kernaussagen.');
      const txt = B.fs('text'), lab = B.fs('label'), sm = B.fs('klein'), n = pk.length;
      const mitZahl = pk.some((p) => p.kennzahl), zw = mitZahl ? Math.min(380, box.w * 0.24) : 0, rh = box.h / n, ns = 48;
      pk.forEach((p, i) => {
        const y = box.y + i * rh, st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, p.aussage);
        const base = { st, ord: 0, grp: 'p' + i, tip: GS.tip(p.aussage, [p.kennzahl ? p.kennzahl + ' ' + (p.kennzahlText || '') : null]) };
        S.nummer(B, 'p:' + i, box.x, y + 18, i + 1, base, { s: ns });
        const tw = box.w - ns - 28 - (mitZahl ? zw + 40 : 0), tx = box.x + ns + 28;
        const a = B.text(Object.assign({}, base, { id: 'p:' + i + ':a', x: tx, y: y + 16, w: tw, text: p.aussage || '', size: txt, weight: 700, color: 'title', maxLines: 2, ord: 1, bind: 'felder.punkte.' + i + '.aussage' }));
        if (p.text) B.text(Object.assign({}, base, { id: 'p:' + i + ':t', x: tx, y: a.y + a.h + 6, w: tw, h: Math.max(lab * 1.3, y + rh - 18 - (a.y + a.h + 6)), text: p.text, size: lab, ord: 2, dl: 0.1, bind: 'felder.punkte.' + i + '.text' }));
        if (p.kennzahl) {
          const zx = box.x + box.w - zw;
          B.line(Object.assign({}, base, { id: 'p:' + i + ':zl', x1: zx - 20, y1: y + 18, x2: zx - 20, y2: y + rh - 18, stroke: 'line', sw: 2, ord: 3 }));
          const zt = B.text(Object.assign({}, base, { id: 'p:' + i + ':z', x: zx, y: y + 10, w: zw, text: p.kennzahl, size: Math.min(B.fs(48), rh * 0.4), weight: 700, color: 'primary', maxLines: 1, ord: 3, dl: 0.2, bind: 'felder.punkte.' + i + '.kennzahl' }));
          if (p.kennzahlText) B.text(Object.assign({}, base, { id: 'p:' + i + ':zt', x: zx, y: zt.y + zt.h + 2, w: zw, h: Math.max(sm * 1.3, y + rh - 12 - zt.y - zt.h), text: p.kennzahlText, size: sm, color: 'muted', ord: 3, dl: 0.25, bind: 'felder.punkte.' + i + '.kennzahlText' }));
        }
        if (i < n - 1) B.line(Object.assign({}, base, { id: 'p:' + i + ':l', x1: box.x, y1: y + rh, x2: box.x + box.w, y2: y + rh, stroke: 'line', sw: 2, role: 'tabelle', ord: 4, dim: false }));
      });
    }
  });

  /* ================================================================ 66 Optionsbewertung mit Harvey Balls */
  GS.modul({
    key: 'optionen', gruppe: 'entscheidung', name: 'Optionsbewertung mit Harvey Balls', symbol: 'abwaegung',
    kurz: 'Optionen gegen gewichtete Kriterien bewertet (0 bis 4), mit Gesamtpunktzahl und hervorgehobener Empfehlung.',
    daten: { spalten: [{ k: 'option', label: 'Option', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [{ k: 'gewichte', typ: 'strs', label: 'Gewichte je Kriterium in % (; getrennt)', std: '', hilfe: 'leer = gleich gewichtet' }, { k: 'empfehlung', typ: 'text', label: 'Empfohlene Option', std: '' },
      { k: 'max', typ: 'zahl', label: 'Höchstwert der Skala', std: 4 }, { k: 'gesamt', typ: 'bool', label: 'Gesamtpunktzahl zeigen', std: true }, { k: 'legende', typ: 'bool', label: 'Skala erklären', std: true }],
    plaene: [['kriterium', 'Kriterium für Kriterium'], ['option', 'Option für Option'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die hybride Plattform erfüllt die Kriterien am besten und wird empfohlen', untertitel: 'Bewertung der Betriebsoptionen für das Sprachmodell, 0 = nicht erfüllt bis 4 = vollständig erfüllt', quelle: 'Bewertungsworkshop Architekturboard, Beispiel', kennzeichnung: 'einordnung',
      felder: { gewichte: '30;25;20;15;10', empfehlung: 'Hybride Plattform' },
      daten: { spalten: [{ k: 'option', label: 'Option', typ: 'text' }, { k: 'schutz', label: 'Datenschutz und Aufsicht', typ: 'zahl' }, { k: 'qualitaet', label: 'Qualität der Antworten', typ: 'zahl' }, { k: 'kosten', label: 'Kosten über drei Jahre', typ: 'zahl' }, { k: 'tempo', label: 'Zeit bis zum Einsatz', typ: 'zahl' }, { k: 'ausstieg', label: 'Ausstieg möglich', typ: 'zahl' }],
        zeilen: [['Öffentliche Cloud-API', 1, 4, 3, 4, 2], ['Eigener Betrieb im Rechenzentrum', 4, 2, 1, 1, 4], ['Hybride Plattform', 3, 3, 3, 3, 3], ['Nicht einführen', 4, 0, 4, 0, 4]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), K = B.reihen(); if (!rows.length || !K.length) return B.warnung('Keine Daten.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), max = B.fn('max', 4) || 4, mitG = B.fb('gesamt', true), leg = B.fb('legende', true);
      let gw = GS.nums(B.f('gewichte', '')); if (gw.length !== K.length || !GS.sum(gw)) { if (gw.length) B.warnung('Gewichte passen nicht zu den Kriterien; gleiche Gewichte verwendet.'); gw = K.map(() => 1); }
      const gsum = GS.sum(gw), emp = String(B.f('empfehlung', ''));
      if (emp && !rows.some((r) => String(r.option) === emp)) B.warnung('Empfohlene Option „{o}“ kommt in den Daten nicht vor.', { o: emp });
      /* fehlende Bewertung: zählt nicht als 0, die Punktzahl ergibt sich aus den bewerteten Kriterien; ganz ohne Bewertung null */
      const W = rows.map((r) => K.map((k) => GS.zahlLesen(r[k.k]))), wt = (v) => (v == null ? '–' : GS.fmt(v)); B.luecke(GS.sum(W.map((w) => w.filter((v) => v == null).length)));
      GS.D.meldeSkala(B, rows, [...K.map((k) => k.k)], 0, max);
      const punkte = W.map((w) => { const gda = GS.sum(gw.filter((_, j) => w[j] != null)); return gda > 0 ? GS.sum(w.map((v, j) => (v == null ? 0 : gw[j] * GS.clamp(v, 0, max) / max))) / gda * 100 : null; });
      const legH = leg ? sm * 2.6 : 0;
      const nameW = Math.min(box.w * 0.24, GS.max(rows.map((r) => GS.textW(String(r.option), txt, 700, T))) + 40);
      const gesW = mitG ? 260 : 0, cw = (box.w - nameW - gesW) / K.length;
      const kopfH = Math.max(...K.map((k) => B.mass(k.label, lab, 700, cw - 16).h)) + (gw.some((v) => v !== gw[0]) ? sm * 1.4 : 0) + 22;
      const rh = Math.min(120, (box.h - kopfH - legH) / rows.length), r0 = Math.min(rh * 0.3, 30), y0 = box.y + kopfH;
      const plan = B.plan, stK = (j) => (plan === 'kriterium' ? j + 1 : plan === 'option' ? 0 : 0), stO = (i) => (plan === 'option' ? i + 1 : 0);
      const stG = plan === 'kriterium' ? K.length + 1 : plan === 'option' ? rows.length + 1 : 0;
      if (plan === 'kriterium') { B.schritt(0, B.t('Optionen')); K.forEach((k, j) => B.schritt(j + 1, k.label)); }
      if (plan === 'option') { B.schritt(0, B.t('Kriterien')); rows.forEach((r, i) => B.schritt(i + 1, String(r.option))); }
      if (plan !== 'alles') B.schritt(stG, emp ? B.t('Empfehlung') : B.t('Gesamtbewertung'));
      const gleich = gw.every((v) => v === gw[0]);
      K.forEach((k, j) => {
        const x = box.x + nameW + j * cw, st = plan === 'kriterium' ? j + 1 : 0;
        const t = B.text({ id: 'k:' + j, x: x + 8, y: box.y, w: cw - 16, text: k.label, size: lab, weight: 700, color: 'muted', align: 'center', maxLines: 3, st, ord: 0, grp: k.k });
        if (!gleich) B.text({ id: 'k:' + j + ':g', x: x + 8, y: t.y + t.h + 2, w: cw - 16, text: B.t('Gewicht {p}', { p: GS.fmt(gw[j] / gsum * 100, 0) + GS.einheitSuffix('%') }), size: sm, color: 'muted', align: 'center', st, ord: 0, grp: k.k });
      });
      if (mitG) B.text({ id: 'k:ges', x: box.x + box.w - gesW + 20, y: box.y, w: gesW - 20, text: B.t('Gesamt (von 100)'), size: lab, weight: 700, color: 'muted', st: stG, ord: 0 });
      B.line({ id: 'kopf:l', x1: box.x, y1: y0 - 10, x2: box.x + box.w, y2: y0 - 10, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      const pmax = Math.max(1, GS.max(punkte));
      rows.forEach((r, i) => {
        const y = y0 + i * rh, cy = y + rh / 2, name = String(r.option), istEmp = emp && name === emp;
        const base = { st: stO(i), ord: i, kat: name, tip: GS.tip(name, K.map((k, j) => B.t('{k}: {v} von {max}', { k: k.label, v: wt(W[i][j]), max: GS.fmt(max) })).concat([punkte[i] == null ? null : B.t('Gesamt: {n} Punkte', { n: GS.fmt(punkte[i], 0) })])) };
        B.text(Object.assign({}, base, { id: 'o:' + i, x: box.x, y: cy, vAnchor: 'middle', w: nameW - 24, text: name, size: txt, weight: istEmp ? 700 : 400, color: istEmp ? 'title' : 'text', maxLines: 2, bind: GS.D.cellBind(r, B, 'option') }));
        K.forEach((k, j) => {
          const mx = box.x + nameW + j * cw + cw / 2, b2 = Object.assign({}, base, { st: plan === 'kriterium' ? j + 1 : stO(i), ord: i + j * 0.1, grp: k.k, bind: GS.D.cellBind(r, B, k.k) });
          if (W[i][j] == null) B.text(Object.assign({}, b2, { id: 'h:' + i + ':' + j + ':r', x: mx, y: cy, anchor: 'middle', vAnchor: 'middle', text: '–', size: txt, color: 'muted' }));
          else S.harvey(B, 'h:' + i + ':' + j, mx, cy, r0, W[i][j], max, b2);
        });
        if (mitG && punkte[i] == null) B.text(Object.assign({}, base, { id: 'g:' + i + ':t', x: box.x + box.w - gesW + 20, y: cy, vAnchor: 'middle', text: '–', size: txt, color: 'muted', st: stG }));
        else if (mitG) {
          const gx = box.x + box.w - gesW + 20, bw = (gesW - 110) * punkte[i] / pmax;
          B.rect(Object.assign({}, base, { id: 'g:' + i, x: gx, y: cy - 10, w: Math.max(2, bw), h: 20, fill: istEmp ? 'primary' : 'compare', st: stG, ef: 'wachsen', ori: 'links' }));
          B.text(Object.assign({}, base, { id: 'g:' + i + ':t', x: gx + bw + 12, y: cy, vAnchor: 'middle', text: GS.fmt(punkte[i], 0), size: txt, weight: istEmp ? 700 : 400, st: stG, ef: 'zaehlen', zahl: { wert: punkte[i], dec: 0 }, dl: 0.3 }));
        }
        B.line({ id: 'o:' + i + ':l', x1: box.x, y1: y + rh, x2: box.x + box.w, y2: y + rh, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
        if (istEmp) {
          B.rect({ id: 'emp:r', x: box.x - 14, y: y + 4, w: box.w + 28, h: rh - 8, fill: null, stroke: 'primary', sw: 3, rx: 6, st: stG, ord: 99, ef: 'zeichnen', dim: false });
          const empT = B.t('Empfehlung'), cwid = GS.textW(empT, sm, 700, T) + 24;
          B.text({ id: 'emp:c', x: box.x - 14, y: y + 4 - sm * 0.75, w: cwid, h: sm * 1.5, text: empT, size: sm, weight: 700, color: T.c.onPrimary, fill: 'primary', align: 'center', va: 'middle', rx: 3, st: stG, ord: 99, dl: 0.3, dim: false });
          if (plan !== 'alles') B.hebe(stG, ['o:' + i, 'h:' + i, 'g:' + i, 'emp:r', 'emp:c']);
        }
      });
      if (leg) {
        const ly = box.y + box.h - sm * 1.6, stufen = max === 4 ? ['nicht erfüllt', 'gering', 'teilweise', 'weitgehend', 'vollständig'].map((x) => B.t(x)) : null; let lx = box.x;
        [0].concat(GS.stufen(Math.round(max))).forEach((v) => {
          S.harvey(B, 'leg:' + v, lx + 13, ly + sm * 0.6, 12, v, max, { st: 0, ord: 0, dim: false, role: 'legende' });
          const t = B.text({ id: 'leg:' + v + ':t', x: lx + 34, y: ly + sm * 0.6, vAnchor: 'middle', text: GS.fmt(v) + (stufen ? ' ' + stufen[v] : ''), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
          lx += 34 + t.w + 36;
        });
      }
    }
  });

  /* ================================================================ 67 Werttreiberbaum */
  GS.modul({
    key: 'werttreiber', gruppe: 'strategie', name: 'Werttreiberbaum mit Kennzahlen', symbol: 'kennzahl',
    kurz: 'Eine Zielgröße zerlegt in ihre Treiber mit Wert, Veränderung und Rechenzeichen; der wichtigste Pfad wird hervorgehoben.',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Größen', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'wert', typ: 'zahl', label: 'Wert' }, { k: 'einheit', typ: 'text', label: 'Einheit' }, { k: 'delta', typ: 'zahl', label: 'Veränderung' }, { k: 'deltaEinheit', typ: 'text', label: 'Einheit der Veränderung' }, { k: 'gut', typ: 'auswahl', label: 'Gut ist', opt: [['hoch', 'hoch'], ['niedrig', 'niedrig']] }, { k: 'eltern', typ: 'text', label: 'Übergeordnete Größe (Kennung)' }, { k: 'op', typ: 'auswahl', label: 'Verknüpfung der Treiber', opt: [['×', '× (Produkt)'], ['+', '+ (Summe)'], ['−', '− (Differenz)'], ['÷', '÷ (Quotient)']] }] },
      { k: 'pfad', typ: 'strs', label: 'Hervorgehobener Pfad (Kennungen ; getrennt)', std: '' }],
    plaene: [['ebene', 'Ebene für Ebene'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der erwartete Schaden sinkt vor allem, weil weniger Phishing-Angriffe gelingen', untertitel: 'Erwarteter Jahresschaden aus Cyberangriffen, Treiberbaum mit Veränderung zum Vorjahr', quelle: 'Risikomodell nach FAIR, Beispieldaten',
      felder: { pfad: 'ale;haeufigkeit;erfolg', knoten: [
        { id: 'ale', text: 'Erwarteter Jahresschaden', wert: 8.4, einheit: 'Mio. Euro', delta: -3.1, deltaEinheit: 'Mio. Euro', gut: 'niedrig', op: '×' },
        { id: 'haeufigkeit', text: 'Schadenfälle je Jahr', wert: 2.1, einheit: '', delta: -0.9, gut: 'niedrig', eltern: 'ale', op: '×' },
        { id: 'hoehe', text: 'Schaden je Fall', wert: 4.0, einheit: 'Mio. Euro', delta: 0.2, deltaEinheit: 'Mio. Euro', gut: 'niedrig', eltern: 'ale', op: '+' },
        { id: 'angriffe', text: 'Ernsthafte Angriffe', wert: 30, einheit: 'je Jahr', delta: 4, gut: 'niedrig', eltern: 'haeufigkeit' },
        { id: 'erfolg', text: 'Erfolgsquote', wert: 7, einheit: '%', delta: -5, deltaEinheit: 'Pkt.', gut: 'niedrig', eltern: 'haeufigkeit' },
        { id: 'ausfall', text: 'Betriebsausfall', wert: 2.6, einheit: 'Mio. Euro', delta: 0.1, deltaEinheit: 'Mio. Euro', gut: 'niedrig', eltern: 'hoehe' },
        { id: 'folgen', text: 'Rechts- und Meldefolgen', wert: 1.4, einheit: 'Mio. Euro', delta: 0.1, deltaEinheit: 'Mio. Euro', gut: 'niedrig', eltern: 'hoehe' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, kl = B.liste('knoten'); if (!kl.length) return B.warnung('Keine Größen.');
      const ids = GS.listeIds(kl, 'w'), byId = new Map(ids.map((id, i) => [id, kl[i]]));
      const kinder = new Map(ids.map((id) => [id, []])); const wurzeln = [];
      ids.forEach((id, i) => { const e = String(kl[i].eltern || ''); if (e && kinder.has(e) && e !== id) kinder.get(e).push(id); else wurzeln.push(id); });
      const tiefe = new Map(), blatt = []; const lauf = (id, d) => { tiefe.set(id, d); const c = kinder.get(id); if (!c.length) blatt.push(id); c.forEach((x) => { if (!tiefe.has(x)) lauf(x, d + 1); }); };
      wurzeln.forEach((w) => lauf(w, 0));
      const D2 = GS.max(Array.from(tiefe.values())) + 1, lab = B.fs('label'), sm = B.fs('klein'), vS = B.fs(34);
      const gapX = 120, nw = Math.min(400, (box.w - gapX * (D2 - 1)) / D2), nh = lab * 1.25 + vS * 1.25 + sm * 1.3 + 30, gapY = 20;
      const pos = new Map(); let yLauf = 0;
      const setze = (id) => { const c = kinder.get(id); if (!c.length) { pos.set(id, yLauf); yLauf += nh + gapY; return pos.get(id); } const ys = c.map(setze); pos.set(id, (GS.min(ys) + GS.max(ys)) / 2); return pos.get(id); };
      wurzeln.forEach((w) => { setze(w); yLauf += gapY; });
      const hoehe = yLauf - 2 * gapY, oy = box.y + Math.max(0, (box.h - hoehe) / 2), totW = D2 * nw + (D2 - 1) * gapX, ox = box.x + (box.w - totW) / 2;
      const R = (id) => ({ x: ox + tiefe.get(id) * (nw + gapX), y: oy + pos.get(id), w: nw, h: nh });
      const pfad = GS.strs(B.f('pfad', '')).filter((p) => byId.has(p)), st = (d) => (B.plan === 'ebene' ? d : 0);
      if (B.plan === 'ebene') GS.range(D2).forEach((d) => B.schritt(d, d === 0 ? B.t('Zielgröße') : B.t('Treiber Ebene {n}', { n: d })));
      const i0 = B.root.els.length;
      ids.forEach((id) => {
        const c = kinder.get(id); if (!c.length) return;
        const a = R(id), xb = a.x + a.w + gapX / 2, ys = c.map((x) => R(x).y + nh / 2), d = tiefe.get(id), base = { st: st(d + 1), ord: 0 };
        B.line(Object.assign({}, base, { id: 'v:' + id + ':a', x1: a.x + a.w, y1: a.y + nh / 2, x2: xb, y2: a.y + nh / 2, stroke: 'lineStrong', sw: 2, role: 'connector', ef: 'zeichnen' }));
        B.line(Object.assign({}, base, { id: 'v:' + id + ':b', x1: xb, y1: GS.min(ys), x2: xb, y2: GS.max(ys), stroke: 'lineStrong', sw: 2, role: 'connector', ef: 'aufdecken', ori: 'oben' }));
        c.forEach((x) => B.line(Object.assign({}, base, { id: 'v:' + id + ':' + x, x1: xb, y1: R(x).y + nh / 2, x2: R(x).x, y2: R(x).y + nh / 2, stroke: 'lineStrong', sw: 2, role: 'connector', ef: 'zeichnen', dl: 0.2 })));
        const op = byId.get(id).op; if (op) { B.circle(Object.assign({}, base, { id: 'op:' + id, cx: xb, cy: a.y + nh / 2, r: 19, fill: 'bg', stroke: 'lineStrong', sw: 2, ef: 'wachsen', wvon: 0, dl: 0.3 })); B.text(Object.assign({}, base, { id: 'op:' + id + ':t', x: xb - 19, y: a.y + nh / 2 - 19, w: 38, h: 38, text: op, size: lab, weight: 700, align: 'center', va: 'middle', dl: 0.35 })); }
      });
      ids.forEach((id, i) => {
        const k = byId.get(id), r = R(id), d = tiefe.get(id), wurzel = d === 0, base = { st: st(d), ord: pos.get(id) / 100, grp: 'w' + d, hgrp: id };
        const v = GS.num(k.wert), dlt = k.delta === '' || k.delta == null ? null : GS.num(k.delta), gut = dlt == null ? null : (k.gut === 'hoch' ? dlt >= 0 : dlt <= 0);
        const ein = k.einheit || '', dein = k.deltaEinheit != null && k.deltaEinheit !== '' ? k.deltaEinheit : ein;
        const fill = wurzel ? 'primary' : 'panel3', tc = wurzel ? T.c.onPrimary : null;
        base.tip = GS.tip(k.text, [GS.mitEinheit(GS.fmt(v), ein), dlt != null ? B.t('Veränderung: {v}', { v: GS.mitEinheit(GS.fmtS(dlt), dein) }) : null]);
        B.rect(Object.assign({}, base, { id: 'n:' + id, x: r.x, y: r.y, w: r.w, h: r.h, fill, stroke: pfad.includes(id) && !wurzel ? 'primary' : null, sw: pfad.includes(id) && !wurzel ? 3 : 0, rx: 4, sem: { kind: 'knoten', id } }));
        B.text(Object.assign({}, base, { id: 'n:' + id + ':t', x: r.x + 18, y: r.y + 12, w: r.w - 36, text: k.text || id, size: lab, weight: 700, color: tc || 'muted', maxLines: 1, bind: 'felder.knoten.' + i + '.text' }));
        const vt = B.text(Object.assign({}, base, { id: 'n:' + id + ':v', x: r.x + 18, y: r.y + 12 + lab * 1.3, w: r.w - 36, text: GS.mitEinheit(GS.fmt(v), ein), size: vS, weight: 700, color: tc || 'title', maxLines: 1, ef: 'zaehlen', zahl: GS.D.zahl(v, GS.decFor([v]), ein), dl: 0.15, bind: 'felder.knoten.' + i + '.wert' }));
        if (dlt != null) B.text(Object.assign({}, base, { id: 'n:' + id + ':d', x: r.x + 18, y: vt.y + vt.h + 2, w: r.w - 36, text: B.t('{d} ggü. Vorjahr', { d: (dlt > 0 ? '▲ ' : dlt < 0 ? '▼ ' : '■ ') + GS.mitEinheit(GS.fmtS(dlt, GS.decFor([dlt])), dein) }), size: sm, weight: 700, color: wurzel ? T.c.onPrimary : (gut ? 'posText' : 'negText'), maxLines: 1, dl: 0.3 }));
      });
      if (pfad.length > 1 && B.plan !== 'alles') { const s2 = D2; B.schritt(s2, B.t('Wichtigster Pfad')); B.hebe(s2, pfad.map((p) => 'n:' + p).concat(pfad.slice(0, -1).map((p, j) => 'v:' + p + ':' + pfad[j + 1]), pfad.slice(0, -1).map((p) => 'v:' + p + ':a'), pfad.slice(0, -1).map((p) => 'op:' + p))); }
      GS.einpassenEls(B, i0, box);
    }
  });

  /* ================================================================ 68 Umsetzungsplan (Gantt) */
  GS.modul({
    key: 'roadmap', gruppe: 'plan', name: 'Umsetzungsplan mit Arbeitssträngen und Meilensteinen', symbol: 'roadmap',
    kurz: 'Arbeitspakete je Strang über Quartale oder Monate, mit Status, Meilensteinen und Stichtag.',
    felder: [{ k: 'zeitraum', typ: 'strs', label: 'Zeitabschnitte (; getrennt)', std: 'Q1;Q2;Q3;Q4' },
      { k: 'pakete', typ: 'liste', label: 'Arbeitspakete', sub: [{ k: 'strang', typ: 'text', label: 'Arbeitsstrang' }, { k: 'text', typ: 'text', label: 'Arbeitspaket' }, { k: 'von', typ: 'zahl', label: 'Beginn (Abschnitt: 1 = Anfang des ersten, 1,5 = seine Mitte)' }, { k: 'bis', typ: 'zahl', label: 'Ende (Abschnitt: 2 = Ende des zweiten, 2,5 = seine Mitte)' }, { k: 'status', typ: 'auswahl', label: 'Status', opt: [['', 'ohne']].concat([['gut', 'im Plan'], ['warnung', 'gefährdet'], ['kritisch', 'kritisch'], ['offen', 'offen']]) }] },
      { k: 'meilensteine', typ: 'liste', label: 'Meilensteine', sub: [{ k: 'text', typ: 'text', label: 'Meilenstein' }, { k: 'bei', typ: 'zahl', label: 'Zeitpunkt (Abschnitt, z. B. 2,5)' }] },
      { k: 'heute', typ: 'zahl', label: 'Stichtag (Abschnitt, z. B. 1,6)', std: '' }, { k: 'heuteText', typ: 'text', label: 'Beschriftung Stichtag', std: 'Heute' }],
    plaene: [['strang', 'Strang für Strang, dann Meilensteine'], ['std', 'Pakete in zeitlicher Folge'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Zero-Trust-Umsetzung läuft in drei Strängen und schließt im vierten Quartal 2027 ab', untertitel: 'Umsetzungsplan 2027 nach Quartalen, Stand Oktober 2026', quelle: 'Programmplanung Zero Trust, Beispiel', kennzeichnung: 'vorschlag',
      felder: { zeitraum: 'Q4 2026;Q1 2027;Q2 2027;Q3 2027;Q4 2027', heute: 1.3, heuteText: 'Stichtag',
        pakete: [
          { strang: 'Identität', text: 'Passkeys für alle', von: 1, bis: 2.5, status: 'gut' }, { strang: 'Identität', text: 'Privilegierte Zugänge', von: 2.5, bis: 4, status: 'warnung' },
          { strang: 'Zugriff', text: 'Zugriffsproxy Pilot', von: 1.5, bis: 2.5, status: 'gut' }, { strang: 'Zugriff', text: 'Anwendungen anbinden', von: 2.5, bis: 5, status: 'offen' },
          { strang: 'Netz', text: 'Zonenkonzept', von: 2, bis: 3, status: 'offen' }, { strang: 'Netz', text: 'Segmentierung Rechenzentrum', von: 4, bis: 5, status: 'offen' },
          { strang: 'Betrieb', text: 'Kennzahlen und Lagebild', von: 1, bis: 5, status: 'gut' }],
        meilensteine: [{ text: 'Budget freigegeben', bei: 1.2 }, { text: 'Alle Konten mit Passkey', bei: 2.5 }, { text: 'Abnahme durch die Revision', bei: 5.8 }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const zr = GS.strs(B.f('zeitraum', 'Q1;Q2;Q3;Q4')), n = Math.max(1, zr.length), pk = B.liste('pakete'), ms = B.liste('meilensteine');
      const allg = B.t('Allgemein'), straenge = []; pk.forEach((p) => { const s = String(p.strang || allg); if (!straenge.includes(s)) straenge.push(s); });
      /* Zeilen je Strang: überschneidungsfrei packen */
      const zeilen = [], zeile = new Map(); straenge.forEach((s) => { const reihe = []; pk.map((p, i) => [p, i]).filter(([p]) => String(p.strang || allg) === s).sort((a, b) => GS.num(a[0].von) - GS.num(b[0].von)).forEach(([p, i]) => { const a = S.beginn(p), e = S.ende(p); let r = reihe.findIndex((ende) => ende <= a + 1e-6); if (r < 0) { reihe.push(0); r = reihe.length - 1; } reihe[r] = e; zeile.set(i, r); }); zeilen.push({ s, n: Math.max(1, reihe.length) }); });
      const labW = Math.min(box.w * 0.2, GS.max(straenge.map((s) => GS.textW(s, lab, 700, T))) + 40), x0 = box.x + labW, x1 = box.x + box.w;
      const kopfH = lab * 1.8, msH = ms.length ? sm * 2.5 + 64 : 0;
      const nz = GS.sum(zeilen.map((z) => z.n)), rh = Math.min(110, (box.h - kopfH - msH - (straenge.length - 1) * 14) / Math.max(1, nz)), bh = Math.min(rh * 0.66, 64);
      const xs = (v) => x0 + (GS.clamp(v, 1, n + 1) - 1) / n * (x1 - x0), cw = (x1 - x0) / n;
      const yTop = box.y + kopfH + msH, plan = B.plan, yEnd = yTop + nz * rh + (straenge.length - 1) * 14;
      zr.forEach((z, i) => {
        if (i % 2 === 0) B.rect({ id: 'band:' + i, x: xs(i + 1), y: box.y + kopfH, w: cw, h: yEnd - box.y - kopfH + 10, fill: 'panel3', st: 0, dim: false, role: 'raster' });
        B.text({ id: 'zr:' + i, x: xs(i + 1), y: box.y, w: cw, text: z, size: lab, weight: 700, color: 'muted', align: 'center', st: 0, dim: false, role: 'achse' });
      });
      B.line({ id: 'kopf:l', x1: box.x, y1: box.y + kopfH - 6, x2: x1, y2: box.y + kopfH - 6, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      const stS = (si) => (plan === 'strang' ? si + 1 : 0), stM = plan === 'strang' ? straenge.length + 1 : plan === 'std' ? 2 : 0;
      if (plan === 'strang') { B.schritt(0, B.t('Zeitraum')); straenge.forEach((s, si) => B.schritt(si + 1, s)); if (ms.length) B.schritt(stM, B.t('Meilensteine')); }
      if (plan === 'std') { B.schritt(1, B.t('Arbeitspakete')); if (ms.length) B.schritt(2, B.t('Meilensteine')); }
      /* Stichtag und Meilensteinlinien liegen hinter den Balken */
      const hv = B.f('heute', '');
      if (hv !== '' && hv != null) B.line({ id: 'heute', x1: xs(GS.num(hv)), y1: box.y + kopfH - 6, x2: xs(GS.num(hv)), y2: yEnd, stroke: 'grenze', sw: 3, st: 0, dim: false, role: 'referenz', ef: 'aufdecken', ori: 'oben' });
      const md = 13, my = box.y + kopfH + msH - 22;
      ms.forEach((m, i) => B.line({ id: 'm:' + i + ':l', x1: xs(GS.num(m.bei) || 1), y1: my + md, x2: xs(GS.num(m.bei) || 1), y2: yEnd, stroke: 'lineStrong', sw: 1.5, dash: 'fein', st: stM, ord: i, grp: 'ms', ef: 'aufdecken', ori: 'oben', dim: false }));
      let y = yTop;
      zeilen.forEach((z, si) => {
        const h = z.n * rh, base = { st: stS(si), grp: z.s, ord: 0 };
        B.text(Object.assign({}, base, { id: 's:' + si, x: box.x, y, w: labW - 24, h, text: z.s, size: lab, weight: 700, color: 'title', va: 'middle', maxLines: 2 }));
        if (si < zeilen.length - 1) B.line({ id: 's:' + si + ':l', x1: box.x, y1: y + h + 7, x2: x1, y2: y + h + 7, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
        pk.map((p, pi) => [p, pi]).filter(([p]) => String(p.strang || allg) === z.s).forEach(([p, pi]) => {
          const a = S.beginn(p), e = S.ende(p), xa = xs(a), xe = xs(e), pr = zeile.get(pi), yy = y + pr * rh + (rh - bh) / 2;
          const geplant = p.status === 'offen', col = geplant ? T.c.flaeche : T.c.primary, st = plan === 'std' ? 1 : stS(si);
          const b2 = Object.assign({}, base, { st, ord: plan === 'std' ? a : pr + a * 0.01, tip: GS.tip(p.text, [z.s, B.t('{a} bis {b}', { a: zr[Math.floor(a) - 1] || '', b: zr[Math.ceil(e) - 2] || zr[zr.length - 1] || '' }), p.status ? B.t((GS.STATUS.find((q) => q[0] === p.status) || [0, ''])[1]) : null]) });
          B.rect(Object.assign({}, b2, { id: 'p:' + pi, x: xa + 2, y: yy, w: Math.max(8, xe - xa - 4), h: bh, fill: col, stroke: geplant ? 'primary' : null, sw: geplant ? 1.5 : 0, rx: 4, ef: 'wachsen', ori: 'links' }));
          const mk = p.status ? Math.min(bh * 0.62, 34) : 0;
          B.text(Object.assign({}, b2, { id: 'p:' + pi + ':t', x: xa + 14, y: yy, w: Math.max(10, xe - xa - 28 - (mk ? mk + 10 : 0)), h: bh, text: p.text || '', size: sm, weight: 700, color: geplant ? 'title' : GS.auf(col, T), va: 'middle', maxLines: 2, dl: 0.2, bind: 'felder.pakete.' + pi + '.text' }));
          if (p.status) { B.circle(Object.assign({}, b2, { id: 'p:' + pi + ':sh', cx: xe - 10 - mk / 2, cy: yy + bh / 2, r: mk / 2 + 3, fill: 'bg', dl: 0.3, ef: 'wachsen', wvon: 0 })); GS.statusMarke(B, 'p:' + pi + ':s', xe - 10 - mk / 2, yy + bh / 2, p.status, Object.assign({}, b2, { dl: 0.35 }), mk * 0.42); }
        });
        y += h + 14;
      });
      ms.forEach((m, i) => {
        const x = xs(GS.num(m.bei) || 1), base = { st: stM, ord: i, grp: 'ms', tip: GS.tip(m.text, [String(zr[Math.floor(GS.num(m.bei) || 1) - 1] || '')]) };
        B.poly(Object.assign({}, base, { id: 'm:' + i, pts: [[x, my - md], [x + md, my], [x, my + md], [x - md, my]], closed: true, fill: 'text', ef: 'wachsen', wvon: 0 }));
        const tw = Math.min(cw * 1.6, GS.textW(m.text || '', sm, 400, T) + 12), ax = GS.clamp(x - tw / 2, x0, x1 - tw), lv = i % 2;
        B.text(Object.assign({}, base, { id: 'm:' + i + ':t', x: ax, y: my - md - 8 - sm * 1.3 * (lv + 1) - lv * 4, w: tw, h: sm * 1.3, text: m.text || '', size: sm, color: 'text', fill: 'bg', align: 'center', va: 'middle', maxLines: 1, dl: 0.2, bind: 'felder.meilensteine.' + i + '.text' }));
      });
      if (hv !== '' && hv != null) {
        const x = xs(GS.num(hv)), ht = B.f('heuteText', B.t('Heute')), tw = GS.textW(ht, sm, 700, T) + 16;
        B.text({ id: 'heute:t', x: x - tw / 2, y: yEnd + 6, w: tw, h: sm * 1.45, text: ht, size: sm, weight: 700, color: '#FFFFFF', fill: 'grenze', align: 'center', va: 'middle', rx: 3, st: 0, dim: false, role: 'referenz' });
      }
    }
  });

  /* ================================================================ 69 Vorgehen in Phasen */
  GS.modul({
    key: 'phasen', gruppe: 'plan', name: 'Vorgehen in Phasen mit Ergebnissen', symbol: 'prozess',
    kurz: 'Phasen als Pfeilkette mit Zeitraum, Vorgehen und Ergebnis je Phase; die laufende Phase ist markiert.',
    felder: [{ k: 'phasen', typ: 'liste', label: 'Phasen', sub: [{ k: 'titel', typ: 'text', label: 'Phase' }, { k: 'zeitraum', typ: 'text', label: 'Zeitraum' }, { k: 'inhalte', typ: 'strs', label: 'Vorgehen (; getrennt)' }, { k: 'ergebnis', typ: 'text', label: 'Ergebnis' }] },
      { k: 'aktuell', typ: 'zahl', label: 'Laufende Phase (Nummer)', std: '' }, { k: 'zeilen', typ: 'strs', label: 'Zeilenbeschriftung (; getrennt)', std: 'Vorgehen;Ergebnis' }],
    plaene: [['einzeln', 'Phase für Phase'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'In vier Phasen kommt die KI-Steuerung vom Inventar bis in den Regelbetrieb', untertitel: 'Vorgehen zur Einführung der KI-Steuerung, Oktober 2026 bis September 2027', quelle: 'Projektauftrag KI-Steuerung, Beispiel', kennzeichnung: 'vorschlag',
      felder: { aktuell: 1, phasen: [
        { titel: 'Erfassen', zeitraum: 'Okt. bis Dez. 2026', inhalte: 'Agenten und Assistenten erheben;Eigentümer benennen;Datenflüsse skizzieren', ergebnis: 'Vollständiges KI-Inventar' },
        { titel: 'Bewerten', zeitraum: 'Jan. bis März 2027', inhalte: 'Risiken je Anwendungsfall einstufen;Berechtigungen prüfen;Lücken priorisieren', ergebnis: 'Risikoprofil und Maßnahmenliste' },
        { titel: 'Absichern', zeitraum: 'Apr. bis Juni 2027', inhalte: 'Rechte auf das Nötige begrenzen;Protokollierung einschalten;Freigabeprozess einführen', ergebnis: 'Kontrollen in Betrieb' },
        { titel: 'Verankern', zeitraum: 'Juli bis Sept. 2027', inhalte: 'Kennzahlen ins Lagebild;Schulung der Eigentümer;Prüfung durch die Revision', ergebnis: 'KI-Steuerung im Regelbetrieb' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, ph = B.liste('phasen'); if (!ph.length) return B.warnung('Keine Phasen.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), n = ph.length, akt = B.fn('aktuell', 0) - 1;
      const zl = GS.strs(B.f('zeilen', B.t('Vorgehen;Ergebnis'))), rlW = Math.min(200, Math.max(...zl.map((z) => GS.textW(z, lab, 700, T))) + 28);
      const x0 = box.x + rlW, gap = 10, cw = (box.w - rlW - gap * (n - 1)) / n, chH = Math.min(124, box.h * 0.22), sp = 30;
      const ergH = Math.min(150, box.h * 0.2), yErg = box.y + box.h - ergH, yInh = box.y + chH + 28;
      B.text({ id: 'rl:0', x: box.x, y: yInh, w: rlW - 20, text: zl[0] || B.t('Vorgehen'), size: lab, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'rl:1', x: box.x, y: yErg, w: rlW - 20, h: ergH, text: zl[1] || B.t('Ergebnis'), size: lab, weight: 700, color: 'muted', va: 'middle', st: 0, dim: false });
      B.line({ id: 'rl:l', x1: box.x, y1: yErg - 16, x2: box.x + box.w, y2: yErg - 16, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
      ph.forEach((p, i) => {
        const x = x0 + i * (cw + gap), st = B.plan === 'einzeln' ? i : 0; if (B.plan === 'einzeln') B.schritt(i, p.titel || B.t('Phase {n}', { n: i + 1 }));
        const istAkt = i === akt, vorbei = akt >= 0 && i < akt, fill = istAkt ? 'primary' : vorbei ? 'flaeche' : 'panel2', tc = GS.auf(GS.farbe(T, fill), T);
        const base = { st, ord: 0, grp: 'ph' + i, tip: GS.tip(p.titel, [p.zeitraum, istAkt ? B.t('laufende Phase') : vorbei ? B.t('abgeschlossen') : null]) };
        B.poly(Object.assign({}, base, { id: 'ph:' + i, pts: S.chevron(x, box.y, cw + gap * 0.7, chH, sp, i === 0), closed: true, fill, ef: 'aufdecken', ori: 'links' }));
        const tx = x + (i ? sp + 12 : 24), tw = cw - sp - (i ? 30 : 24);
        const t = B.text(Object.assign({}, base, { id: 'ph:' + i + ':t', x: tx, y: box.y + 16, w: tw, text: (i + 1) + '  ' + (p.titel || ''), size: txt, weight: 700, color: istAkt ? tc : (GS.kontrast(GS.farbe(T, fill), T.c.title) >= 4.5 ? 'title' : tc), maxLines: 1, dl: 0.1, bind: 'felder.phasen.' + i + '.titel' }));
        if (p.zeitraum) B.text(Object.assign({}, base, { id: 'ph:' + i + ':z', x: tx, y: t.y + t.h + 4, w: tw, text: istAkt ? B.t('{z}  ·  läuft', { z: p.zeitraum }) : p.zeitraum, size: sm, color: istAkt ? tc : 'text', maxLines: 2, dl: 0.15, bind: 'felder.phasen.' + i + '.zeitraum' }));
        if (p.inhalte) B.text(Object.assign({}, base, { id: 'ph:' + i + ':i', x: x + 14, y: yInh, w: cw - 24, h: yErg - 34 - yInh, text: S.punkte(p.inhalte), size: txt, min: lab, ord: 1, dl: 0.2, bind: 'felder.phasen.' + i + '.inhalte' }));
        if (p.ergebnis) {
          B.rect(Object.assign({}, base, { id: 'ph:' + i + ':ef', x: x + 4, y: yErg, w: cw - 8, h: ergH, fill: istAkt ? 'panel2' : 'panel3', stroke: istAkt ? 'primary' : null, sw: istAkt ? 2 : 0, rx: 4, ord: 2, dl: 0.3 }));
          B.icon(Object.assign({}, base, { id: 'ph:' + i + ':ei', x: x + 20, y: yErg + 18, s: 40, ref: 'pruefsumme', ord: 2, dl: 0.35 }));
          B.text(Object.assign({}, base, { id: 'ph:' + i + ':e', x: x + 72, y: yErg + 8, w: cw - 92, h: ergH - 16, text: p.ergebnis, size: lab, weight: 700, color: 'title', va: 'middle', ord: 2, dl: 0.35, bind: 'felder.phasen.' + i + '.ergebnis' }));
        }
      });
    }
  });

  /* ================================================================ 70 Marimekko */
  GS.modul({
    key: 'mekko', gruppe: 'anteile', name: 'Marktgröße und Anteile (Marimekko)', symbol: 'kennzahl',
    kurz: 'Spaltenbreite zeigt die Größe eines Segments, die Stapelung die Anteile der Anbieter darin.',
    daten: { spalten: [{ k: 'segment', label: 'Segment', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [F.einheit, F.dec, { k: 'hebe', typ: 'text', label: 'Anbieter hervorheben (Spaltenname)', std: '' }],
    plaene: [['segment', 'Segment für Segment'], ['reihe', 'Anbieter für Anbieter'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Im wachsenden Segment Elektro hat das eigene Unternehmen den kleinsten Anteil', untertitel: 'Umsatz mit Nutzfahrzeugen nach Segment und Anbieter in Mrd. Euro', quelle: 'Marktstatistik, Beispieldaten',
      felder: { einheit: 'Mrd. Euro', hebe: 'Eigenes Unternehmen' },
      daten: { spalten: [{ k: 'segment', label: 'Segment', typ: 'text' }, { k: 'eigen', label: 'Eigenes Unternehmen', typ: 'zahl' }, { k: 'a', label: 'Wettbewerber A', typ: 'zahl' }, { k: 'b', label: 'Wettbewerber B', typ: 'zahl' }, { k: 'rest', label: 'Übrige', typ: 'zahl' }],
        zeilen: [['Transporter', 48, 61, 39, 92], ['Busse', 36, 28, 22, 41], ['Lkw', 52, 30, 26, 37], ['Immobilien', 41, 18, 12, 19], ['Nachhaltigkeit', 9, 24, 17, 30]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), R = GS.D.reihen(B); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), hebe = B.f('hebe', '');
      const hebeK = hebe ? (R.find((r) => r.label === hebe) || {}).k : null; if (hebe && !hebeK) B.warnung('Anbieter „{a}“ kommt in den Spalten nicht vor.', { a: hebe });
      const Mg = GS.D.mengen(B, rows, R.map((s) => s.k)), V = rows.map((r, i) => Mg.map((m) => m[i])), tot = V.map(GS.sum), all = GS.sum(tot) || 1, dec = GS.D.dec(B, [].concat(...V));
      const legW = Math.min(box.w * 0.18, GS.max(R.map((s) => GS.textW(s.label, lab, 700, T))) + 40), gap = 6;
      const x0 = box.x, x1 = box.x + box.w - legW, top = box.y + lab * 3, katH = GS.katHoehe(B, rows.map((r) => String(r.segment)), (x1 - x0) / rows.length, 2), bot = box.y + box.h - katH;
      const W = x1 - x0 - gap * (rows.length - 1);
      const farbe = (j) => (hebeK ? (R[j].k === hebeK ? T.c.primary : GS.mix(T.c.compare, T.c.bg, 0.15 + 0.6 * (j / Math.max(1, R.length - 1)))) : R[j].color);
      let x = x0; const plan = B.plan;
      if (plan === 'segment') rows.forEach((r, i) => B.schritt(i + 1, String(r.segment)));
      if (plan === 'reihe') R.forEach((s, j) => B.schritt(j + 1, s.label));
      const letzte = [];
      rows.forEach((r, i) => {
        const w = W * tot[i] / all, seg = String(r.segment); let y = bot;
        const stS = plan === 'segment' ? i + 1 : 0;
        B.text({ id: 'seg:' + i, x, y: bot + 10, w, text: seg, size: lab, color: 'muted', align: 'center', maxLines: 2, st: stS, ord: i, role: 'achse', bind: GS.D.cellBind(r, B, 'segment') });
        B.text({ id: 'tot:' + i, x: x - 10, y: top - lab * 2.6, w: w + 20, text: GS.mitEinheit(GS.fmt(tot[i], dec), ein), size: lab, weight: 700, align: 'center', maxLines: 1, st: stS, ord: i });
        B.text({ id: 'tot:' + i + ':p', x: x - 10, y: top - lab * 1.35, w: w + 20, text: B.t('{p} des Markts', { p: GS.fmt(tot[i] / all * 100, 0) + GS.einheitSuffix('%') }), size: sm, color: 'muted', align: 'center', maxLines: 1, st: stS, ord: i });
        R.forEach((s, j) => {
          const v = V[i][j], h = tot[i] ? (bot - top) * v / tot[i] : 0, col = farbe(j), st = plan === 'segment' ? i + 1 : plan === 'reihe' ? j + 1 : 0;
          const base = { st, ord: i + j * 0.1, grp: s.k, kat: seg, tip: GS.tip(seg + ': ' + s.label, [GS.mitEinheit(GS.fmt(v, dec), ein), B.t('{p} des Segments', { p: GS.fmt(tot[i] ? v / tot[i] * 100 : 0, 0) + GS.einheitSuffix('%') })]) };
          if (v != null) B.rect(Object.assign({}, base, { id: 'z:' + i + ':' + s.k, x, y: y - h, w, h: Math.max(0, h - 2), fill: col, ef: 'wachsen', ori: 'unten', bind: GS.D.cellBind(r, B, s.k) }));
          const p = GS.fmt(tot[i] ? v / tot[i] * 100 : 0, 0) + GS.einheitSuffix('%');
          if (v != null && h > sm * 1.5 && GS.textW(p, sm, 700, T) < w - 10) B.text(Object.assign({}, base, { id: 'z:' + i + ':' + s.k + ':t', x, y: y - h, w, h: h - 2, text: p, size: sm, weight: R[j].k === hebeK ? 700 : 400, color: GS.auf(col, T), align: 'center', va: 'middle', dl: 0.3 }));
          if (i === rows.length - 1) letzte.push({ j, y: y - h / 2, h: lab * 1.3, st });
          y -= h;
        });
        x += w + gap;
      });
      GS.entzerren(letzte, top, bot);
      letzte.forEach((l) => B.text({ id: 'leg:' + l.j, x: x1 + 18, y: l.y, vAnchor: 'middle', w: legW - 18, text: R[l.j].label, size: lab, weight: R[l.j].k === hebeK ? 700 : 400, color: R[l.j].k === hebeK ? 'primary' : GS.textFarbe(farbe(l.j), T), maxLines: 1, st: l.st, grp: R[l.j].k, role: 'legende' }));
    }
  });

  /* ================================================================ 71 Portfoliomatrix 3 × 3 */
  GS.modul({
    key: 'portfolio', gruppe: 'entscheidung', name: 'Portfoliomatrix 3 × 3 mit Zielbild', symbol: 'strategie',
    kurz: 'Geschäftsfelder nach Attraktivität und Stärke, Blasengröße nach Umsatz, Normstrategien als Zonen und Bewegung zum Zielbild.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'x', label: 'Stärke (0 bis 100)', typ: 'zahl' }, { k: 'y', label: 'Attraktivität (0 bis 100)', typ: 'zahl' }, { k: 'groesse', label: 'Größe', typ: 'zahl' }, { k: 'zielX', label: 'Ziel Stärke', typ: 'zahl' }, { k: 'zielY', label: 'Ziel Attraktivität', typ: 'zahl' }], pflicht: ['x', 'y'] },
    felder: [{ k: 'xAchse', typ: 'text', label: 'X-Achse', std: 'Wettbewerbsstärke' }, { k: 'yAchse', typ: 'text', label: 'Y-Achse', std: 'Marktattraktivität' }, { k: 'zonen', typ: 'strs', label: 'Normstrategien (; getrennt)', std: 'Investieren und wachsen;Selektiv vorgehen;Ernten oder abgeben' }, { k: 'einheit', typ: 'text', label: 'Einheit der Größe', std: '' }],
    plaene: [['std', 'Raster, Positionen, Zielbild'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei Geschäftsfelder sollen bis 2030 in die Wachstumszone wechseln', untertitel: 'Geschäftsfelder nach Marktattraktivität und Wettbewerbsstärke, Kreisgröße nach Erträgen in Mio. Euro', quelle: 'Strategieklausur 2026, Beispieldaten', kennzeichnung: 'einordnung',
      felder: { einheit: 'Mio. Euro' },
      daten: { spalten: [{ k: 'name', label: 'Geschäftsfeld', typ: 'text' }, { k: 'x', label: 'Stärke', typ: 'zahl' }, { k: 'y', label: 'Attraktivität', typ: 'zahl' }, { k: 'groesse', label: 'Erträge', typ: 'zahl' }, { k: 'zielX', label: 'Ziel Stärke', typ: 'zahl' }, { k: 'zielY', label: 'Ziel Attraktivität', typ: 'zahl' }],
        zeilen: [['Transporter', 78, 58, 420, '', ''], ['Sonderfahrzeuge', 58, 74, 260, 76, 88], ['Immobilien', 70, 35, 180, '', ''], ['Elektrofahrzeuge', 32, 84, 60, 58, 86], ['Digitale Dienste', 22, 66, 25, '', ''], ['Ersatzteilhandel', 28, 22, 40, '', '']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), lab = B.fs('label'), sm = B.fs('klein');
      const zn = GS.strs(B.f('zonen', B.t('Investieren und wachsen;Selektiv vorgehen;Ernten oder abgeben')));
      const zf = [T.seq[2], T.seq[1], T.c.panel3], bx = B.box, ein = B.f('einheit', '');
      const legW = Math.min(420, bx.w * 0.25), ax = GS.clamp(GS.textW(B.f('yAchse', ''), sm, 700, T) + 40, 80, 230), ay = sm * 3.2;
      const h = bx.h - ay, w = Math.min(bx.w - ax - legW - 40, h * 1.75), x0 = bx.x + ax, y0 = bx.y;
      const mitZiel = rows.some((r) => r.zielX !== '' && r.zielX != null), stP = B.plan === 'alles' ? 0 : 1, stZ = B.plan === 'alles' ? 0 : 2;
      if (B.plan !== 'alles') { B.schritt(0, B.t('Normstrategien')); B.schritt(1, B.t('Heutige Position')); if (mitZiel) B.schritt(2, B.t('Zielbild')); }
      GS.range(3).forEach((r) => GS.range(3).forEach((c) => { const sc = c + (2 - r), z = sc >= 3 ? 0 : sc === 2 ? 1 : 2;
        B.rect({ id: 'f:' + r + ':' + c, x: x0 + c * w / 3 + 2, y: y0 + r * h / 3 + 2, w: w / 3 - 4, h: h / 3 - 4, fill: zf[z], st: 0, ord: sc, dim: false, grp: 'zone' + z, ef: 'einblenden' }); }));
      B.line({ id: 'ax', x1: x0, y1: y0 + h + 10, x2: x0 + w, y2: y0 + h + 10, stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, role: 'achse' });
      B.line({ id: 'ay', x1: x0 - 10, y1: y0 + h, x2: x0 - 10, y2: y0, stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, role: 'achse' });
      B.text({ id: 'ax:t', x: x0 + w / 2, y: y0 + h + 22, anchor: 'middle', text: B.f('xAchse', ''), size: lab, weight: 700, color: 'muted', st: 0, dim: false, bind: 'felder.xAchse' });
      [B.t('niedrig'), B.t('hoch')].forEach((t, i) => { B.text({ id: 'ax:' + i, x: x0 + (i ? 2.5 : 0.5) * w / 3, y: y0 + h + 22, anchor: 'middle', text: t, size: sm, color: 'muted', st: 0, dim: false }); B.text({ id: 'ay:' + i, x: bx.x, y: y0 + (i ? 0.5 : 2.5) * h / 3, vAnchor: 'middle', w: ax - 24, text: t, size: sm, color: 'muted', align: 'right', st: 0, dim: false }); });
      B.text({ id: 'ay:t', x: bx.x, y: y0 + h / 2 - sm * 1.4, w: ax - 24, text: B.f('yAchse', ''), size: sm, weight: 700, color: 'muted', align: 'right', maxLines: 2, st: 0, dim: false, bind: 'felder.yAchse' });
      /* Legende rechts: Zonen, Lesehilfe */
      const lx = bx.x + bx.w - legW; let ly = y0 + 10;
      zn.slice(0, 3).forEach((z, i) => { B.rect({ id: 'zl:' + i, x: lx, y: ly, w: 30, h: 30, fill: zf[i], stroke: i === 2 ? 'line' : null, sw: i === 2 ? 1.5 : 0, st: 0, dim: false, role: 'legende', grp: 'zone' + i }); const t = B.text({ id: 'zl:' + i + ':t', x: lx + 44, y: ly + 15, vAnchor: 'middle', w: legW - 44, text: z, size: lab, maxLines: 2, st: 0, dim: false, role: 'legende' }); ly += Math.max(30, t.h) + 20; });
      ly += 16;
      const gName = B.spalten()[3] ? B.spalten()[3].label : B.t('Größe');
      B.circle({ id: 'lg:k', cx: lx + 15, cy: ly + 15, r: 13, fill: 'primary', st: stP, dim: false, role: 'legende' });
      const t1 = B.text({ id: 'lg:k:t', x: lx + 44, y: ly + 15, vAnchor: 'middle', w: legW - 44, text: ein ? B.t('heute; Kreisfläche: {g} in {e}', { g: gName, e: ein }) : B.t('heute; Kreisfläche: {g}', { g: gName }), size: sm, color: 'muted', maxLines: 2, st: stP, dim: false, role: 'legende' }); ly += Math.max(30, t1.h) + 16;
      if (mitZiel) { B.circle({ id: 'lg:z', cx: lx + 15, cy: ly + 15, r: 12, fill: null, stroke: 'primary', sw: 3, dash: 'dash', st: stZ, dim: false, role: 'legende' }); B.text({ id: 'lg:z:t', x: lx + 44, y: ly + 15, vAnchor: 'middle', w: legW - 44, text: B.t('Zielbild'), size: sm, color: 'muted', st: stZ, dim: false, role: 'legende' }); }
      /* Größe ist eine Zusatzangabe: Ohne sie steht die Position trotzdem fest, der Kreis bleibt klein; gemeldet wird nur, wenn andere Zeilen eine Größe haben */
      const ohneG = rows.filter((r) => GS.zahlLesen(r.groesse) == null).length; if (ohneG < rows.length) B.luecke(ohneG);
      GS.D.meldeSkala(B, rows, ['x', 'y', 'zielX', 'zielY'], 0, 100);
      GS.D.meldeNegative(B, rows.filter((r) => GS.num(r.groesse) < 0).length);
      const gmax = Math.max(1, GS.max(rows.map((r) => GS.num(r.groesse)))), rmax = Math.min(w, h) / 9;
      const P = (vx, vy) => [x0 + GS.clamp(GS.num(vx), 0, 100) / 100 * w, y0 + h - GS.clamp(GS.num(vy), 0, 100) / 100 * h];
      const it = rows.map((r, i) => { const [px, py] = P(r.x, r.y), rr = Math.max(10, rmax * Math.sqrt(Math.max(0, GS.num(r.groesse)) / gmax)), z = GS.zahlLesen(r.zielX) != null && GS.zahlLesen(r.zielY) != null ? P(r.zielX, r.zielY) : null; return { r, i, px, py, rr, z, name: String(r.name) }; });
      const belegt = []; it.forEach((x) => { belegt.push({ x: x.px - x.rr, y: x.py - x.rr, w: 2 * x.rr, h: 2 * x.rr }); if (x.z) belegt.push({ x: x.z[0] - x.rr, y: x.z[1] - x.rr, w: 2 * x.rr, h: 2 * x.rr }); });
      it.forEach((x) => {
        const { r, i, px, py, rr, z, name } = x;
        const tip = GS.tip(name, [B.f('xAchse', 'X') + ': ' + GS.fmt(GS.num(r.x)), B.f('yAchse', 'Y') + ': ' + GS.fmt(GS.num(r.y)), GS.zahlLesen(r.groesse) == null ? null : B.t('Größe: {v}', { v: GS.mitEinheit(GS.fmt(GS.num(r.groesse)), ein) })]);
        B.circle({ id: 'b:' + i, cx: px, cy: py, r: rr, fill: 'primary', stroke: 'bg', sw: 3, st: stP, ord: i, ef: 'wachsen', wvon: 0, tip, kat: name, bind: GS.D.cellBind(r, B, 'name') });
        if (z) {
          const [zx, zy] = z, dx = zx - px, dy = zy - py;
          B.circle({ id: 'zb:' + i, cx: zx, cy: zy, r: rr, fill: null, stroke: 'primary', sw: 3, dash: 'dash', st: stZ, ord: i, ef: 'einblenden', dl: 0.5, kat: name, tip: GS.tip(B.t('{n} im Zielbild', { n: name }), [B.f('xAchse', 'X') + ': ' + GS.fmt(GS.num(r.zielX)), B.f('yAchse', 'Y') + ': ' + GS.fmt(GS.num(r.zielY))]) });
          if (Math.hypot(dx, dy) > rr * 1.5) {
            const hor = Math.abs(dx) >= Math.abs(dy), p0 = hor ? [px + Math.sign(dx) * rr, py] : [px, py + Math.sign(dy) * rr];
            const pts = Math.abs(hor ? dy : dx) < rr * 0.6 ? [p0, hor ? [zx - Math.sign(dx) * rr, py] : [px, zy - Math.sign(dy) * rr]] : (hor ? [p0, [zx, py], [zx, zy - Math.sign(dy) * rr]] : [p0, [px, zy], [zx - Math.sign(dx) * rr, zy]]);
            B.poly({ id: 'zp:' + i, pts, stroke: 'primary', sw: 3, arrow: 'end', role: 'connector', st: stZ, ord: i, ef: 'zeichnen', kat: name });
            pts.slice(1).forEach((q, k) => { const a2 = pts[k]; belegt.push({ x: Math.min(a2[0], q[0]) - 3, y: Math.min(a2[1], q[1]) - 3, w: Math.abs(q[0] - a2[0]) + 6, h: Math.abs(q[1] - a2[1]) + 6 }); });
          }
        }
      });
      it.forEach((x) => {
        const tw = GS.textW(x.name, lab, 700, T) + 2, th = lab * 1.25, weg = x.z ? (Math.abs(x.z[0] - x.px) >= Math.abs(x.z[1] - x.py) ? (x.z[0] > x.px ? ['l', 'o', 'u'] : ['r', 'o', 'u']) : (x.z[1] < x.py ? ['u', 'r', 'l'] : ['o', 'r', 'l'])) : null;
        const b = S.platziere(belegt, S.umMarke(x.px, x.py, x.rr, tw, th, weg), { x: x0, y: y0, w, h });
        B.text({ id: 'b:' + x.i + ':t', x: b.x, y: b.y, w: tw, h: th, text: x.name, size: lab, weight: 700, va: 'middle', st: stP, ord: x.i, dl: 0.2, kat: x.name });
      });
    }
  });
})();
