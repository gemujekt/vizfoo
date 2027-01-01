/* vizfoo · Module: Entscheidungsvorlagen, Teil 3 (Beschließen und Umsetzen)
   Kosten des Abwartens, Abhängigkeiten der Entscheidung, Beschlussantrag in Punkten, Mitzeichnung, nächste Schritte nach dem Beschluss. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, E = GS.E, leer = E.leer, fz = E.fz;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel Mio. Euro, Tsd. Euro' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  const liste = (a, B) => (a.length <= 1 ? a.join('') : B.t('{a} und {b}', { a: a.slice(0, -1).join(', '), b: a[a.length - 1] }));
  const STOPT = [['gut', 'erfüllt'], ['warnung', 'in Arbeit'], ['kritisch', 'gefährdet'], ['offen', 'offen']];
  const STW = { gut: 'erfüllt', warnung: 'in Arbeit', kritisch: 'gefährdet', offen: 'offen' };

  /* ================================================================ 230 Kosten des Abwartens */
  GS.modul({
    key: 'verzug', gruppe: 'entscheidung', name: 'Kosten des Abwartens (Verzug der Entscheidung)', symbol: 'frist',
    kurz: 'Was es kostet, nicht zu entscheiden: je Zeitraum die zusätzlichen Kosten, aufgelaufen zur Treppe, mit den Fristen, nach denen Wege verbaut sind; berechnet werden die mittleren Kosten je Zeitraum und der Stand an jeder Frist. Macht die Nulloption „später entscheiden“ sichtbar.',
    daten: { spalten: [{ k: 'zeitpunkt', label: 'Zeitraum', typ: 'text' }, { k: 'kosten', label: 'Zusätzliche Kosten', typ: 'zahl' }], pflicht: ['kosten'] },
    felder: [F.einheit, F.dec,
      { k: 'zeitraum', typ: 'text', label: 'Wort für einen Zeitraum', std: 'Monat', hilfe: 'zum Beispiel Monat, Quartal, Woche' },
      { k: 'fristen', typ: 'liste', label: 'Fristen', hilfe: 'Die Frist liegt am Ende des genannten Zeitraums', sub: [{ k: 'bei', typ: 'text', label: 'Nach Zeitraum (wie in den Daten)' }, { k: 'text', typ: 'text', label: 'Was dann nicht mehr geht' }] },
      { k: 'kennzahlen', typ: 'bool', label: 'Kennzahlen zeigen', std: true }],
    plaene: [['std', 'Kosten je Zeitraum, Fristen, Kennzahlen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Jeder Monat ohne Beschluss kostet im Mittel 0,4 Mio. Euro und gefährdet ab Juni die Frist', untertitel: 'Zusätzliche Kosten bei verschobener Entscheidung, aufgelaufen je Monat in Mio. Euro', quelle: 'Schätzung von Einkauf und Risikomanagement, Beispieldaten', kennzeichnung: 'annahme',
      felder: { einheit: 'Mio. Euro', dec: 1, fristen: [{ bei: 'Feb', text: 'Angebot läuft aus' }, { bei: 'Mai', text: 'Frist der Aufsicht nicht mehr haltbar' }] },
      daten: { spalten: [{ k: 'zeitpunkt', label: 'Monat', typ: 'text' }, { k: 'kosten', label: 'Zusätzliche Kosten', typ: 'zahl' }],
        zeilen: [['Dez', 0.1], ['Jan', 0.1], ['Feb', 0.2], ['Mrz', 0.2], ['Apr', 0.4], ['Mai', 0.4], ['Jun', 0.9], ['Jul', 0.9]] }
    },
    build(g, B) {
      const T = B.T, rows = GS.D.ohneNegative(B, B.zeilen(), 'kosten'); if (!rows.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', ein = B.f('einheit', ''), zr = B.f('zeitraum', B.t('Monat')), n = rows.length;
      const V = rows.map((r) => Math.max(0, GS.num(r.kosten))); let c = 0; const cum = V.map((v) => (c += v)), total = c, kats = rows.map((r) => String(r.zeitpunkt == null ? '' : r.zeitpunkt));
      const dec = B.f('dec', '') === '' ? GS.decFor(V) : B.fn('dec', 1), f = (v) => GS.fmt(v, dec), hell = GS.mix(T.c.primary, T.c.bg, 0.72), akz = T.c.accent;
      const FR = B.liste('fristen').map((q, i) => ({ q, i, idx: kats.indexOf(String(q.bei == null ? '' : q.bei)) }));
      FR.filter((x) => x.idx < 0).forEach((x) => B.warnung('Frist „{f}“: Zeitraum „{z}“ kommt in den Daten nicht vor.', { f: x.q.text || x.q.bei, z: x.q.bei }));
      const Fr = FR.filter((x) => x.idx >= 0).sort((a, b) => a.idx - b.idx), mean = total / n, mi = V.indexOf(Math.max(...V));
      B.legende([{ name: B.t('Neu im {z}', { z: zr }), color: T.c.primary }, { name: B.t('Bis dahin aufgelaufen'), color: hell }].concat(Fr.length ? [{ name: B.t('Frist'), color: akz, marker: 'linie', dash: 'dash' }] : []));
      const box = B.box, kenn = B.fb('kennzahlen', true), kW = kenn ? Math.min(400, box.w * 0.24) : 0, s1 = plan ? 1 : 0, s2 = plan ? 2 : 0, s3 = plan ? (Fr.length ? 3 : 2) : 0;
      if (plan) { B.schritt(1, B.t('Kosten je {z}', { z: zr })); if (Fr.length) B.schritt(2, B.t('Fristen')); if (kenn) B.schritt(s3, B.t('Was das Abwarten kostet')); }
      const [, nhi] = GS.nice(0, Math.max(total, 0.1) * 1.08, 5), tk = GS.ticks(0, nhi, 5), tdec = GS.decFor(tk), tickW = GS.max(tk.map((t) => GS.textW(GS.fmt(t, tdec), sm, 400, T))) + 26;
      const x0 = box.x + tickW, x1 = box.x + box.w - kW - (kenn ? 48 : 0), band = GS.band(n, x0, x1, 0.22), katH = GS.katHoehe(B, kats, band.bw + band.step * 0.2, 2) + 6;
      const fx = (x) => band.pos(x.idx) + band.bw + (band.step - band.bw) / 2;
      Fr.forEach((x, j) => { const nx = j + 1 < Fr.length ? fx(Fr[j + 1]) : x1; x.links = nx - fx(x) < 250 && fx(x) - (j ? fx(Fr[j - 1]) : x0) > nx - fx(x); x.w = Math.max(120, (x.links ? fx(x) - (j && !Fr[j - 1].links ? fx(Fr[j - 1]) : x0) : nx - fx(x)) - 26); x.h = B.mass(String(x.q.text || ''), lab, 700, x.w).h; });
      const fristH = Fr.length ? Math.max(...Fr.map((x) => x.h)) + sm * 1.35 + 14 : 0, top = box.y + fristH + sm * 1.6, bot = box.y + box.h - katH, ys = GS.lin(0, nhi, bot, top);
      GS.wertAchse(B, ys, x0 - 6, tk, { dec: tdec });
      tk.forEach((t, i) => { if (t > 0) B.line({ id: 'gr:' + i, x1: x0, y1: ys(t), x2: x1, y2: ys(t), stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster' }); });
      GS.katAchse(B, kats, band, bot, { bind: (i) => D.cellBind(rows[i], B, 'zeitpunkt') });
      rows.forEach((r, i) => {
        const x = band.pos(i), vor = i ? cum[i - 1] : 0, base = { st: s1, ord: i, dl: 0.06 * i, kat: kats[i], tip: GS.tip(kats[i], [B.t('Neu: {v}', { v: fz(V[i], dec, ein) }), B.t('Aufgelaufen: {v}', { v: fz(cum[i], dec, ein) })]) };
        if (vor > 0) B.rect(Object.assign({}, base, { id: 'v:' + i, x, y: ys(vor), w: band.bw, h: bot - ys(vor), fill: hell, ef: 'wachsen', ori: 'unten', ankerY: bot }));
        if (V[i] > 0) B.rect(Object.assign({}, base, { id: 'k:' + i, x, y: ys(cum[i]), w: band.bw, h: ys(vor) - ys(cum[i]), fill: 'primary', ef: 'wachsen', ori: 'unten', ankerY: ys(vor), dl: base.dl + 0.2, bind: D.cellBind(r, B, 'kosten') }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':t', x: x - 20, y: ys(cum[i]) - sm * 1.4, w: band.bw + 40, text: '+' + f(V[i]), size: sm, weight: 700, color: 'text', align: 'center', maxLines: 1, dl: base.dl + 0.4 }));
      });
      B.line({ id: 'basis', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      Fr.forEach((x, j) => {
        const lx = fx(x), b = { st: s2, ord: j, dl: 0.2 * j, dim: false, role: 'referenz', tip: GS.tip(B.t('Frist nach {k}', { k: kats[x.idx] }), [x.q.text, B.t('Bis dahin aufgelaufen: {v}', { v: fz(cum[x.idx], dec, ein) })]) };
        B.line(Object.assign({}, b, { id: 'f:' + j, x1: lx, y1: box.y, x2: lx, y2: bot, stroke: 'accent', sw: 3, dash: 'dash', ef: 'aufdecken', ori: 'oben' }));
        const tx = x.links ? lx - 14 - x.w : lx + 14, al = x.links ? 'right' : 'left';
        B.text(Object.assign({}, b, { id: 'f:' + j + ':t', x: tx, y: box.y, w: x.w, text: String(x.q.text || ''), size: lab, weight: 700, color: 'title', align: al, dl: b.dl + 0.2, bind: 'felder.fristen.' + x.i + '.text' }));
        B.text(Object.assign({}, b, { id: 'f:' + j + ':s', x: tx, y: box.y + x.h + 2, w: x.w, text: B.t('nach {k}: {v}', { k: kats[x.idx], v: fz(cum[x.idx], dec, ein) }), size: sm, color: 'muted', align: al, maxLines: 1, dl: b.dl + 0.3 }));
      });
      if (kenn) {
        const kx = box.x + box.w - kW, big = B.fs(44), pad = 26, items = [[B.t('Je {z} ohne Beschluss, im Mittel', { z: zr }), fz(mean, Math.max(dec, 1), ein), 'primary'], [B.t('Aufgelaufen bis {k}', { k: kats[n - 1] }), fz(total, dec, ein), 'title'],
          Fr.length ? [B.t('Bis zur ersten Frist nach {k}', { k: kats[Fr[0].idx] }), fz(cum[Fr[0].idx], dec, ein), 'title'] : [B.t('Teuerster {z}: {k}', { z: zr, k: kats[mi] }), fz(V[mi], dec, ein), 'title']];
        const ih = items.map((it) => B.mass(it[0], sm, 400, kW - 2 * pad).h + big * 1.22), gapI = 26, ph = Math.min(box.h, GS.sum(ih) + gapI * (items.length - 1) + 2 * pad);
        B.rect({ id: 'kz:f', x: kx, y: box.y, w: kW, h: ph, fill: 'panel2', stroke: 'primary', sw: 2, rx: 6, st: s3, ord: 0, dim: false });
        let y = box.y + pad;
        items.forEach((it, i) => {
          const t = B.text({ id: 'kz:' + i + ':t', x: kx + pad, y, w: kW - 2 * pad, text: it[0], size: sm, color: 'muted', st: s3, ord: i + 1, dl: 0.15 * i, dim: false });
          B.text({ id: 'kz:' + i, x: kx + pad, y: t.y + t.h + 2, w: kW - 2 * pad, text: it[1], size: big, weight: 700, color: it[2] === 'primary' ? GS.textFarbe(T.c.primary, T, T.c.panel2) : 'title', maxLines: 1, st: s3, ord: i + 1, dl: 0.15 * i + 0.1, dim: false });
          y += ih[i] + gapI;
          if (i < items.length - 1) B.line({ id: 'kz:' + i + ':l', x1: kx + pad, y1: y - gapI / 2, x2: kx + kW - pad, y2: y - gapI / 2, stroke: 'line', sw: 1.5, st: s3, ord: i + 1, dim: false, role: 'tabelle' });
        });
      }
    }
  });

  /* ================================================================ 231 Abhängigkeiten der Entscheidung */
  GS.modul({
    key: 'vorbedingungen', gruppe: 'entscheidung', name: 'Abhängigkeiten der Entscheidung (davor und danach)', symbol: 'entscheidung',
    kurz: 'Links die Voraussetzungen, die vor dem Beschluss geklärt sein müssen, mit Status in Form und Wort; in der Mitte die Entscheidung mit Termin und Stand der Voraussetzungen; rechts die Folgeschritte, die der Beschluss auslöst. Zeigt, ob das Gremium heute entscheiden kann und was danach in Gang kommt.',
    felder: [
      { k: 'entscheidung', typ: 'area', label: 'Entscheidung', std: '', hilfe: 'Was beschlossen werden soll, kurz' }, { k: 'termin', typ: 'text', label: 'Gremium und Termin', std: '' },
      { k: 'vor', typ: 'liste', label: 'Voraussetzungen', sub: [{ k: 'titel', typ: 'text', label: 'Voraussetzung' }, { k: 'wer', typ: 'text', label: 'Zuständig' }, { k: 'status', typ: 'auswahl', label: 'Status', opt: STOPT }, { k: 'bis', typ: 'text', label: 'Bis wann' }] },
      { k: 'nach', typ: 'liste', label: 'Folgeschritte', sub: [{ k: 'titel', typ: 'text', label: 'Folgeschritt' }, { k: 'wer', typ: 'text', label: 'Zuständig' }, { k: 'wann', typ: 'text', label: 'Wann' }] },
      { k: 'titelVor', typ: 'text', label: 'Überschrift links', std: 'Muss vorher geklärt sein' }, { k: 'titelMitte', typ: 'text', label: 'Zeile über der Entscheidung', std: 'Entscheidung' }, { k: 'titelNach', typ: 'text', label: 'Überschrift rechts', std: 'Wird dadurch ausgelöst' }],
    plaene: [['std', 'Entscheidung, Voraussetzungen, Folgeschritte'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei Voraussetzungen sind noch offen, danach löst der Beschluss vier Folgeschritte aus', untertitel: 'Abhängigkeiten der Entscheidung zum Ausweichbetrieb, Stand 3. November 2026', quelle: 'Projektbüro, Beispielinhalte',
      felder: { entscheidung: 'Aufbau des zweiten Cloud-Standorts beschließen', termin: 'Vorstand am 18. November 2026',
        vor: [{ titel: 'Verbindliches Angebot des Anbieters', wer: 'Einkauf', status: 'gut', bis: 'liegt vor' }, { titel: 'Aufsicht bestätigt die Cloud-Region', wer: 'Compliance', status: 'gut', bis: 'liegt vor' }, { titel: 'Budget 2027 ist eingeplant', wer: 'Finanzen', status: 'warnung', bis: 'bis 10. November' }, { titel: 'Betriebsrat ist zur Rufbereitschaft gehört', wer: 'Personal', status: 'offen', bis: 'bis 14. November' }],
        nach: [{ titel: 'Projektteam freistellen', wer: 'IT-Leitung', wann: 'Dezember 2026' }, { titel: 'Vertrag mit dem Anbieter schließen', wer: 'Einkauf', wann: 'Januar 2027' }, { titel: 'Auslagerung der Aufsicht anzeigen', wer: 'Compliance', wann: 'Februar 2027' }, { titel: 'Altes Notfallkonzept ablösen', wer: 'Notfallmanagement', wann: 'Juni 2027' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, VOR = B.liste('vor'), NACH = B.liste('nach'), ent = B.f('entscheidung', ''); if (!VOR.length && !NACH.length && !ent) return B.warnung('Keine Inhalte.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan === 'std', on = T.c.onPrimary, s1 = plan ? 1 : 0, s2 = plan ? (VOR.length ? 2 : 1) : 0;
      const stat = (v) => (v.status && T.status[v.status] ? v.status : 'offen'), ok = VOR.filter((v) => stat(v) === 'gut'), off = VOR.filter((v) => stat(v) !== 'gut');
      if (plan) { B.schritt(0, B.f('titelMitte', B.t('Entscheidung'))); if (VOR.length) B.schritt(1, B.f('titelVor', B.t('Muss vorher geklärt sein'))); if (NACH.length) B.schritt(s2, B.f('titelNach', B.t('Wird dadurch ausgelöst'))); }
      const kw = { a: ok.length, n: VOR.length, l: liste(off.map((v) => (v.bis ? B.t('„{t}“ ({b})', { t: String(v.titel || ''), b: v.bis }) : B.t('„{t}“', { t: String(v.titel || '') }))), B) };
      const kern = [VOR.length ? (off.length ? (off.length === 1 ? B.t('{a} von {n} Voraussetzungen sind erfüllt; offen ist noch {l}.', kw) : B.t('{a} von {n} Voraussetzungen sind erfüllt; offen sind noch {l}.', kw)) : B.t('Alle {n} Voraussetzungen sind erfüllt: Das Gremium kann entscheiden.', kw)) : '',
        NACH.length ? (NACH.length === 1 ? B.t('Der Beschluss löst einen Folgeschritt aus.') : B.t('Der Beschluss löst {n} Folgeschritte aus.', { n: NACH.length })) : ''].filter(Boolean).join(' ');
      const kH = kern ? E.kernH(B, kern, box.w) + 24 : 0, hA = box.h - kH, wC = Math.min(420, box.w * 0.25), gC = 92, wS = (box.w - wC - 2 * gC) / 2, xC = box.x + wS + gC, xR = xC + wC + gC, cg = 12;
      const yk = Math.max(VOR.length ? S.kopf(B, 'kv', box.x, box.y, wS, B.f('titelVor', B.t('Muss vorher geklärt sein')), { st: s1 }, { bind: 'felder.titelVor' }) : box.y, NACH.length ? S.kopf(B, 'kn', xR, box.y, wS, B.f('titelNach', B.t('Wird dadurch ausgelöst')), { st: s2 }, { bind: 'felder.titelNach' }) : box.y) + 18;
      const hoehe = (m) => (m ? Math.min(128, (box.y + hA - yk - cg * (m - 1)) / m) : 0), hV = hoehe(VOR.length), hN = hoehe(NACH.length), blockH = Math.max(VOR.length * hV + cg * Math.max(0, VOR.length - 1), NACH.length * hN + cg * Math.max(0, NACH.length - 1), 200);
      const yV = (i) => yk + (blockH - (VOR.length * hV + cg * (VOR.length - 1))) / 2 + i * (hV + cg), yN = (i) => yk + (blockH - (NACH.length * hN + cg * (NACH.length - 1))) / 2 + i * (hN + cg), cyC = yk + blockH / 2;
      /* Mitte: die Entscheidung */
      const pad = 26, eh = B.mass(ent, txt, 700, wC - 2 * pad).h, term = B.f('termin', ''), th = term ? B.mass(term, sm, 400, wC - 2 * pad - 34).h : 0, gate = VOR.length ? 22 + sm * 1.4 + 22 : 0;
      const hC = Math.min(blockH, Math.ceil(pad + 50 + 14 + sm * 1.4 + eh + (term ? 14 + Math.max(th, 28) : 0) + gate + pad)), yC = cyC - hC / 2, mb = { st: 0, dim: false };
      B.rect(Object.assign({}, mb, { id: 'e:f', x: xC, y: yC, w: wC, h: hC, fill: 'primary', rx: 8, ef: 'wachsen', ori: 'mitte', wvon: 0.85, tip: GS.tip(B.f('titelMitte', B.t('Entscheidung')), [ent, term, VOR.length ? B.t('{a} von {n} Voraussetzungen erfüllt', { a: ok.length, n: VOR.length }) : null]) }));
      B.icon(Object.assign({}, mb, { id: 'e:i', x: xC + pad, y: yC + pad, s: 50, ref: 'entscheidung', color: on, dl: 0.2 }));
      let y = yC + pad + 50 + 14;
      B.text(Object.assign({}, mb, { id: 'e:k', x: xC + pad, y, w: wC - 2 * pad, text: B.f('titelMitte', B.t('Entscheidung')), size: sm, weight: 700, color: on, maxLines: 1, dl: 0.2, bind: 'felder.titelMitte' })); y += sm * 1.4;
      B.text(Object.assign({}, mb, { id: 'e', x: xC + pad, y, w: wC - 2 * pad, h: eh + 2, text: ent, size: txt, weight: 700, color: on, dl: 0.3, bind: 'felder.entscheidung' })); y += eh;
      if (term) { y += 14; B.icon(Object.assign({}, mb, { id: 'e:ti', x: xC + pad, y: y + (Math.max(th, 28) - 26) / 2, s: 26, ref: 'frist', color: on, dl: 0.4 })); B.text(Object.assign({}, mb, { id: 'e:t', x: xC + pad + 34, y, w: wC - 2 * pad - 34, h: Math.max(th, 28), text: term, size: sm, color: on, va: 'middle', dl: 0.4, bind: 'felder.termin' })); y += Math.max(th, 28); }
      if (VOR.length) {
        y += 22; const gb = { st: s1, dim: false, ord: VOR.length + 2 }, sg = 6, sw = (wC - 2 * pad - sg * (VOR.length - 1)) / VOR.length;
        B.text(Object.assign({}, gb, { id: 'e:g', x: xC + pad, y, w: wC - 2 * pad, text: B.t('{a} von {n} Voraussetzungen erfüllt', { a: ok.length, n: VOR.length }), size: sm, weight: 700, color: on, maxLines: 1 })); y += sm * 1.4 + 4;
        VOR.map((v, i) => [stat(v) === 'gut', i]).sort((a, b) => (b[0] - a[0]) || (a[1] - b[1])).forEach((q, i) => B.rect(Object.assign({}, gb, { id: 'e:g' + i, x: xC + pad + i * (sw + sg), y, w: sw, h: 12, rx: 3, fill: q[0] ? on : null, stroke: on, sw: q[0] ? 0 : 2, op: q[0] ? 1 : 0.7, dl: 0.1 * i, ef: 'einblenden' })));
      }
      /* links: Voraussetzungen, über eine gemeinsame Schiene zur Entscheidung */
      const bxL = xC - gC / 2, bxR = xC + wC + gC / 2;
      VOR.forEach((v, i) => {
        const yy = yV(i), cy = yy + hV / 2, s = stat(v), base = { st: s1, ord: i, dl: 0.08 * i, grp: 'v' + i, kat: B.t(STW[s]), tip: GS.tip(String(v.titel || ''), [B.t(STW[s]), v.wer ? B.t('Zuständig: {w}', { w: v.wer }) : null, v.bis]) }, sub = [v.wer, v.bis].filter(Boolean).join(' · '), wW = GS.textW(B.t('in Arbeit'), sm, 700, T) + 10;
        B.rect(Object.assign({}, base, { id: 'v:' + i + ':f', x: box.x, y: yy, w: wS, h: hV, fill: 'panel2', rx: 5 }));
        GS.statusMarke(B, 'v:' + i + ':s', box.x + 30, cy, s, Object.assign({}, base, { bind: 'felder.vor.' + i + '.status' }), 12);
        const th2 = B.mass(String(v.titel || ''), lab, 700, wS - 62 - wW - 22).h, sh = sub ? sm * 1.3 : 0, oy = cy - (th2 + sh) / 2;
        B.text(Object.assign({}, base, { id: 'v:' + i, x: box.x + 62, y: oy, w: wS - 62 - wW - 22, h: Math.min(th2, hV - sh - 8), text: String(v.titel || ''), size: lab, weight: 700, color: 'text', bind: 'felder.vor.' + i + '.titel' }));
        if (sub) B.text(Object.assign({}, base, { id: 'v:' + i + ':u', x: box.x + 62, y: oy + th2 + 2, w: wS - 62 - 16, text: sub, size: sm, color: 'muted', maxLines: 1 }));
        B.text(Object.assign({}, base, { id: 'v:' + i + ':w', x: box.x + wS - wW - 14, y: oy + (lab - sm) * 0.6, w: wW, text: B.t(STW[s]), size: sm, weight: 700, color: s === 'gut' ? 'muted' : 'text', align: 'right', maxLines: 1 }));
        B.line(Object.assign({}, base, { id: 'v:' + i + ':c', x1: box.x + wS, y1: cy, x2: bxL, y2: cy, stroke: 'lineStrong', sw: 2, dash: s === 'gut' ? undefined : 'fein', role: 'connector', ef: 'zeichnen', dl: base.dl + 0.2 }));
      });
      if (VOR.length) {
        const ys = VOR.map((v, i) => yV(i) + hV / 2).concat([cyC]);
        B.line({ id: 'busL', x1: bxL, y1: Math.min(...ys), x2: bxL, y2: Math.max(...ys), stroke: 'lineStrong', sw: 2, st: s1, ord: VOR.length, role: 'connector', ef: 'aufdecken', ori: 'oben', dl: 0.4 });
        B.line({ id: 'busL:z', x1: bxL, y1: cyC, x2: xC - 4, y2: cyC, stroke: 'lineStrong', sw: 2, arrow: 'end', st: s1, ord: VOR.length + 1, role: 'connector', ef: 'zeichnen', dl: 0.6 });
      }
      if (NACH.length) {
        const ys = NACH.map((v, i) => yN(i) + hN / 2).concat([cyC]);
        B.line({ id: 'busR:a', x1: xC + wC, y1: cyC, x2: bxR, y2: cyC, stroke: 'lineStrong', sw: 2, st: s2, ord: 0, role: 'connector', ef: 'zeichnen' });
        B.line({ id: 'busR', x1: bxR, y1: Math.min(...ys), x2: bxR, y2: Math.max(...ys), stroke: 'lineStrong', sw: 2, st: s2, ord: 1, role: 'connector', ef: 'aufdecken', ori: 'oben', dl: 0.2 });
      }
      NACH.forEach((v, i) => {
        const yy = yN(i), cy = yy + hN / 2, base = { st: s2, ord: i + 2, dl: 0.3 + 0.08 * i, grp: 'n' + i, tip: GS.tip(String(v.titel || ''), [v.wer ? B.t('Zuständig: {w}', { w: v.wer }) : null, v.wann]) }, sub = [v.wer, v.wann].filter(Boolean).join(' · ');
        B.line(Object.assign({}, base, { id: 'n:' + i + ':c', x1: bxR, y1: cy, x2: xR - 4, y2: cy, stroke: 'lineStrong', sw: 2, arrow: 'end', role: 'connector', ef: 'zeichnen' }));
        B.rect(Object.assign({}, base, { id: 'n:' + i + ':f', x: xR, y: yy, w: wS, h: hN, fill: 'panel2', rx: 5, dl: base.dl + 0.1 }));
        S.nummer(B, 'n:' + i, xR + 16, cy - 20, i + 1, Object.assign({}, base, { dl: base.dl + 0.15 }), { s: 40 });
        const th2 = B.mass(String(v.titel || ''), lab, 700, wS - 90).h, sh = sub ? sm * 1.3 : 0, oy = cy - (th2 + sh) / 2;
        B.text(Object.assign({}, base, { id: 'n:' + i, x: xR + 72, y: oy, w: wS - 90, h: Math.min(th2, hN - sh - 8), text: String(v.titel || ''), size: lab, weight: 700, color: 'text', dl: base.dl + 0.15, bind: 'felder.nach.' + i + '.titel' }));
        if (sub) B.text(Object.assign({}, base, { id: 'n:' + i + ':u', x: xR + 72, y: oy + th2 + 2, w: wS - 90, text: sub, size: sm, color: 'muted', maxLines: 1, dl: base.dl + 0.2 }));
      });
      if (kern) E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: s2, ord: NACH.length + 3, dim: false }, { unten: true });
    }
  });

  /* ================================================================ 232 Beschlussantrag in Punkten */
  const ART = { beschluss: 'Beschluss', auftrag: 'Auftrag', kenntnis: 'Kenntnisnahme' };
  GS.modul({
    key: 'beschlusspunkte', gruppe: 'entscheidung', name: 'Beschlussantrag in Punkten', symbol: 'gremium',
    kurz: 'Der Beschlusstext als nummerierte Punkte, je Punkt die Art (Beschluss, Auftrag, Kenntnisnahme), der Betrag, die verantwortliche Stelle und die Frist; die Beträge werden zur Freigabesumme addiert. Die Folie, über die das Gremium am Ende abstimmt.',
    felder: [
      { k: 'einleitung', typ: 'text', label: 'Einleitung', std: 'Das Gremium beschließt:', hilfe: 'zum Beispiel „Der Vorstand beschließt:“' },
      { k: 'punkte', typ: 'liste', label: 'Beschlusspunkte', sub: [{ k: 'art', typ: 'auswahl', label: 'Art', opt: [['beschluss', 'Beschluss'], ['auftrag', 'Auftrag'], ['kenntnis', 'Kenntnisnahme']] }, { k: 'text', typ: 'area', label: 'Wortlaut als ganzer Satz' }, { k: 'betrag', typ: 'zahl', label: 'Betrag' }, { k: 'wer', typ: 'text', label: 'Verantwortlich' }, { k: 'frist', typ: 'text', label: 'Bis wann' }] },
      F.einheit, F.dec, { k: 'summeText', typ: 'text', label: 'Beschriftung der Summe', std: 'Freigabe gesamt' }],
    plaene: [['punkt', 'Punkt für Punkt, dann die Summe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Vorstand soll den Aufbau beschließen und 1,8 Mio. Euro für 2027 freigeben', untertitel: 'Beschlussantrag zum Ausweichbetrieb der Auftragsabwicklung, Sitzung am 18. November 2026', quelle: 'Vorlage für die Vorstandssitzung, Beispielinhalte', kennzeichnung: 'vorschlag',
      felder: { einleitung: 'Der Vorstand beschließt:', einheit: 'Mio. Euro', dec: 1,
        punkte: [{ art: 'beschluss', text: 'Der Ausweichbetrieb wird an einem zweiten Cloud-Standort aufgebaut.', betrag: '', wer: 'IT-Leitung', frist: 'Mai 2027' },
          { art: 'beschluss', text: 'Für den Aufbau werden einmalig 0,6 Mio. Euro freigegeben.', betrag: 0.6, wer: 'Finanzen', frist: 'sofort' },
          { art: 'beschluss', text: 'Für den Betrieb im Jahr 2027 werden 1,2 Mio. Euro freigegeben.', betrag: 1.2, wer: 'Finanzen', frist: 'Budget 2027' },
          { art: 'auftrag', text: 'Der Einkauf verhandelt den Vertrag mit Ausstieg in zwölf Monaten.', betrag: '', wer: 'Einkauf', frist: 'Januar 2027' },
          { art: 'kenntnis', text: 'Der Aufsichtsrat wird über den ersten Umschalttest unterrichtet.', betrag: '', wer: 'Vorstandsstab', frist: 'Juli 2027' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, P = B.liste('punkte'); if (!P.length) return B.warnung('Keine Beschlusspunkte.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan === 'punkt', n = P.length, ein = B.f('einheit', ''), einl = B.f('einleitung', '');
      const art = (p) => (ART[p.art] ? p.art : 'beschluss'), betr = P.map((p) => (leer(p.betrag) ? null : GS.num(p.betrag))), mitB = betr.some((b) => b != null), sum = GS.sum(betr.map((b) => b || 0));
      const dec = B.f('dec', '') === '' ? GS.decFor(betr.filter((b) => b != null)) : B.fn('dec', 1), mitW = P.some((p) => p.wer), mitF = P.some((p) => p.frist), stE = plan ? n + 1 : 0;
      if (plan) { P.forEach((p, i) => B.schritt(i + 1, B.t('Punkt {n}: {a}', { n: i + 1, a: B.t(ART[art(p)]) }))); B.schritt(stE, B.f('summeText', B.t('Freigabe gesamt'))); }
      let y = box.y;
      if (einl) {
        B.icon({ id: 'ein:i', x: box.x, y: y + 2, s: 40, ref: 'gremium', st: 0, dim: false });
        const t = B.text({ id: 'ein', x: box.x + 56, y: y + 4, w: box.w - 56, text: einl, size: txt, weight: 700, color: 'title', maxLines: 2, st: 0, dim: false, bind: 'felder.einleitung' }); y = Math.max(y + 44, t.y + t.h) + 16;
      }
      const cNr = 60, cArt = Math.max(...Object.keys(ART).filter((a) => P.some((p) => art(p) === a)).map((a) => E.pilleW(B, B.t(ART[a])))) + 26, kB = ein ? B.t('Betrag in {e}', { e: ein }) : B.t('Betrag'), cB = mitB ? Math.max(150, GS.textW(kB, sm, 700, T) + 50) : 0;
      const cW = mitW ? Math.min(280, GS.max(P.map((p) => GS.textW(String(p.wer || ''), lab, 400, T))) + 34) : 0, cF = mitF ? Math.min(240, GS.max(P.map((p) => GS.textW(String(p.frist || ''), lab, 400, T))) + 20) : 0, cT = box.w - cNr - cArt - cB - cW - cF;
      const xArt = box.x + cNr, xT = xArt + cArt, xB = xT + cT, xW = xB + cB, xF = xW + cW, kopfH = sm * 1.5 + 12, fussH = 70;
      E.kopf(B, 'k:t', xT, y, cT - 24, B.t('Wortlaut'), { st: 0, dim: false }, { maxLines: 1 });
      if (mitB) E.kopf(B, 'k:b', xB, y, cB - 26, kB, { st: 0, dim: false }, { align: 'right', maxLines: 1 });
      if (mitW) E.kopf(B, 'k:w', xW, y, cW - 16, B.t('Verantwortlich'), { st: 0, dim: false }, { maxLines: 1 });
      if (mitF) E.kopf(B, 'k:f', xF, y, cF, B.t('Bis wann'), { st: 0, dim: false }, { maxLines: 1 });
      y += kopfH; B.line({ id: 'kopf:l', x1: box.x, y1: y - 4, x2: box.x + box.w, y2: y - 4, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      const need = P.map((p) => Math.max(78, B.mass(String(p.text || ''), lab, 400, cT - 28).h + 34)), avail = box.y + box.h - y - fussH - 14, fak = Math.min(1.3, avail / GS.sum(need)), rh = need.map((h) => h * fak);
      P.forEach((p, i) => {
        const a = art(p), cy = y + rh[i] / 2, base = { st: plan ? i + 1 : 0, ord: i, grp: 'p' + i, kat: B.t(ART[a]), tip: GS.tip(B.t('Punkt {n} ({a})', { n: i + 1, a: B.t(ART[a]) }), [p.text, betr[i] != null ? B.t('Betrag: {v}', { v: fz(betr[i], dec, ein) }) : null, p.wer ? B.t('Verantwortlich: {w}', { w: p.wer }) : null, p.frist]) };
        S.nummer(B, 'p:' + i, box.x + 4, cy - 21, i + 1, base, { s: 42, fill: a === 'beschluss' ? 'primary' : 'lineStrong' });
        E.pille(B, 'p:' + i + ':a', xArt + 6, cy - Math.round(sm * 0.85), B.t(ART[a]), Object.assign({}, base, { dl: 0.1, bind: 'felder.punkte.' + i + '.art' }), a === 'beschluss' ? {} : { fill: null, stroke: a === 'auftrag' ? 'primary' : 'lineStrong', color: a === 'auftrag' ? GS.textFarbe(T.c.primary, T) : T.c.muted });
        B.text(Object.assign({}, base, { id: 'p:' + i, x: xT, y: y + 6, w: cT - 28, h: rh[i] - 12, text: String(p.text || ''), size: lab, color: 'text', va: 'middle', dl: 0.15, bind: 'felder.punkte.' + i + '.text' }));
        if (betr[i] != null) B.text(Object.assign({}, base, { id: 'p:' + i + ':b', x: xB, y: cy, vAnchor: 'middle', w: cB - 26, text: GS.fmt(betr[i], dec), size: txt, weight: 700, color: 'title', align: 'right', maxLines: 1, dl: 0.2, bind: 'felder.punkte.' + i + '.betrag' }));
        if (p.wer) B.text(Object.assign({}, base, { id: 'p:' + i + ':w', x: xW, y: y + 6, w: cW - 16, h: rh[i] - 12, text: String(p.wer), size: lab, color: 'text', va: 'middle', maxLines: 2, dl: 0.2, bind: 'felder.punkte.' + i + '.wer' }));
        if (p.frist) B.text(Object.assign({}, base, { id: 'p:' + i + ':f', x: xF, y: y + 6, w: cF, h: rh[i] - 12, text: String(p.frist), size: lab, color: 'muted', va: 'middle', maxLines: 2, dl: 0.2, bind: 'felder.punkte.' + i + '.frist' }));
        y += rh[i];
        B.line({ id: 'p:' + i + ':l', x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
      });
      const zahl = (a) => P.filter((p) => art(p) === a).length, zB = zahl('beschluss'), zA = zahl('auftrag'), zK = zahl('kenntnis');
      const zus = [zB ? B.tn(zB, 'ein Beschluss', '{n} Beschlüsse') : null, zA ? B.tn(zA, 'ein Auftrag', '{n} Aufträge') : null, zK ? B.tn(zK, 'eine Kenntnisnahme', '{n} Kenntnisnahmen') : null].filter(Boolean), fy = y + 14, fb = { st: stE, dim: false };
      B.rect(Object.assign({}, fb, { id: 'sum:f', x: box.x, y: fy, w: box.w, h: fussH, fill: 'panel2', stroke: 'primary', sw: 2, rx: 4, ord: 0 }));
      B.text(Object.assign({}, fb, { id: 'sum:n', x: box.x + 26, y: fy, w: box.w * 0.5, h: fussH, text: B.t('Zur Abstimmung: {z}', { z: liste(zus, B) }), size: lab, weight: 700, color: 'text', va: 'middle', maxLines: 2, ord: 1 }));
      if (mitB) {
        const st = fz(sum, dec, ein), sw = GS.textW(st, B.fs(36), 700, T);
        B.text(Object.assign({}, fb, { id: 'sum', x: box.x + box.w - 26 - sw - 2, y: fy, w: sw + 2, h: fussH, text: st, size: B.fs(36), weight: 700, color: GS.textFarbe(T.c.primary, T, T.c.panel2), va: 'middle', align: 'right', maxLines: 1, ord: 2, ef: 'zaehlen', zahl: { wert: sum, dec, suffix: GS.einheitSuffix(ein) } }));
        B.text(Object.assign({}, fb, { id: 'sum:t', x: box.x + box.w * 0.5 + 26, y: fy, w: box.w * 0.5 - 26 - sw - 26 - 22, h: fussH, text: B.f('summeText', B.t('Freigabe gesamt')), size: lab, color: 'muted', va: 'middle', align: 'right', maxLines: 1, ord: 2, bind: 'felder.summeText' }));
      }
    }
  });

  /* ================================================================ 233 Abstimmungsstand und Mitzeichnung */
  const VOT = { zustimmung: ['Zustimmung', 'gut'], auflage: ['mit Auflage', 'warnung'], offen: ['offen', 'offen'], ablehnung: ['Ablehnung', 'kritisch'] }, VKEYS = ['zustimmung', 'auflage', 'offen', 'ablehnung'];
  /* Anzahl je Votum in der Legende, mit Einzahl und Mehrzahl */
  const VLEG = { zustimmung: ['1 Zustimmung', '{n} Zustimmungen'], auflage: ['1 mit Auflage', '{n} mit Auflage'], offen: ['1 offen', '{n} offen'], ablehnung: ['1 Ablehnung', '{n} Ablehnungen'] };
  GS.modul({
    key: 'mitzeichnung', gruppe: 'entscheidung', name: 'Abstimmungsstand und Mitzeichnung', symbol: 'gremium',
    kurz: 'Welche Stellen die Vorlage mitgezeichnet haben: Votum je Stelle in Form und Wort (Zustimmung, mit Auflage, offen, Ablehnung), Auflage oder Anmerkung, Datum; oben der Stand als Leiste mit Anzahl je Votum. Zeigt dem Gremium, wie abgestimmt die Vorlage ist.',
    felder: [
      { k: 'stellen', typ: 'liste', label: 'Stellen', sub: [{ k: 'stelle', typ: 'text', label: 'Stelle' }, { k: 'person', typ: 'text', label: 'Funktion oder Person' }, { k: 'votum', typ: 'auswahl', label: 'Votum', opt: VKEYS.map((k) => [k, VOT[k][0]]) }, { k: 'anmerkung', typ: 'text', label: 'Auflage oder Anmerkung' }, { k: 'datum', typ: 'text', label: 'Datum' }] },
      { k: 'sortieren', typ: 'bool', label: 'Offene und ablehnende Stellen zuerst', std: false }, { k: 'kernsatz', typ: 'bool', label: 'Kernsatz zeigen', std: true }],
    plaene: [['std', 'Stand, dann die Stellen'], ['zeile', 'Stelle für Stelle'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Sechs von sieben Stellen haben mitgezeichnet, offen ist nur der Betriebsrat', untertitel: 'Abstimmungsstand der Vorlage zum Ausweichbetrieb, Stand 6. November 2026', quelle: 'Umlauf des Vorstandsstabs, Beispielinhalte',
      felder: { stellen: [
        { stelle: 'Auftragsabwicklung', person: 'Bereichsleitung', votum: 'zustimmung', anmerkung: '', datum: '3. November' }, { stelle: 'IT-Betrieb', person: 'Leitung Betrieb', votum: 'zustimmung', anmerkung: '', datum: '4. November' },
        { stelle: 'Informationssicherheit', person: 'Leitung', votum: 'auflage', anmerkung: 'Verschlüsselung mit eigenen Schlüsseln', datum: '5. November' }, { stelle: 'Compliance', person: 'Leitung', votum: 'auflage', anmerkung: 'Auslagerung vor Vertragsschluss anzeigen', datum: '5. November' },
        { stelle: 'Finanzen', person: 'Leitung Controlling', votum: 'zustimmung', anmerkung: 'Budget 2027 ist angepasst', datum: '6. November' }, { stelle: 'Einkauf', person: 'Leitung', votum: 'zustimmung', anmerkung: '', datum: '6. November' },
        { stelle: 'Betriebsrat', person: 'Vorsitz', votum: 'offen', anmerkung: 'Anhörung am 14. November', datum: '' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan;
      let L = B.liste('stellen').map((s, i) => ({ s, i, v: VOT[s.votum] ? s.votum : 'offen' })); if (!L.length) return B.warnung('Keine Stellen.');
      if (B.fb('sortieren', false)) { const rang = { ablehnung: 0, offen: 1, auflage: 2, zustimmung: 3 }; L = L.map((x, j) => [x, j]).sort((a, b) => (rang[a[0].v] - rang[b[0].v]) || (a[1] - b[1])).map((q) => q[0]); }
      const n = L.length, Z = {}; VKEYS.forEach((k) => { Z[k] = L.filter((x) => x.v === k); });
      const mit = Z.zustimmung.length + Z.auflage.length, namen = (a) => liste(a.map((x) => String(x.s.stelle || '')), B);
      const kern = (mit === n ? B.t('Alle {n} Stellen haben mitgezeichnet', { n }) : B.t('{m} von {n} Stellen haben mitgezeichnet', { m: mit, n })) + (Z.auflage.length ? (Z.auflage.length === 1 ? B.t(', davon eine mit Auflage') : B.t(', davon {k} mit Auflage', { k: Z.auflage.length })) : '')
        + (Z.offen.length ? B.t('; offen: {o}', { o: namen(Z.offen) }) : '') + (Z.ablehnung.length ? B.t('; abgelehnt von: {a}', { a: namen(Z.ablehnung) }) : '') + '.';
      const mitK = B.fb('kernsatz', true), kH = mitK ? E.kernH(B, kern, box.w) + 22 : 0, s0 = plan === 'std' ? 1 : 0, sR = (i) => (plan === 'std' ? 2 : plan === 'zeile' ? i + 1 : 0), sK = plan === 'std' ? 2 : plan === 'zeile' ? n : 0;
      if (plan === 'std') { B.schritt(1, B.t('Stand der Mitzeichnung')); B.schritt(2, B.t('Voten der Stellen')); }
      const farbe = (k) => T.status[VOT[k][1]], marke = (id, cx, cy, k, base, r) => {
        GS.statusMarke(B, id, cx, cy, VOT[k][1], base, r);
        if (k === 'zustimmung') E.haken(B, id + ':h', cx, cy, r, GS.auf(farbe(k), T), Object.assign({}, base, { dl: (base.dl || 0) + 0.15, bind: undefined }));
        if (k === 'ablehnung') E.kreuz(B, id + ':x', cx, cy, r * 0.9, GS.auf(farbe(k), T), Object.assign({}, base, { dl: (base.dl || 0) + 0.15, bind: undefined }));
      };
      /* Stand als Leiste */
      const lh = 30, legH = sm * 2.2, sg = 4; let lx = box.x;
      VKEYS.filter((k) => Z[k].length).forEach((k, q, arr) => {
        const w = (box.w - sg * (arr.length - 1)) * Z[k].length / n, b = { st: s0, ord: q, dl: 0.12 * q, kat: B.t(VOT[k][0]), dim: false, tip: GS.tip(B.t(VOT[k][0]), [B.t('{a} von {n} Stellen', { a: Z[k].length, n }), namen(Z[k])]) };
        B.rect(Object.assign({}, b, { id: 'l:' + k, x: lx, y: box.y, w, h: lh, rx: 4, fill: k === 'offen' ? 'bg' : farbe(k), stroke: k === 'offen' ? farbe(k) : null, sw: k === 'offen' ? 2.5 : 0, ef: 'aufdecken', ori: 'links' }));
        marke('l:' + k + ':m', lx + 13, box.y + lh + legH / 2 + 4, k, Object.assign({}, b, { role: 'legende' }), 10);
        B.text(Object.assign({}, b, { id: 'l:' + k + ':t', x: lx + 34, y: box.y + lh + legH / 2 + 4, vAnchor: 'middle', w: Math.max(60, w - 38), text: B.tn(Z[k].length, VLEG[k][0], VLEG[k][1]), size: sm, weight: 700, color: 'text', maxLines: 1, role: 'legende' }));
        lx += w + sg;
      });
      /* Tabelle */
      const y0 = box.y + lh + legH + 26, kopfH = sm * 1.5 + 12, cV = GS.max(VKEYS.map((k) => GS.textW(B.t(VOT[k][0]), lab, 700, T))) + 52 + 34, cD = Math.max(GS.textW(B.t('Datum'), sm, 700, T), GS.max(L.map((x) => GS.textW(String(x.s.datum || ''), sm, 400, T)))) + 12;
      const cS = Math.min((box.w - cV - cD) * 0.42, Math.max(GS.max(L.map((x) => GS.textW(String(x.s.stelle || ''), lab, 700, T))), GS.max(L.map((x) => GS.textW(String(x.s.person || ''), sm, 400, T)))) + 44), cA = box.w - cV - cS - cD, xS = box.x + cV, xA = xS + cS, xD = xA + cA;
      const rb = { st: plan === 'std' ? 2 : 0, dim: false };
      E.kopf(B, 'k:v', box.x + 8, y0, cV - 16, B.t('Votum'), rb, { maxLines: 1 }); E.kopf(B, 'k:s', xS, y0, cS - 16, B.t('Stelle'), rb, { maxLines: 1 }); E.kopf(B, 'k:a', xA, y0, cA - 16, B.t('Auflage oder Anmerkung'), rb, { maxLines: 1 }); E.kopf(B, 'k:d', xD, y0, cD, B.t('Datum'), rb, { align: 'right', maxLines: 1 });
      const yT = y0 + kopfH, rh = Math.min(88, (box.y + box.h - kH - yT) / n);
      B.line(Object.assign({}, rb, { id: 'kopf:l', x1: box.x, y1: yT - 4, x2: box.x + box.w, y2: yT - 4, stroke: 'achse', sw: 2, role: 'tabelle' }));
      L.forEach((x, i) => {
        const y = yT + i * rh, cy = y + rh / 2, s = x.s, off = x.v === 'offen' || x.v === 'ablehnung', pers = String(s.person || ''), zwei = pers && rh >= lab * 1.25 + sm * 1.3 + 8; if (plan === 'zeile') B.schritt(i + 1, String(s.stelle || ''));
        const base = { st: sR(i), ord: i, dl: plan === 'std' ? 0.06 * i : 0, grp: 's' + x.i, kat: B.t(VOT[x.v][0]), tip: GS.tip(String(s.stelle || ''), [pers, B.t(VOT[x.v][0]), s.anmerkung, s.datum]) };
        if (off) B.rect(Object.assign({}, base, { id: 's:' + x.i + ':f', x: box.x, y: y + 2, w: box.w, h: rh - 4, fill: 'panel2', rx: 4, ord: -1 }));
        marke('s:' + x.i + ':m', box.x + 26, cy, x.v, Object.assign({}, base, { bind: 'felder.stellen.' + x.i + '.votum' }), 12);
        B.text(Object.assign({}, base, { id: 's:' + x.i + ':v', x: box.x + 52, y: cy, vAnchor: 'middle', w: cV - 60, text: B.t(VOT[x.v][0]), size: lab, weight: x.v === 'zustimmung' ? 400 : 700, color: 'text', maxLines: 1 }));
        B.text(Object.assign({}, base, { id: 's:' + x.i, x: xS, y: cy - (zwei ? sm * 0.65 : 0), vAnchor: 'middle', w: cS - 20, text: String(s.stelle || ''), size: lab, weight: 700, color: 'text', maxLines: 1, bind: 'felder.stellen.' + x.i + '.stelle' }));
        if (zwei) B.text(Object.assign({}, base, { id: 's:' + x.i + ':p', x: xS, y: cy + lab * 0.6 - sm * 0.65 + 2, w: cS - 20, text: pers, size: sm, color: 'muted', maxLines: 1, bind: 'felder.stellen.' + x.i + '.person' }));
        if (s.anmerkung) B.text(Object.assign({}, base, { id: 's:' + x.i + ':a', x: xA, y: y + 4, w: cA - 20, h: rh - 8, text: String(s.anmerkung), size: lab, color: 'text', va: 'middle', maxLines: 2, bind: 'felder.stellen.' + x.i + '.anmerkung' }));
        if (s.datum) B.text(Object.assign({}, base, { id: 's:' + x.i + ':d', x: xD, y: cy, vAnchor: 'middle', w: cD, text: String(s.datum), size: sm, color: 'muted', align: 'right', maxLines: 1, bind: 'felder.stellen.' + x.i + '.datum' }));
        if (i < n - 1 || !mitK) B.line(Object.assign({}, rb, { id: 's:' + x.i + ':l', x1: box.x, y1: y + rh, x2: box.x + box.w, y2: y + rh, stroke: 'line', sw: 1.5, role: 'tabelle' }));
      });
      if (mitK) E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: sK, ord: n + 2, dim: false }, { unten: true });
    }
  });

  /* ================================================================ 234 Nächste Schritte nach dem Beschluss */
  GS.modul({
    key: 'folgeplan', gruppe: 'plan', name: 'Nächste Schritte nach dem Beschluss (30, 60, 90 Tage)', symbol: 'roadmap',
    kurz: 'Was nach dem Beschluss geschieht: links jeder Schritt mit Ergebnis und verantwortlicher Stelle, rechts die Lage auf der Zeitachse ab dem Tag des Beschlusses mit Abschnitten (zum Beispiel 30, 60, 90 Tage) und Meilensteinen. Macht aus dem Beschluss einen überprüfbaren Auftrag.',
    felder: [
      { k: 'schritte', typ: 'liste', label: 'Schritte', hilfe: 'Beginn und Ende in Tagen ab dem Beschluss', sub: [{ k: 'titel', typ: 'text', label: 'Schritt' }, { k: 'ergebnis', typ: 'text', label: 'Ergebnis' }, { k: 'wer', typ: 'text', label: 'Verantwortlich' }, { k: 'von', typ: 'zahl', label: 'Beginn (Tag)' }, { k: 'bis', typ: 'zahl', label: 'Ende (Tag)' }, { k: 'meilenstein', typ: 'bool', label: 'Ende ist Meilenstein' }] },
      { k: 'marken', typ: 'strs', label: 'Abschnitte in Tagen (; getrennt)', std: '30;60;90' }, { k: 'einheit', typ: 'text', label: 'Wort für die Zeiteinheit', std: 'Tag', hilfe: 'zum Beispiel Tag oder Woche' }, { k: 'start', typ: 'text', label: 'Beschriftung des Starts', std: 'Beschluss' },
      { k: 'kernsatz', typ: 'bool', label: 'Kernsatz zeigen', std: true }],
    plaene: [['abschnitt', 'Abschnitt für Abschnitt'], ['zeile', 'Schritt für Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'In 90 Tagen nach dem Beschluss stehen Vertrag, Zielumgebung und der erste Umschalttest', untertitel: 'Nächste Schritte zum Ausweichbetrieb mit Ergebnis und verantwortlicher Stelle, in Tagen ab dem Beschluss', quelle: 'Projektplanung, Beispielinhalte', kennzeichnung: 'vorschlag',
      felder: { schritte: [
        { titel: 'Projektteam freistellen', ergebnis: 'Team ist benannt', wer: 'IT-Leitung', von: 0, bis: 10 }, { titel: 'Vertrag mit dem Anbieter schließen', ergebnis: 'Vertrag ist unterzeichnet', wer: 'Einkauf', von: 0, bis: 30, meilenstein: true },
        { titel: 'Auslagerung der Aufsicht anzeigen', ergebnis: 'Anzeige ist bestätigt', wer: 'Compliance', von: 15, bis: 45 }, { titel: 'Zielumgebung aufbauen', ergebnis: 'Umgebung ist abgenommen', wer: 'IT-Betrieb', von: 30, bis: 72, meilenstein: true },
        { titel: 'Daten erstmals spiegeln', ergebnis: 'Daten laufen synchron', wer: 'IT-Betrieb', von: 60, bis: 82 }, { titel: 'Ersten Umschalttest fahren', ergebnis: 'Testbericht liegt vor', wer: 'Notfallmanagement', von: 80, bis: 90, meilenstein: true }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan, einh = B.f('einheit', B.t('Tag'));
      const L = B.liste('schritte').map((s, i) => { const a = Math.max(0, GS.num(s.von) || 0), b = Math.max(a, leer(s.bis) ? a : GS.num(s.bis)); return { s, i, a, b, ms: S.ja(s.meilenstein) }; }); if (!L.length) return B.warnung('Keine Schritte.');
      const n = L.length, maxB = Math.max(...L.map((x) => x.b)), M = GS.nums(B.f('marken', '30;60;90')).filter((m) => m > 0).sort((a, b) => a - b), tMax = Math.max(maxB, M.length ? M[M.length - 1] : 0, 1);
      const AB = (M.length ? M : [tMax]).filter((m, i, arr) => m < tMax || arr.indexOf(m) === i).slice(); if (AB[AB.length - 1] < tMax) AB.push(tMax);
      const abschn = (t) => { let k = AB.findIndex((m) => t < m); return k < 0 ? AB.length - 1 : k; }, MS = L.filter((x) => x.ms), erst = L.filter((x) => abschn(x.a) === 0).length;
      const kw = { a: GS.fmt(AB[0]), e: einh, k: erst, n, m: MS.length, t: MS.length ? GS.fmt(Math.max(...MS.map((x) => x.b))) : '', b: GS.fmt(maxB) };
      const kern = (erst === 1 ? B.t('In den ersten {a} {e}en startet einer von {n} Schritten', kw) : B.t('In den ersten {a} {e}en starten {k} von {n} Schritten', kw))
        + (MS.length ? (MS.length === 1 ? B.t('; der Meilenstein liegt an {e} {t}', kw) : B.t('; {m} Meilensteine, der letzte an {e} {t}', kw)) : '') + '. ' + B.t('Nach {b} {e}en ist alles abgeschlossen.', kw);
      const mitK = B.fb('kernsatz', true), kH = mitK ? E.kernH(B, kern, box.w) + 22 : 0, hA = box.h - kH - (MS.length ? sm * 1.9 : 0), kopfH = sm * 1.5 + lab * 1.3 + 20;
      const cNr = 54, cW = Math.min(250, GS.max(L.map((x) => GS.textW(String(x.s.wer || ''), sm, 400, T))) + 28), cT = Math.min(box.w * 0.34, Math.max(GS.max(L.map((x) => GS.textW(String(x.s.titel || ''), lab, 700, T))), GS.max(L.map((x) => GS.textW(String(x.s.ergebnis || ''), sm, 400, T)))) + 30);
      const x0 = box.x + cNr + cT + cW + 20, endW = GS.textW(einh + ' ' + GS.fmt(tMax), sm, 700, T) + 34, x1 = box.x + box.w - endW, xs = GS.lin(0, tMax, x0, x1), y0 = box.y + kopfH, rh = Math.min(96, (hA - kopfH) / n), yE = y0 + n * rh;
      const stX = (x) => (plan === 'abschnitt' ? abschn(x.a) + 1 : plan === 'zeile' ? L.indexOf(x) + 1 : 0), stK = plan === 'abschnitt' ? AB.length : plan === 'zeile' ? n : 0;
      if (plan === 'abschnitt') AB.forEach((m, k) => B.schritt(k + 1, (k === 0 ? B.t('Bis {e} {m}', { e: einh, m: GS.fmt(m) }) : B.t('{e} {a} bis {m}', { e: einh, a: GS.fmt(AB[k - 1]), m: GS.fmt(m) })).replace(/^./, (c) => c.toUpperCase())));
      if (plan === 'zeile') L.forEach((x, i) => B.schritt(i + 1, String(x.s.titel || '')));
      E.kopf(B, 'k:t', box.x + cNr, box.y + lab * 1.3 + 4, cT, B.t('Schritt und Ergebnis'), { st: 0, dim: false }, { maxLines: 1 });
      E.kopf(B, 'k:w', box.x + cNr + cT, box.y + lab * 1.3 + 4, cW, B.t('Verantwortlich'), { st: 0, dim: false }, { maxLines: 1 });
      /* Abschnitte der Zeitachse */
      AB.forEach((m, k) => {
        const a = k ? AB[k - 1] : 0, xa = xs(a), xb = xs(m), st = plan === 'abschnitt' ? k + 1 : 0, b = { st, dim: false, role: 'raster' };
        if (k % 2 === 0) B.rect(Object.assign({}, b, { id: 'ab:' + k, x: xa, y: box.y, w: xb - xa, h: yE - box.y, fill: 'panel3', ef: 'einblenden' }));
        const tt = k === 0 ? B.t('bis {e} {m}', { e: einh, m: GS.fmt(m) }) : B.t('{e} {a} bis {m}', { e: einh, a: GS.fmt(a), m: GS.fmt(m) }), kurz = GS.textW(tt, lab, 700, T) > xb - xa - 16;
        B.text(Object.assign({}, b, { id: 'ab:' + k + ':t', x: xa + 8, y: box.y + 6, w: xb - xa - 16, text: kurz ? B.t('bis {m}', { m: GS.fmt(m) }) : tt, size: kurz ? sm : lab, weight: 700, color: 'title', align: 'center', maxLines: 1, role: 'achse' }));
        B.line(Object.assign({}, b, { id: 'ab:' + k + ':l', x1: xb, y1: box.y + lab * 1.3 + 8, x2: xb, y2: yE, stroke: 'lineStrong', sw: 1.5, dash: 'fein' }));
        B.text(Object.assign({}, b, { id: 'ab:' + k + ':m', x: xb - 8, y: box.y + lab * 1.3 + 6, anchor: 'end', text: GS.fmt(m), size: sm, color: 'muted', role: 'achse' }));
      });
      B.line({ id: 'start', x1: x0, y1: box.y + lab * 1.3 + 8, x2: x0, y2: yE, stroke: 'primary', sw: 3, st: 0, dim: false, role: 'referenz' });
      B.text({ id: 'start:t', x: x0 - 12, y: box.y + 6, anchor: 'end', text: B.f('start', B.t('Beschluss')), size: sm, weight: 700, color: GS.textFarbe(T.c.primary, T), st: 0, dim: false, role: 'referenz', bind: 'felder.start' });
      B.line({ id: 'kopf:l', x1: box.x, y1: y0 - 4, x2: x0, y2: y0 - 4, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      L.forEach((x, i) => {
        const y = y0 + i * rh, cy = y + rh / 2, s = x.s, st = stX(x), bh = Math.min(28, rh * 0.36), xa = xs(x.a), xb = Math.max(xs(x.b), xa + 10), erg = String(s.ergebnis || ''), zwei = erg && rh >= lab * 1.25 + sm * 1.3 + 10;
        const base = { st, ord: i, dl: plan === 'zeile' ? 0 : 0.07 * i, grp: 's' + i, kat: String(s.wer || ''), tip: GS.tip(String(s.titel || ''), [B.t('{e} {a} bis {m}', { e: einh, a: GS.fmt(x.a), m: GS.fmt(x.b) }), erg ? B.t('Ergebnis: {e}', { e: erg }) : null, s.wer ? B.t('Verantwortlich: {w}', { w: s.wer }) : null, x.ms ? B.t('Meilenstein') : null]) };
        S.nummer(B, 's:' + i, box.x + 2, cy - 19, i + 1, base, { s: 38, fill: x.ms ? 'primary' : 'lineStrong' });
        B.text(Object.assign({}, base, { id: 's:' + i + ':t', x: box.x + cNr, y: cy - (zwei ? sm * 0.65 : 0), vAnchor: 'middle', w: cT - 18, text: String(s.titel || ''), size: lab, weight: 700, color: 'text', maxLines: 1, bind: 'felder.schritte.' + i + '.titel' }));
        if (zwei) B.text(Object.assign({}, base, { id: 's:' + i + ':e', x: box.x + cNr, y: cy + lab * 0.6 - sm * 0.65 + 2, w: cT - 18, text: erg, size: sm, color: 'muted', maxLines: 1, bind: 'felder.schritte.' + i + '.ergebnis' }));
        if (s.wer) B.text(Object.assign({}, base, { id: 's:' + i + ':w', x: box.x + cNr + cT, y: y + 4, w: cW - 12, h: rh - 8, text: String(s.wer), size: sm, color: 'text', va: 'middle', maxLines: 2, bind: 'felder.schritte.' + i + '.wer' }));
        B.line({ id: 's:' + i + ':l', x1: box.x, y1: y + rh, x2: x1, y2: y + rh, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
        B.rect(Object.assign({}, base, { id: 's:' + i + ':b', x: xa, y: cy - bh / 2, w: xb - xa, h: bh, rx: 4, fill: 'primary', ef: 'wachsen', ori: 'links', dl: base.dl + 0.15, bind: 'felder.schritte.' + i + '.bis' }));
        const r = bh * 0.72, et = einh + ' ' + GS.fmt(x.b);
        if (x.ms) B.poly(Object.assign({}, base, { id: 's:' + i + ':m', pts: [[xb, cy - r], [xb + r, cy], [xb, cy + r], [xb - r, cy]], closed: true, fill: 'accent', stroke: T.c.bg, sw: 2.5, ef: 'wachsen', wvon: 0, dl: base.dl + 0.5 }));
        B.text(Object.assign({}, base, { id: 's:' + i + ':d', x: xb + (x.ms ? r + 8 : 10), y: cy, vAnchor: 'middle', text: et, size: sm, weight: x.ms ? 700 : 400, color: x.ms ? 'text' : 'muted', dl: base.dl + 0.5 }));
      });
      if (MS.length) { const ly = yE + 10; B.poly({ id: 'leg:m', pts: [[x0 + 10, ly], [x0 + 20, ly + 10], [x0 + 10, ly + 20], [x0, ly + 10]], closed: true, fill: 'accent', st: 0, dim: false, role: 'legende' }); B.text({ id: 'leg:t', x: x0 + 30, y: ly + 10, vAnchor: 'middle', text: B.t('Meilenstein'), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' }); }
      if (mitK) E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: stK, ord: n + 2, dim: false }, { unten: true });
    }
  });
})();
