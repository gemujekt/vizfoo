/* vizfoo · Module: Steuern und Gestalten
   Pufferverbrauch gegen Fortschritt (Fieberkurve nach Critical Chain) und Lösungsraum im morphologischen Kasten (nach Zwicky).
   Beide rechnen aus den Rohdaten eine eigene Auswertung (Zone, Rate, Prognose; Lösungsraum, Konsens, Übereinstimmung) und schreiben daraus den Kernsatz. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, leer = (v) => v === '' || v == null;
  const pz = (v, dec) => D.pz(v, dec == null ? 0 : dec);
  const mittel = (a) => (a.length ? GS.sum(a) / a.length : 0);
  /* Aufzählung „A, B und C“ in der Inhaltssprache */
  const aufzaehlen = (B, a) => (a.length <= 1 ? a.join('') : B.t('{a} und {b}', { a: a.slice(0, -1).join(', '), b: a[a.length - 1] }));
  /* Kernsatz im Rahmen (kein Balken am linken Rand): optional große Zahl oben, darunter der Satz; liefert die Höhe */
  const kernMass = (B, o) => {
    const pad = 22, big = o.zahl ? B.fs(o.gross || 48) : 0, lab = o.size || B.fs('label');
    return { pad, big, lab, h: Math.ceil(2 * pad + (o.zahl ? big * 1.18 + 4 : 0) + B.mass(o.text, lab, 700, o.w - 2 * pad).h) };
  };
  const kernBox = (B, o) => {
    const m = kernMass(B, o), base = Object.assign({ dim: false }, o.base || {}), T = B.T;
    B.rect(Object.assign({}, base, { id: o.id + ':f', x: o.x, y: o.y, w: o.w, h: m.h, fill: 'panel2', stroke: 'primary', sw: 2, rx: 6, ef: 'einblenden', tip: o.tip }));
    let y = o.y + m.pad;
    if (o.zahl) {
      B.text(Object.assign({}, base, { id: o.id + ':z', x: o.x + m.pad, y, w: o.w - 2 * m.pad, text: o.zahl, size: m.big, weight: 700, color: o.zahlFarbe || GS.textFarbe(T.c.primary, T, T.c.panel2), maxLines: 1, ef: o.zahlEl ? 'zaehlen' : 'einblenden', zahl: o.zahlEl, dl: 0.1 }));
      y += m.big * 1.18 + 4;
    }
    B.text(Object.assign({}, base, { id: o.id, x: o.x + m.pad, y, w: o.w - 2 * m.pad, text: o.text, size: m.lab, weight: 700, color: 'text', ef: 'einblenden', dl: 0.25 }));
    return m.h;
  };

  /* Beschriftung mit der geringsten Überdeckung: harte Hindernisse (Beschriftungen, Köpfe) wiegen schwerer als Linien; i = Vorrang */
  const flaeche = (a, L) => { let s = 0; L.forEach((p) => { const w = Math.min(a.x + a.w, p.x + p.w) - Math.max(a.x, p.x), h = Math.min(a.y + a.h, p.y + p.h) - Math.max(a.y, p.y); if (w > 0 && h > 0) s += w * h; }); return s; };
  const bester = (kand, hart, weich, bereich) => {
    let best = null, bs = Infinity;
    kand.forEach((b) => { if (bereich && (b.x < bereich.x || b.y < bereich.y || b.x + b.w > bereich.x + bereich.w || b.y + b.h > bereich.y + bereich.h)) return; const sc = flaeche(b, hart) * 50 + flaeche(b, weich) + (b.vor || 0); if (sc < bs) { bs = sc; best = b; } });
    return best;
  };

  /* ================================================================ 245 Pufferverbrauch gegen Fortschritt (Fieberkurve) */
  const ZONEN = [['gut', 'wortGruen', 'im Plan'], ['warnung', 'wortGelb', 'beobachten'], ['kritisch', 'wortRot', 'handeln']];
  const ZSTD = { gg0: 10, gg100: 70, gr0: 30, gr100: 90 };
  /* Reihenfolge der Berichtstermine aus den Folgen je Projekt zusammenführen (topologisch, bei Gleichstand erstes Auftreten) */
  const termineOrdnen = (folgen) => {
    const erst = new Map(); let n = 0; folgen.forEach((f) => f.forEach((x) => { if (!erst.has(x)) erst.set(x, n++); }));
    const keys = Array.from(erst.keys()), nach = new Map(keys.map((x) => [x, new Set()])), grad = new Map(keys.map((x) => [x, 0]));
    folgen.forEach((f) => { for (let i = 1; i < f.length; i++) { const a = f[i - 1], b = f[i]; if (a !== b && !nach.get(a).has(b)) { nach.get(a).add(b); grad.set(b, grad.get(b) + 1); } } });
    const out = [], frei = keys.filter((x) => !grad.get(x));
    while (frei.length) { frei.sort((a, b) => erst.get(a) - erst.get(b)); const x = frei.shift(); out.push(x); nach.get(x).forEach((y) => { grad.set(y, grad.get(y) - 1); if (!grad.get(y)) frei.push(y); }); }
    return out.length === keys.length ? { liste: out, ok: true } : { liste: keys, ok: false };
  };
  GS.modul({
    key: 'fieberkurve', gruppe: 'plan', name: 'Pufferverbrauch gegen Fortschritt (Fieberkurve)', symbol: 'ampel', schraegErlaubt: true,
    kurz: 'Steuerung nach kritischer Kette (Critical Chain): je Projekt und Berichtstermin der verbrauchte Anteil des Projektpuffers gegen den Fortschritt der kritischen Kette, in drei schrägen Zonen (im Plan, beobachten, handeln). Berechnet werden Zone, Verbrauchsrate und Richtung je Projekt sowie die Prognose des Pufferverbrauchs bei 100 % Fortschritt; mit der Puffergröße in Tagen als Verzug oder Reserve.',
    daten: { spalten: [{ k: 'projekt', label: 'Projekt', typ: 'text' }, { k: 'datum', label: 'Berichtstermin', typ: 'text' }, { k: 'fortschritt', label: 'Fortschritt der kritischen Kette in %', typ: 'zahl' }, { k: 'puffer', label: 'Pufferverbrauch in %', typ: 'zahl' }, { k: 'puffertage', label: 'Puffer in Tagen (optional)', typ: 'zahl' }] },
    felder: [
      { k: 'gg0', typ: 'zahl', label: 'Grenze im Plan zu beobachten bei 0 % Fortschritt', std: 10, hilfe: 'Pufferverbrauch in %, üblich 10' },
      { k: 'gg100', typ: 'zahl', label: 'Grenze im Plan zu beobachten bei 100 % Fortschritt', std: 70, hilfe: 'Pufferverbrauch in %, üblich 70' },
      { k: 'gr0', typ: 'zahl', label: 'Grenze beobachten zu handeln bei 0 % Fortschritt', std: 30, hilfe: 'Pufferverbrauch in %, üblich 30' },
      { k: 'gr100', typ: 'zahl', label: 'Grenze beobachten zu handeln bei 100 % Fortschritt', std: 90, hilfe: 'Pufferverbrauch in %, üblich 90' },
      { k: 'hebe', typ: 'text', label: 'Projekt hervorheben', std: '', hilfe: 'leer = Projekt mit dem größten Handlungsbedarf' },
      { k: 'trend', typ: 'zahl', label: 'Termine für den Trend', std: 3, hilfe: 'die letzten 2 bis 8 Berichtstermine je Projekt' },
      { k: 'wortGruen', typ: 'text', label: 'Wort in der grünen Zone', std: 'im Plan' },
      { k: 'wortGelb', typ: 'text', label: 'Wort in der gelben Zone', std: 'beobachten' },
      { k: 'wortRot', typ: 'text', label: 'Wort in der roten Zone', std: 'handeln' }],
    plaene: [['std', 'Zonen, Projekt für Projekt, Prognose, Aussage'], ['termin', 'Zonen, Termin für Termin, Prognose, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Nur die Scoring-Engine muss handeln: Im Trend fehlen ihr am Ende 12 Tage Puffer', untertitel: 'Verbrauch des Projektpuffers gegen Fortschritt der kritischen Kette in %, Programm Digitale Kreditstrecke, Berichte Januar bis Juli 2026', quelle: 'Programmbüro, Beispieldaten',
      felder: {},
      daten: { spalten: [{ k: 'projekt', label: 'Projekt', typ: 'text' }, { k: 'datum', label: 'Bericht', typ: 'text' }, { k: 'fortschritt', label: 'Fortschritt in %', typ: 'zahl' }, { k: 'puffer', label: 'Pufferverbrauch in %', typ: 'zahl' }, { k: 'puffertage', label: 'Puffer in Tagen', typ: 'zahl' }],
        zeilen: [
          ['Antragsstrecke', 'Jan', 8, 3, 30], ['Antragsstrecke', 'Feb', 20, 7, 30], ['Antragsstrecke', 'Mär', 33, 12, 30], ['Antragsstrecke', 'Apr', 45, 18, 30], ['Antragsstrecke', 'Mai', 58, 22, 30], ['Antragsstrecke', 'Jun', 70, 27, 30], ['Antragsstrecke', 'Jul', 81, 31, 30],
          ['Scoring-Engine', 'Jan', 6, 4, 30], ['Scoring-Engine', 'Feb', 15, 10, 30], ['Scoring-Engine', 'Mär', 24, 20, 30], ['Scoring-Engine', 'Apr', 32, 33, 30], ['Scoring-Engine', 'Mai', 40, 50, 30], ['Scoring-Engine', 'Jun', 46, 57, 30], ['Scoring-Engine', 'Jul', 52, 68, 30],
          ['Dokumentenablage', 'Jan', 10, 14, 25], ['Dokumentenablage', 'Feb', 19, 27, 25], ['Dokumentenablage', 'Mär', 27, 37, 25], ['Dokumentenablage', 'Apr', 35, 42, 25], ['Dokumentenablage', 'Mai', 47, 43, 25], ['Dokumentenablage', 'Jun', 59, 44, 25], ['Dokumentenablage', 'Jul', 70, 46, 25],
          ['Schnittstellen Warenwirtschaft', 'Mär', 5, 14, 40], ['Schnittstellen Warenwirtschaft', 'Apr', 12, 19, 40], ['Schnittstellen Warenwirtschaft', 'Mai', 20, 24, 40], ['Schnittstellen Warenwirtschaft', 'Jun', 27, 28, 40], ['Schnittstellen Warenwirtschaft', 'Jul', 33, 32, 40]] }
    },
    build(g, B) {
      const T = B.T, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan, alles = plan === 'alles', terminPlan = plan === 'termin';
      const spk = B.spalten().map((s) => s.k);
      if (!spk.includes('fortschritt') || !spk.includes('puffer')) return B.warnung('Die Spalten „fortschritt“ und „puffer“ fehlen.');
      const rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      /* Zonengrenzen: zwei Geraden, rot oberhalb von grün */
      let a0 = B.fn('gg0', ZSTD.gg0), a1 = B.fn('gg100', ZSTD.gg100), c0 = B.fn('gr0', ZSTD.gr0), c1 = B.fn('gr100', ZSTD.gr100);
      [a0, a1, c0, c1] = [a0, a1, c0, c1].map((v) => GS.clamp(v, 0, 100));
      if (c0 <= a0 || c1 <= a1) { B.warnung('Die Grenze zu „handeln“ muss über der Grenze zu „beobachten“ liegen; die üblichen Grenzen werden verwendet.'); a0 = ZSTD.gg0; a1 = ZSTD.gg100; c0 = ZSTD.gr0; c1 = ZSTD.gr100; }
      const gg = (f) => a0 + (a1 - a0) * f / 100, gr = (f) => c0 + (c1 - c0) * f / 100;
      const zoneVon = (f, b) => (b >= 100 || b >= gr(f) ? 2 : b >= gg(f) ? 1 : 0), zpos = (f, b) => (b - gg(f)) / Math.max(1, gr(f) - gg(f));
      const wort = ZONEN.map((z) => String(B.f(z[1], B.t(z[2]))));
      /* Daten je Projekt */
      const proj = new Map(); let ungueltig = 0, ausser = 0, neg = 0; const doppelt = [];
      rows.forEach((r) => {
        if (!GS.isNum(r.fortschritt) || !GS.isNum(r.puffer)) { ungueltig++; return; }
        let f = GS.num(r.fortschritt), b = GS.num(r.puffer);
        if (f < 0 || f > 100) { ausser++; f = GS.clamp(f, 0, 100); }
        if (b < 0) { neg++; b = 0; }
        const nm = leer(r.projekt) ? B.t('Projekt') : String(r.projekt).trim();
        if (!proj.has(nm)) proj.set(nm, { nm, pts: [], tage: null });
        const p = proj.get(nm), d = leer(r.datum) ? B.t('Termin {n}', { n: p.pts.length + 1 }) : String(r.datum).trim();
        const di = p.pts.findIndex((q) => q.d === d); if (di >= 0) { p.pts.splice(di, 1); doppelt.push(nm + ' ' + d); }
        p.pts.push({ f, b, d, r });
        if (GS.isNum(r.puffertage) && GS.num(r.puffertage) > 0) p.tage = GS.num(r.puffertage);
      });
      if (ungueltig) B.warnung('{n} Zeilen ohne gültige Zahl für Fortschritt oder Pufferverbrauch bleiben unberücksichtigt.', { n: ungueltig });
      if (ausser) B.warnung('{n} Werte für den Fortschritt liegen außerhalb von 0 bis 100 % und wurden begrenzt.', { n: ausser });
      GS.D.meldeNegative(B, rows.filter((r) => GS.num(r.puffertage) < 0).length);
      if (neg) B.warnung('{n} negative Werte für den Pufferverbrauch wurden auf 0 gesetzt.', { n: neg });
      if (doppelt.length) B.warnung('Doppelte Berichtstermine ({d}): gezählt wird jeweils der letzte Wert.', { d: doppelt.slice(0, 3).join(', ') });
      let P = Array.from(proj.values()).filter((p) => p.pts.length);
      if (!P.length) return B.warnung('Keine Daten.');
      const MAXP = 8, MAXT = 40;
      if (P.length > MAXP) { B.warnung('Gezeigt werden die ersten {m} Projekte; {n} weitere bleiben unberücksichtigt.', { m: MAXP, n: P.length - MAXP }); P = P.slice(0, MAXP); }
      P.forEach((p) => { if (p.pts.length > MAXT) { B.warnung('„{p}“ hat {n} Berichtstermine; gezeigt werden die letzten {m}.', { p: p.nm, n: p.pts.length, m: MAXT }); p.pts = p.pts.slice(-MAXT); } });
      /* Auswertung je Projekt: Zone, Raten, Prognose, Richtung */
      const kT = GS.clamp(Math.round(B.fn('trend', 3)), 2, 8);
      P.forEach((p, i) => {
        p.i = i; const m = p.pts.length, L = p.pts[m - 1]; p.L = L; p.f = L.f; p.b = L.b; p.zone = zoneVon(L.f, L.b);
        p.kum = L.f > 0 ? L.b / L.f : null;
        const W = p.pts.slice(-kT), fm = mittel(W.map((q) => q.f)), bm = mittel(W.map((q) => q.b));
        let sxx = 0, sxy = 0; W.forEach((q) => { sxx += (q.f - fm) * (q.f - fm); sxy += (q.f - fm) * (q.b - bm); });
        p.nTrend = W.length >= 2 && sxx > 1e-6 ? W.length : 0;
        p.rate = p.nTrend ? sxy / sxx : p.kum;
        p.stillstand = W.length >= 2 && sxx <= 1e-6 && W[W.length - 1].b > W[0].b + 1e-9;
        p.ende = L.f >= 100 ? L.b : p.rate == null ? null : Math.max(0, L.b + p.rate * (100 - L.f));
        const W0 = W[0], dz = W.length >= 2 ? zpos(L.f, L.b) - zpos(W0.f, W0.b) : 0;
        p.richtung = p.stillstand || dz > 0.15 ? 'rot' : dz < -0.15 ? (zoneVon(W0.f, W0.b) > p.zone ? 'erholt' : 'gruen') : 'stabil';
        p.tageEnde = p.tage && p.ende != null ? (p.ende - 100) / 100 * p.tage : null;
        p.vonDatum = W0.d;
      });
      /* Projekt im Kernsatz: Feld oder größter Handlungsbedarf (Zone, dann Prognose) */
      let hebe = null; const hf = String(B.f('hebe', '') || '').trim();
      if (hf) { hebe = P.find((p) => p.nm === hf) || null; if (!hebe) B.warnung('Projekt „{p}“ kommt in den Daten nicht vor; hervorgehoben wird das Projekt mit dem größten Handlungsbedarf.', { p: hf }); }
      if (!hebe) hebe = P.slice().sort((x, y) => y.zone - x.zone || (y.ende == null ? -1 : y.ende) - (x.ende == null ? -1 : x.ende) || x.i - y.i)[0];
      const nZ = [0, 1, 2].map((z) => P.filter((p) => p.zone === z).length);
      /* Termine über alle Projekte */
      const ord = termineOrdnen(P.map((p) => p.pts.map((q) => q.d)));
      if (terminPlan && !ord.ok) B.warnung('Die Berichtstermine stehen je Projekt in unterschiedlicher Reihenfolge; verwendet wird die Reihenfolge des ersten Auftretens.');
      const TERM = ord.liste, nT = TERM.length, letzter = TERM[nT - 1];

      /* ---------------------------------------------------------------- Schritte */
      const n = P.length, einzeln = Math.min(n, 4);
      const tGrp = Math.max(0, nT - 5);   /* Termin für Termin: frühe Termine zusammen in einem Schritt */
      const tStep = (ti) => (ti < tGrp ? 1 : ti - tGrp + (tGrp ? 2 : 1));
      const nTS = nT ? tStep(nT - 1) : 0;
      const pStd = (i) => (i < einzeln ? i + 1 : einzeln + (n > einzeln ? 1 : 0));
      const nPS = n > einzeln ? einzeln + 1 : n;
      const sF = alles ? 0 : terminPlan ? nTS + 1 : nPS + 1, sK = alles ? 0 : sF + 1;
      const stP = (p) => (alles ? 0 : terminPlan ? tStep(TERM.indexOf(p.pts[0].d)) : pStd(p.i));
      const stEnde = (p) => (alles ? 0 : terminPlan ? tStep(TERM.indexOf(p.L.d)) : pStd(p.i));
      if (!alles) {
        B.schritt(0, B.t('Drei Zonen für den Pufferverbrauch'));
        if (terminPlan) TERM.forEach((d, ti) => { if (ti < tGrp) B.schritt(1, B.t('Berichte bis {d}', { d: TERM[tGrp - 1] })); else B.schritt(tStep(ti), B.t('Bericht {d}', { d })); });
        else { P.slice(0, einzeln).forEach((p, i) => B.schritt(i + 1, p.nm)); if (n > einzeln) B.schritt(einzeln + 1, B.tn(n - einzeln, 'Ein weiteres Projekt', '{n} weitere Projekte')); }
        B.schritt(sF, B.t('Prognose bis zum Ende der Kette'));
        B.schritt(sK, B.t('Handlungsbedarf'));
      }

      /* ---------------------------------------------------------------- Aufteilung */
      const box = B.box, schmal = box.w < 1300;
      const rateTxt = (v) => (v == null ? B.t('ohne Rate') : B.t('{r}-fach', { r: GS.fmt(v, 1) }));
      const progTxt = (p) => (p.ende == null ? B.t('offen') : pz(p.ende));
      const tageTxt = (p) => (p.tageEnde == null ? '' : p.tageEnde > 0.5 ? B.t('{t} Tage Verzug', { t: GS.fmt(p.tageEnde, 0) }) : p.tageEnde < -0.5 ? B.t('{t} Tage Reserve', { t: GS.fmt(-p.tageEnde, 0) }) : B.t('genau aufgebraucht'));
      const richtTxt = (p) => B.t({ rot: 'Richtung Rot', gruen: 'Richtung Grün', erholt: 'erholt sich', stabil: 'stabil' }[p.richtung]);
      /* Kernsatz */
      const h = hebe, r1 = h.rate;
      let satz1;
      if (h.f >= 100) satz1 = B.t('„{p}“ ist abgeschlossen und hat {v} des Puffers verbraucht', { p: h.nm, v: pz(h.b) });
      else if (r1 == null) satz1 = B.t('„{p}“ hat noch keinen Fortschritt gemeldet', { p: h.nm });
      else if (h.stillstand) satz1 = B.t('„{p}“ verbraucht zuletzt Puffer, ohne fortzuschreiten', { p: h.nm });
      else if (r1 < -0.05) satz1 = B.t('„{p}“ hat zuletzt Puffer zurückgewonnen', { p: h.nm });
      else if (r1 < 0.1) satz1 = B.t('„{p}“ hat zuletzt kaum Puffer verbraucht', { p: h.nm });
      else if (r1 >= 1.05) satz1 = B.t('„{p}“ verbraucht den Puffer zuletzt {r}-mal so schnell, wie die Arbeit fortschreitet', { p: h.nm, r: GS.fmt(r1, 1) });
      else if (r1 > 0.95) satz1 = B.t('„{p}“ verbraucht den Puffer zuletzt im Gleichschritt mit dem Fortschritt', { p: h.nm });
      else satz1 = B.t('„{p}“ verbraucht den Puffer zuletzt langsamer, als die Arbeit fortschreitet (Faktor {r})', { p: h.nm, r: GS.fmt(r1, 1) });
      let satz2 = '';
      if (h.f < 100 && h.ende != null) satz2 = h.tageEnde == null ? B.t('im Trend sind am Ende {v} des Puffers verbraucht', { v: pz(h.ende) }) : h.tageEnde > 0.5 ? B.t('im Trend fehlen am Ende {t} Tage', { t: GS.fmt(h.tageEnde, 0) }) : h.tageEnde < -0.5 ? B.t('im Trend bleiben am Ende {t} Tage Puffer übrig', { t: GS.fmt(-h.tageEnde, 0) }) : B.t('im Trend ist der Puffer am Ende genau aufgebraucht');
      const kText = satz2 ? B.t('{a}; {b}.', { a: satz1, b: satz2 }) : B.t('{a}.', { a: satz1 });
      const kZahl = h.f < 100 && h.tageEnde != null && Math.abs(h.tageEnde) > 0.5 ? { text: B.t(h.tageEnde > 0 ? '{t} Tage Verzug' : '{t} Tage Reserve', { t: GS.fmt(Math.abs(h.tageEnde), 0) }), wert: Math.abs(h.tageEnde), vorlage: h.tageEnde > 0 ? '{t} Tage Verzug' : '{t} Tage Reserve' }
        : h.ende != null ? { text: pz(h.ende), wert: h.ende, vorlage: null } : null;
      const kZahlEl = kZahl ? (() => { if (!kZahl.vorlage) return { wert: kZahl.wert, dec: 0, suffix: GS.einheitSuffix('%') }; const t = B.t(kZahl.vorlage).split('{t}'); return { wert: kZahl.wert, dec: 0, praefix: t[0] || '', suffix: t.slice(1).join('{t}') }; })() : null;

      /* Zu flach für die Fläche: nur der Kernsatz, mit Warnung */
      if (box.h < (schmal ? 420 : 280)) {
        B.warnung('Zu wenig Platz für die Fieberkurve: Gezeigt wird nur der Kernsatz.');
        if (!alles) B.schritt(0, B.t('Handlungsbedarf'));
        kernBox(B, { id: 'kern', x: box.x, y: box.y, w: Math.min(box.w, 1100), text: kText, zahl: kZahl && box.h >= 200 ? kZahl.text : null, zahlEl: kZahl && box.h >= 200 ? kZahlEl : null, gross: 44, zahlFarbe: h.ende != null && h.ende > 100 ? T.c.negText : GS.textFarbe(T.c.primary, T), base: { st: 0 } });
        return;
      }
      /* Spaltenbreiten der Liste */
      const pw = schmal ? box.w : GS.clamp(Math.round(box.w * 0.36), 480, 660), gapP = 56;
      const rateW = Math.max(110, GS.max(P.map((p) => GS.textW(rateTxt(p.rate), lab, 700, T))) + 24);
      const progW2 = Math.max(120, GS.max(P.map((p) => Math.max(GS.textW(progTxt(p), lab, 700, T), GS.textW(tageTxt(p), sm, 400, T)))) + 12);
      const nameX = 40, nameW = pw - nameX - rateW - progW2;
      const subTxt = (p) => B.t('{z}, {r}', { z: wort[p.zone], r: richtTxt(p) });
      const kopf1 = letzter ? B.t('Projekt, Stand {d}', { d: letzter }) : B.t('Projekt');
      const spKopfH = Math.max(...[kopf1, B.t('Puffer je Fortschritt'), B.t('Prognose bei 100 %')].map((t, j) => B.mass(t, sm, 700, [nameW + nameX - 12, rateW - 12, progW2][j]).h)) + 14;
      const hinweis = P.some((p) => p.nTrend) ? B.t('Gestrichelt: Trend der letzten {n} Berichte bis 100 %', { n: kT }) : B.t('Gestrichelt: bisheriger Verbrauch bis 100 %');
      const hinwH = B.mass(hinweis, sm, 400, pw).h;
      /* Platz der Liste: bei Enge zuerst ohne große Zahl, dann ohne Hinweis, dann einzeilige Zeilen, dann ohne Zeilen, zuletzt ohne Summenzeile */
      const lay = { zahl: !!kZahl, hinweis: true, kompakt: false, liste: true, summe: true };
      const nameH = (p) => Math.min(B.mass(p.nm, lab, 700, nameW - 8).h, 3 * lab * T.font.lh);   /* höchstens drei Zeilen, länger wird gekürzt */
      const rowHv = (p) => (lay.kompakt ? lab * 1.25 + 16 : Math.max(nameH(p), lab * 1.2) + 4 + B.mass(subTxt(p), sm, 400, nameW - 8).h + 20);
      const kM = () => kernMass(B, { text: kText, w: pw, zahl: lay.zahl ? kZahl.text : null, gross: 44 });
      const panelHv = () => (lay.liste ? spKopfH + GS.sum(P.map(rowHv)) + 16 : 0) + (lay.summe ? lab * 1.6 : 0) + (lay.hinweis ? hinwH + 8 : 0) + 22 + kM().h;
      const chartMin = Math.max(360, box.h * 0.5), limit = schmal ? box.h - 36 - chartMin : box.h;
      for (const k of ['zahl', 'hinweis', 'kompakt', 'liste', 'summe']) { if (panelHv() <= limit) break; if (k === 'kompakt') lay.kompakt = true; else lay[k] = false; }
      const rowH = P.map(rowHv), kH = kM().h, panelH = panelHv();
      if (panelH > limit + 1) B.warnung('Zu wenig Platz für Liste und Kernsatz: Format vergrößern oder Projekte zusammenfassen.');
      else if (!lay.liste) B.warnung('Zu wenig Platz für die Liste je Projekt: Sie entfällt in diesem Format.');
      const chart = schmal ? { x: box.x, y: box.y, w: box.w, h: Math.max(260, box.h - panelH - 36) } : { x: box.x, y: box.y, w: box.w - pw - gapP, h: box.h };
      const panel = schmal ? { x: box.x, y: chart.y + chart.h + 36, w: box.w, h: box.y + box.h - chart.y - chart.h - 36 } : { x: box.x + box.w - pw, y: box.y, w: pw, h: box.h };

      /* ---------------------------------------------------------------- Fläche der Fieberkurve */
      /* Überlaufstreifen über 100 %: mindestens bis 120 %, höher nur für gemessene Werte; Prognosen darüber enden mit Pfeil am Rand */
      const alleB = [].concat(...P.map((p) => p.pts.map((q) => q.b)));
      const ymax = GS.clamp(Math.ceil((Math.max(100, GS.max(alleB)) + 4) / 10) * 10, 120, 150);
      const tickW = GS.textW(pz(100), sm, 400, T) + 16;
      const progLab = P.map((p) => (p.ende == null ? '' : pz(p.ende)));
      const colW = Math.max(GS.textW(B.t('Prognose'), sm, 700, T) + 8, GS.max(progLab.map((t) => GS.textW(t, lab, 700, T))) + 30);
      const x0 = chart.x + tickW, x1 = chart.x + chart.w - colW, top = chart.y + sm * 1.9, bot = chart.y + chart.h - sm * 1.7 - sm * 1.6;
      const xs = GS.lin(0, 100, x0, x1), ys = GS.lin(0, ymax, bot, top), P2 = (f, b) => [xs(f), ys(Math.min(b, ymax))];
      const tint = (s, f) => GS.mix(T.status[s], T.c.bg, f);
      const zf = [tint('gut', T.dark ? 0.7 : 0.8), tint('warnung', T.dark ? 0.7 : 0.78), tint('kritisch', T.dark ? 0.7 : 0.8)], uf = tint('kritisch', T.dark ? 0.5 : 0.6);
      const zPts = [[[0, 0], [100, 0], [100, a1], [0, a0]], [[0, a0], [100, a1], [100, c1], [0, c0]], [[0, c0], [100, c1], [100, 100], [0, 100]]];
      const zTip = [B.t('unter der Grenze von {a} bei 0 % bis {b} bei 100 % Fortschritt', { a: pz(a0), b: pz(a1) }), B.t('zwischen den beiden Grenzen'), B.t('über der Grenze von {a} bei 0 % bis {b} bei 100 % Fortschritt', { a: pz(c0), b: pz(c1) })];
      zPts.forEach((zp, z) => B.poly({ id: 'zone:' + ZONEN[z][0], pts: zp.map((q) => P2(q[0], q[1])), closed: true, fill: zf[z], stroke: null, st: 0, ord: z, ef: 'einblenden', dim: false, role: 'referenz', tip: GS.tip(wort[z], [zTip[z]]) }));
      B.rect({ id: 'ueberlauf', x: x0, y: top, w: x1 - x0, h: ys(100) - top, fill: uf, st: 0, ord: 3, ef: 'einblenden', dim: false, role: 'referenz', tip: GS.tip(B.t('Puffer aufgebraucht'), [B.t('Verbrauch über 100 % bedeutet Verzug gegenüber dem zugesagten Termin.')]) });
      /* Raster, Grenzen, Achsen */
      const xt = [0, 20, 40, 60, 80, 100], yt = [0, 20, 40, 60, 80, 100];
      xt.slice(1, -1).forEach((t, i) => B.line({ id: 'gx:' + i, x1: xs(t), y1: top, x2: xs(t), y2: bot, stroke: 'bg', sw: 1.5, op: 0.75, st: 0, dim: false, role: 'raster' }));
      yt.slice(1, -1).forEach((t, i) => B.line({ id: 'gy:' + i, x1: x0, y1: ys(t), x2: x1, y2: ys(t), stroke: 'bg', sw: 1.5, op: 0.75, st: 0, dim: false, role: 'raster' }));
      B.line({ id: 'grenze:gelb', x1: xs(0), y1: ys(a0), x2: xs(100), y2: ys(a1), stroke: GS.mix(T.status.warnung, T.c.text, 0.35), sw: 2, st: 0, ord: 4, dim: false, role: 'referenz', ef: 'zeichnen' });
      B.line({ id: 'grenze:rot', x1: xs(0), y1: ys(c0), x2: xs(100), y2: ys(c1), stroke: GS.mix(T.status.kritisch, T.c.text, 0.25), sw: 2, st: 0, ord: 4, dim: false, role: 'referenz', ef: 'zeichnen' });
      B.line({ id: 'linie100', x1: x0, y1: ys(100), x2: x1, y2: ys(100), stroke: 'text', sw: 2, st: 0, ord: 4, dim: false, role: 'referenz', ef: 'einblenden' });
      B.line({ id: 'basis', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      B.line({ id: 'achse:y', x1: x0, y1: top, x2: x0, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      GS.wertAchse(B, ys, x0, yt, { fmt: (t) => pz(t) });
      GS.xWertAchse(B, xs, bot, xt, { fmt: (t) => pz(t) });
      GS.achsTitel(B, B.t('Verbrauch des Projektpuffers'), chart.x, chart.y, { id: 'ytitel', weight: 700 });
      GS.achsTitel(B, B.t('Fortschritt der kritischen Kette'), x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end', weight: 700 });
      if (P.some((p) => p.ende != null)) B.text({ id: 'prog:kopf', x: chart.x + chart.w, y: chart.y, anchor: 'end', text: B.t('Prognose'), size: sm, weight: 700, color: 'muted', st: sF, ord: 0, dim: false, maxLines: 1 });
      const uTxt = B.t('Puffer aufgebraucht: Verzug'), uH = ys(100) - top;
      if (uH >= sm * 1.3) B.text({ id: 'ueberlauf:t', x: x0 + 12, y: top, h: uH, w: Math.max(80, (x1 - x0) * 0.6), text: uTxt, size: sm, weight: 700, color: GS.auf(uf, T), va: 'middle', maxLines: 1, st: 0, ord: 5, dim: false });

      /* ---------------------------------------------------------------- Verläufe */
      const linF = T.c.muted, hebeF = T.c.primary, hebeT = GS.textFarbe(T.c.primary, T);
      const isH = (p) => p === hebe, lc = (p) => (alles && isH(p) ? hebeF : linF), swL = (p) => (alles && isH(p) ? 4.5 : 3);
      const zvH = (p, o) => (!alles && isH(p) ? { [sK]: o } : undefined);
      const mischZv = (z, k, o) => { if (!o) return z; const r = Object.assign({}, z || {}); r[k] = Object.assign({}, r[k] || {}, o); return r; };
      /* Hindernisse für Beschriftungen: Punkte und Linienstücke */
      const hart = [], weich = [];
      const muster = (pts, rr, ziel) => { for (let j = 0; j < pts.length; j++) { ziel.push({ x: pts[j][0] - rr, y: pts[j][1] - rr, w: 2 * rr, h: 2 * rr }); if (j) { const q = pts[j - 1], L = Math.hypot(pts[j][0] - q[0], pts[j][1] - q[1]), m = Math.max(1, Math.ceil(L / 9)); for (let u = 1; u < m; u++) { const x = GS.lerp(q[0], pts[j][0], u / m), y = GS.lerp(q[1], pts[j][1], u / m); ziel.push({ x: x - 4, y: y - 4, w: 8, h: 8 }); } } } };
      const probe = (pts, rr) => muster(pts, rr, weich);
      P.forEach((p) => {
        p.px = p.pts.map((q) => P2(q.f, q.b)); p.head = p.px[p.px.length - 1];
        /* Ende der Prognose: bei 100 % Fortschritt, über dem Streifen am oberen Rand gekappt */
        p.endPx = null; p.gekappt = false;
        if (p.ende != null && p.f < 100) { if (p.ende <= ymax || !(p.rate > 0)) p.endPx = P2(100, p.ende); else { p.gekappt = true; p.endPx = [xs(Math.min(100, p.f + (ymax - p.b) / p.rate)), ys(ymax)]; } }
        probe(p.px, 8); if (p.endPx) probe([p.head, p.endPx], 3); hart.push({ x: p.head[0] - 14, y: p.head[1] - 14, w: 28, h: 28 });
      });
      const bereich = { x: x0 + 4, y: top + 2, w: x1 - x0 - 8, h: bot - top - 4 };
      const zoneZ = (p) => wort[p.zone];
      const ptTip = (p, q) => GS.tip(B.t('{p}, {d}', { p: p.nm, d: q.d }), [B.t('Fortschritt {v}', { v: pz(q.f) }), B.t('Pufferverbrauch {v}', { v: pz(q.b) }), B.t('Zone: {z}', { z: wort[zoneVon(q.f, q.b)] })]);
      /* Namen an den Köpfen: höchstens ein Drittel der Fläche breit, lange Namen in zwei Zeilen, darüber hinaus gekürzt */
      const labMaxW = Math.max(180, (x1 - x0) * 0.34);
      const labF = new Map(P.map((p) => { const f = GS.fit({ text: p.nm, size: lab, weight: 700, w: labMaxW, maxLines: 2, h: 2 * lab * T.font.lh, noshrink: true }, T); return [p, { w: Math.min(labMaxW, f.w) + 6, h: f.lines.length * lab * T.font.lh, n: f.lines.length, kurz: f.overflow }]; }));
      if (P.some((p) => labF.get(p).kurz || (lay.liste && (lay.kompakt ? GS.textW(p.nm, lab, 700, T) > nameW - 8 : B.mass(p.nm, lab, 700, nameW - 8).h > nameH(p) + 1)))) B.warnung('Lange Projektnamen werden gekürzt; der volle Name steht im Tooltip.');
      /* Namen an den Köpfen (Endstand): drei Abstände, je acht Richtungen, geringste Überdeckung */
      const nameBox = new Map();
      P.slice().sort((x, y) => isH(y) - isH(x) || x.i - y.i).forEach((p) => {
        const tw = labF.get(p).w, th = labF.get(p).h, kand = [];
        [13, 28, 46].forEach((r, ri) => S.umMarke(p.head[0], p.head[1], r, tw, th, ['ro', 'lo', 'r', 'l', 'o', 'u', 'ru', 'lu']).slice(0, 8).forEach((b, di) => kand.push(Object.assign({}, b, { vor: ri * 40 + di * 2 }))));
        const k = bester(kand, hart, weich, bereich) || kand[0];
        nameBox.set(p, k); hart.push(k);
      });
      /* Termin für Termin: Lage der Namen je Schritt, frei von den Köpfen und Namen dieses Schritts */
      const tLab = new Map(P.map((p) => [p, new Map()]));
      if (terminPlan && !alles) for (let s = 1; s <= nTS; s++) {
        const hS = [], wS = [];
        const da = P.map((p) => { let j = -1; p.pts.forEach((q, jj) => { if (tStep(TERM.indexOf(q.d)) <= s) j = jj; }); return { p, j }; }).filter((x) => x.j >= 0);
        da.forEach(({ p, j }) => { const c = p.px[j]; hS.push({ x: c[0] - 14, y: c[1] - 14, w: 28, h: 28 }); muster(p.px.slice(0, j + 1), 6, wS); });
        da.sort((x, y) => isH(y.p) - isH(x.p) || x.p.i - y.p.i).forEach(({ p, j }) => {
          if (j === p.pts.length - 1) { const k = nameBox.get(p); tLab.get(p).set(s, k); hS.push(k); return; }
          const c = p.px[j], tw = labF.get(p).w, th = labF.get(p).h, kand = [];
          [13, 28].forEach((r, ri) => S.umMarke(c[0], c[1], r, tw, th, ['r', 'ro', 'ru', 'l', 'lo', 'lu', 'o', 'u']).slice(0, 8).forEach((b, di) => kand.push(Object.assign({}, b, { vor: ri * 40 + di * 2 }))));
          const k = bester(kand, hS, wS, bereich) || kand[0]; tLab.get(p).set(s, k); hS.push(k);
        });
      }
      P.forEach((p) => {
        const st0 = stP(p), base = { grp: 'p' + p.i, kat: p.nm };
        const col = lc(p), sw = swL(p);
        if (terminPlan && !alles) {
          /* Termin für Termin: je Termin ein Linienstück, der Kopf wandert */
          for (let j = 1; j < p.px.length; j++) B.line(Object.assign({}, base, { id: 'p:' + p.i + ':s' + j, x1: p.px[j - 1][0], y1: p.px[j - 1][1], x2: p.px[j][0], y2: p.px[j][1], stroke: col, sw, cap: 'round', st: tStep(TERM.indexOf(p.pts[j].d)), ord: 1, ef: 'zeichnen', zv: zvH(p, { stroke: hebeF, sw: 4.5 }) }));
        } else B.poly(Object.assign({}, base, { id: 'p:' + p.i + ':l', pts: p.px, stroke: col, sw, cap: 'round', st: st0, ord: 1, ef: 'zeichnen', zv: zvH(p, { stroke: hebeF, sw: 4.5 }), tip: GS.tip(p.nm, [B.t('{n} Berichtstermine', { n: p.pts.length })]) }));
        p.pts.forEach((q, j) => {
          if (j === p.pts.length - 1 && !terminPlan) return;
          const stj = terminPlan && !alles ? tStep(TERM.indexOf(q.d)) : st0, c = P2(q.f, q.b);
          B.circle(Object.assign({}, base, { id: 'p:' + p.i + ':pt' + j, cx: c[0], cy: c[1], r: 5.5, fill: 'bg', stroke: col, sw: 2.5, st: stj, ord: 2, dl: terminPlan ? 0.5 : 0.75, ef: 'wachsen', wvon: 0, zv: zvH(p, { stroke: hebeF }), tip: ptTip(p, q), bind: D.cellBind(q.r, B, 'puffer') }));
        });
        /* Kopf: Endstand groß, im Plan Termin für Termin wandernd */
        const hzv = {}, nzv = {};
        const nk = nameBox.get(p);
        if (terminPlan && !alles) {
          p.pts.forEach((q, j) => { if (!j) return; const s = tStep(TERM.indexOf(q.d)); hzv[s] = Object.assign({}, hzv[s] || {}, { cx: p.px[j][0], cy: p.px[j][1] }); });
        }
        const h0 = terminPlan && !alles ? p.px[0] : p.head;
        B.circle(Object.assign({}, base, { id: 'p:' + p.i + ':k', cx: h0[0], cy: h0[1], r: 11, fill: col, stroke: 'bg', sw: 3, st: st0, ord: 3, dl: terminPlan ? 0.1 : 0.85, ef: 'wachsen', wvon: 0, zv: mischZv(Object.keys(hzv).length ? hzv : undefined, sK, !alles && isH(p) ? { fill: hebeF, r: 13 } : null),
          tip: GS.tip(p.nm, [B.t('Stand {d}: Fortschritt {f}, Pufferverbrauch {b}', { d: p.L.d, f: pz(p.f), b: pz(p.b) }), B.t('Zone: {z}', { z: zoneZ(p) }), p.kum != null ? B.t('Rate insgesamt: {r}', { r: rateTxt(p.kum) }) : null, p.nTrend ? B.t('Rate der letzten {n} Termine: {r}', { n: p.nTrend, r: rateTxt(p.rate) }) : null]), bind: D.cellBind(p.L.r, B, 'puffer') }));
        /* Name am Kopf */
        if (terminPlan && !alles) {
          const LB = tLab.get(p), k0 = LB.get(st0) || nk; let vor = k0;
          for (let s = st0 + 1; s <= nTS; s++) { const kk = LB.get(s); if (kk && (Math.abs(kk.x - vor.x) > 0.5 || Math.abs(kk.y - vor.y) > 0.5)) { nzv[s] = { x: kk.x + 2, y: kk.y }; vor = kk; } }
          B.text(Object.assign({}, base, { id: 'p:' + p.i + ':n', x: k0.x + 2, y: k0.y, w: labF.get(p).w, h: labF.get(p).h, text: p.nm, size: lab, weight: 700, color: 'text', st: st0, ord: 4, dl: 0.2, ef: 'einblenden', maxLines: 2, noshrink: true, zv: mischZv(nzv, sK, !alles && isH(p) ? { color: hebeT } : null), bind: D.cellBind(p.L.r, B, 'projekt') }));
        } else B.text(Object.assign({}, base, { id: 'p:' + p.i + ':n', x: nk.x + 2, y: nk.y, w: labF.get(p).w, h: labF.get(p).h, text: p.nm, size: lab, weight: 700, color: alles && isH(p) ? hebeT : 'text', st: st0, ord: 4, dl: 0.95, ef: 'einblenden', maxLines: 2, noshrink: true, zv: zvH(p, { color: hebeT }), bind: D.cellBind(p.L.r, B, 'projekt') }));
        if (p.endPx) {
          /* Prognose: gestrichelt vom Kopf bis 100 % Fortschritt; sie deckt sich von links auf, als wüchse sie aus dem Kopf heraus */
          const ueber = p.gekappt, endP = p.endPx;
          const tipP = GS.tip(B.t('Prognose für „{p}“', { p: p.nm }), [p.nTrend ? B.t('Trend der letzten {n} Termine seit {d}: {r}', { n: p.nTrend, d: p.vonDatum, r: rateTxt(p.rate) }) : B.t('Rate insgesamt: {r}', { r: rateTxt(p.rate) }), B.t('Pufferverbrauch bei 100 % Fortschritt: {v}', { v: pz(p.ende) }), tageTxt(p) || null]);
          B.poly(Object.assign({}, base, { id: 'p:' + p.i + ':pg', pts: [p.head, endP], stroke: col, sw: alles && isH(p) ? 3.5 : 2.5, dash: 'dash', arrow: ueber ? 'end' : null, st: sF, ord: 5, ef: 'zeichnen', ori: 'links', dl: 0.1 + 0.1 * p.i, zv: zvH(p, { stroke: hebeF, sw: 3.5 }), tip: tipP }));
          if (!ueber) B.circle(Object.assign({}, base, { id: 'p:' + p.i + ':pe', cx: endP[0], cy: endP[1], r: 8, fill: 'bg', stroke: col, sw: 3, st: sF, ord: 6, ef: 'wachsen', wvon: 0, dl: 0.9 + 0.1 * p.i, zv: zvH(p, { stroke: hebeF }), tip: tipP }));
          p.labY = endP[1];
        }
      });
      /* Prognosewerte rechts neben der Fläche, entzerrt */
      const PL = P.filter((p) => p.endPx).map((p) => ({ p, y: p.labY, h: lab * 1.15 }));
      GS.entzerren(PL, top, bot);
      PL.forEach((it) => {
        const p = it.p;
        B.text({ id: 'p:' + p.i + ':pv', grp: 'p' + p.i, kat: p.nm, x: x1 + 14, y: it.y, vAnchor: 'middle', text: pz(p.ende), size: lab, weight: 700, color: p.ende > 100 ? 'negText' : alles && isH(p) ? hebeT : 'text', st: sF, ord: 7, dl: 0.85, ef: 'einblenden', maxLines: 1, zv: zvH(p, { color: p.ende > 100 ? T.c.negText : hebeT }), tip: GS.tip(p.nm, [tageTxt(p) || pz(p.ende)]) });
      });
      /* Wörter in den Zonen: innerhalb der schrägen Zone, frei von Köpfen und Namen, möglichst frei von Linien; eine Schriftgröße für alle drei */
      const zKand = (size) => ZONEN.map((z, zi) => {
        const tw = GS.textW(wort[zi], size, 700, T) + 6, th = size * 1.2, pad = 5, kand = [];
        for (let s = 0; s <= 48; s++) {
          const f = zi === 2 ? 1 + s * 2 : 99 - s * 2, xL = zi === 2 ? xs(f) : xs(f) - tw, xR = xL + tw;
          if (xL < x0 + 6 || xR > x1 - 6) continue;
          const fL = xs.inv(xL), fR = xs.inv(xR);
          let y;
          if (zi === 0) { y = bot - pad - 4 - th; if (y < ys(gg(fL)) + pad) continue; }
          else if (zi === 1) { const yo = ys(gr(fL)) + pad, yu = ys(gg(fR)) - pad - th; if (yu < yo) continue; y = (yo + yu) / 2; }
          else { y = ys(100) + pad + 4; if (y + th > ys(gr(fR)) - pad) continue; }
          kand.push({ x: xL, y, w: tw, h: th, vor: s * 3 });
        }
        return kand;
      });
      let zSize = sm, ZK = null;
      for (const size of [txt, lab, sm]) { const k = zKand(size); if (k.every((x) => x.length)) { zSize = size; ZK = k; break; } }
      if (!ZK) ZK = zKand(sm);
      ZONEN.forEach((z, zi) => {
        const k = bester(ZK[zi], hart, weich, null);
        if (!k) return;
        hart.push(k);
        B.text({ id: 'zw:' + z[0], x: k.x + 3, y: k.y, text: wort[zi], size: zSize, weight: 700, color: GS.textFarbe(T.status[z[0]], T, zf[zi]), st: 0, ord: 6, dl: 0.2 + 0.15 * zi, ef: 'einblenden', dim: false, maxLines: 1, bind: 'felder.' + z[1], tip: GS.tip(wort[zi], [zTip[zi]]) });
      });
      /* Stand des Berichts (Termin für Termin): wechselt mit jedem Schritt */
      if (terminPlan && !alles && nT) {
        const tv = {}; TERM.forEach((d, ti) => { const s = tStep(ti); if (s > 1) tv[s] = { text: B.t('Bericht {d}', { d }), lines: [B.t('Bericht {d}', { d })] }; });
        const t0 = B.t('Bericht {d}', { d: TERM[Math.max(0, tGrp - 1)] }), tw = GS.max(TERM.map((d) => GS.textW(B.t('Bericht {d}', { d }), lab, 700, T))) + 4;
        B.text({ id: 'stand', x: x1 - tw, y: chart.y - 2, w: tw, text: t0, size: lab, weight: 700, color: hebeT, align: 'right', maxLines: 1, st: 1, ord: 0, ef: 'einblenden', dim: false, zv: Object.keys(tv).length ? tv : undefined, aus: sF });
      }

      /* ---------------------------------------------------------------- Liste je Projekt */
      const lx = panel.x, lw = panel.w, stL = (p) => (alles ? 0 : terminPlan ? nTS : stEnde(p));
      let y = panel.y;
      const kx = [lx, lx + nameX + nameW, lx + nameX + nameW + rateW];
      if (lay.liste) {
        [[kopf1, kx[0], nameX + nameW - 12, 'left'], [B.t('Puffer je Fortschritt'), kx[1], rateW - 12, 'right'], [B.t('Prognose bei 100 %'), kx[2], progW2, 'right']].forEach(([t, x, w, al], j) =>
          B.text({ id: 'l:k' + j, x, y, w, h: spKopfH - 14, va: 'bottom', text: t, size: sm, weight: 700, color: 'muted', align: al, maxLines: 2, st: j === 2 ? sF : 0, dim: false }));
        y += spKopfH;
        B.line({ id: 'l:kl', x1: lx, y1: y - 6, x2: lx + lw, y2: y - 6, stroke: 'lineStrong', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
      }
      /* Lesehilfe zu Beginn: was die Zonen bedeuten; weicht der Liste, sobald die ersten Projekte erscheinen (nur, wenn Platz ist) */
      const erkl = [B.t('Puffer reicht beim jetzigen Tempo, kein Eingriff nötig'), B.t('Puffer schwindet, Gegenmaßnahmen vorbereiten'), B.t('Termin in Gefahr, Gegenmaßnahmen umsetzen')], steil = B.t('Je steiler ein Verlauf, desto schneller schwindet der Puffer im Verhältnis zur Arbeit.');
      const lhH = 14 + GS.sum(ZONEN.map((z, zi) => lab * 1.2 + 2 + B.mass(erkl[zi], sm, 400, lw - nameX).h + 18)) + 6 + B.mass(steil, sm, 400, lw).h;
      if (!alles && y + lhH <= panel.y + panel.h) {
        const aus = terminPlan ? nTS : 1, bz = { st: 0, aus, dim: false, ord: 8 };
        let gy = y + 14;
        ZONEN.forEach((z, zi) => {
          GS.statusMarke(B, 'lh:' + zi + ':m', lx + 14, gy + lab * 0.6, z[0], Object.assign({}, bz, { dl: 0.3 + 0.15 * zi }), 11);
          const t1 = B.text(Object.assign({}, bz, { id: 'lh:' + zi, x: lx + nameX, y: gy, w: lw - nameX, text: wort[zi], size: lab, weight: 700, color: 'text', maxLines: 1, dl: 0.3 + 0.15 * zi, ef: 'einblenden' }));
          const t2 = B.text(Object.assign({}, bz, { id: 'lh:' + zi + ':t', x: lx + nameX, y: t1.y + t1.h + 2, w: lw - nameX, text: erkl[zi], size: sm, color: 'muted', maxLines: 2, dl: 0.35 + 0.15 * zi, ef: 'einblenden' }));
          gy = t2.y + t2.h + 18;
        });
        B.text(Object.assign({}, bz, { id: 'lh:steil', x: lx, y: gy + 6, w: lw, text: steil, size: sm, color: 'muted', maxLines: 3, dl: 0.8, ef: 'einblenden' }));
      }
      if (lay.liste) {
        P.forEach((p, i) => {
          const rh = rowH[i], st = stL(p), base = { grp: 'p' + p.i, kat: p.nm, st, ord: 10 + i * 0.1 }, y0 = y + 10;
          const tip = GS.tip(p.nm, [B.t('Zone: {z}', { z: zoneZ(p) }), B.t('Richtung: {r}', { r: richtTxt(p) }), p.kum != null ? B.t('Rate insgesamt: {r}', { r: rateTxt(p.kum) }) : null, p.nTrend ? B.t('Rate der letzten {n} Termine: {r}', { n: p.nTrend, r: rateTxt(p.rate) }) : null, p.ende != null ? B.t('Pufferverbrauch bei 100 % Fortschritt: {v}', { v: pz(p.ende) }) : null, tageTxt(p) || null]);
          if (isH(p)) B.rect(Object.assign({}, base, { id: 'l:' + p.i + ':h', x: lx - 10, y: y + 3, w: lw + 20, h: rh - 6, fill: null, stroke: 'primary', sw: 2.5, rx: 6, st: alles ? 0 : sK, ord: 0, ef: 'zeichnen', dim: false }));
          GS.statusMarke(B, 'l:' + p.i + ':m', lx + 14, y0 + lab * 0.6, ZONEN[p.zone][0], Object.assign({}, base, { tip }), 11);
          const nt = B.text(Object.assign({}, base, { id: 'l:' + p.i + ':n', x: lx + nameX, y: y0, w: nameW - 8, h: lay.kompakt ? lab * T.font.lh : nameH(p), text: p.nm, size: lab, weight: 700, color: 'text', maxLines: lay.kompakt ? 1 : 3, noshrink: true, tip, bind: D.cellBind(p.L.r, B, 'projekt') }));
          if (!lay.kompakt) B.text(Object.assign({}, base, { id: 'l:' + p.i + ':z', x: lx + nameX, y: nt.y + nt.h + 4, w: nameW - 8, text: subTxt(p), size: sm, color: 'muted', maxLines: 2, dl: 0.1 }));
          B.text(Object.assign({}, base, { id: 'l:' + p.i + ':r', x: kx[1], y: y0, w: rateW - 12, text: rateTxt(p.rate), size: lab, weight: 700, color: p.rate != null && p.rate >= 1.05 ? 'negText' : 'text', align: 'right', maxLines: 1, dl: 0.15, tip }));
          B.text(Object.assign({}, base, { id: 'l:' + p.i + ':p', x: kx[2], y: y0, w: progW2, text: progTxt(p), size: lab, weight: 700, color: p.ende != null && p.ende > 100 ? 'negText' : 'text', align: 'right', maxLines: 1, st: sF, ord: 8, dl: 0.9, tip }));
          const tt = tageTxt(p); if (tt && !lay.kompakt) B.text(Object.assign({}, base, { id: 'l:' + p.i + ':t', x: kx[2], y: y0 + lab * 1.2 + 4, w: progW2, text: tt, size: sm, color: 'muted', align: 'right', maxLines: 1, st: sF, ord: 8, dl: 1 }));
          y += rh;
          B.line(Object.assign({}, base, { id: 'l:' + p.i + ':l', x1: lx, y1: y, x2: lx + lw, y2: y, stroke: 'line', sw: 1.5, role: 'tabelle', ef: 'einblenden' }));
        });
        y += 16;
      }
      /* Zahl der Projekte je Zone */
      if (lay.summe) {
        let sx = lx;
        [0, 1, 2].forEach((z) => {
          const t = B.t('{n} {z}', { n: GS.fmt(nZ[z], 0), z: wort[z] }), tw = GS.textW(t, lab, nZ[z] ? 700 : 400, T);
          GS.statusMarke(B, 'sum:' + z + ':m', sx + 11, y + lab * 0.62, ZONEN[z][0], { st: sK, ord: z, dl: 0.1 * z, dim: false }, 10);
          B.text({ id: 'sum:' + z, x: sx + 28, y, text: t, size: lab, weight: nZ[z] ? 700 : 400, color: nZ[z] ? 'text' : 'muted', maxLines: 1, st: sK, ord: z, dl: 0.1 * z, dim: false, tip: GS.tip(wort[z], P.filter((p) => p.zone === z).map((p) => p.nm)) });
          sx += 28 + tw + 30;
        });
        y += lab * 1.6;
      }
      if (lay.hinweis) { B.text({ id: 'hinweis', x: lx, y: y + 8, w: lw, text: hinweis, size: sm, color: 'muted', st: sF, ord: 9, dl: 1.1, dim: false }); y += hinwH + 8; }
      y += 22;
      /* Kernsatz */
      const kY = Math.max(y, panel.y + panel.h - kH);
      kernBox(B, { id: 'kern', x: lx, y: Math.min(kY, box.y + box.h - kH), w: lw, text: kText, zahl: lay.zahl ? kZahl.text : null, zahlEl: lay.zahl ? kZahlEl : null, zahlFarbe: h.tageEnde != null ? (h.tageEnde > 0.5 ? T.c.negText : hebeT) : h.ende > 100 ? T.c.negText : hebeT, gross: 44, base: { st: sK, ord: 20 },
        tip: GS.tip(h.nm, [h.nTrend ? B.t('Trend der letzten {n} Termine seit {d}: {r}', { n: h.nTrend, d: h.vonDatum, r: rateTxt(h.rate) }) : null, h.ende != null ? B.t('Pufferverbrauch bei 100 % Fortschritt: {v}', { v: pz(h.ende) }) : null, h.tage ? B.t('Puffer: {t} Tage', { t: GS.fmt(h.tage, 0) }) : null]) });
    }
  });
  /* ================================================================ 246 Lösungsraum im morphologischen Kasten */
  const ZW = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  const zw = (B, n) => (n >= 2 && n <= 12 ? B.t(ZW[n]) : GS.fmt(n, 0));
  const STRICH = [null, 'dash', 'dot', 'fein', 'dash'];   /* Linienart je Konzept, zusätzlich zu Farbe und Nummer */
  const MAXR = 8, MAXO = 6, MAXK = 5;
  /* Wahl je Parameter: Nummern („3-2-1“, 0 = offen) oder Texte mit Semikolon („Public Cloud; Passkey“), Texte auch als eindeutiger Anfang */
  const wahlLesen = (s, R) => {
    const roh = String(s == null ? '' : s).trim();
    if (!roh) return { idx: R.map(() => null), fehl: [], zuviel: 0, leer: true };
    const tok = /[;|]/.test(roh) ? roh.split(/[;|]/) : /^[\d\s,/.–-]+$/.test(roh) ? roh.split(/[\s,/.–-]+/).filter((x) => x !== '') : [roh];
    const fehl = [];
    const idx = R.map((r, i) => {
      const t = i < tok.length ? String(tok[i]).trim() : '';
      if (!t || t === '-' || t === '0') return null;
      if (/^\d+$/.test(t)) { const k = +t - 1; if (k >= 0 && k < r.opt.length) return k; fehl.push(t); return null; }
      const tl = t.toLowerCase(); let k = r.opt.findIndex((o) => o.text.toLowerCase() === tl);
      if (k < 0) { const pre = r.opt.map((o, j) => (o.text.toLowerCase().startsWith(tl) ? j : -1)).filter((j) => j >= 0); if (pre.length === 1) k = pre[0]; }
      if (k < 0) fehl.push(t);
      return k < 0 ? null : k;
    });
    return { idx, fehl, zuviel: tok.slice(R.length).filter((x) => String(x).trim()).length, leer: false };
  };
  GS.modul({
    key: 'morphkasten', gruppe: 'entscheidung', name: 'Lösungsraum im morphologischen Kasten', symbol: 'konfiguration',
    kurz: 'Morphologischer Kasten (nach Zwicky): Zeilen sind die Parameter einer Lösung, daneben stehen ihre Ausprägungen; jedes Konzept ist ein Pfad, der je Parameter genau eine Ausprägung wählt. Berechnet werden die Größe des Lösungsraums als Produkt, die Parameter, in denen sich die Konzepte einig sind oder unterscheiden, die ungenutzten Ausprägungen und die Übereinstimmung je Paar.',
    daten: { spalten: [{ k: 'parameter', label: 'Parameter', typ: 'text' }, { k: 'a1', label: 'Ausprägung 1', typ: 'text' }, { k: 'a2', label: 'Ausprägung 2', typ: 'text' }, { k: 'a3', label: 'Ausprägung 3', typ: 'text' }, { k: 'a4', label: 'Ausprägung 4', typ: 'text' }, { k: 'a5', label: 'Ausprägung 5', typ: 'text' }], frei: 'beliebig' },
    felder: [
      { k: 'konzepte', typ: 'liste', label: 'Konzepte (bis zu fünf)', sub: [{ k: 'name', typ: 'text', label: 'Name' }, { k: 'wahl', typ: 'text', label: 'Wahl je Parameter', ph: '3-2-3-3-2-3', hilfe: 'Nummer der Ausprägung je Parameter, 0 = offen; oder die Ausprägungen mit Semikolon getrennt' }, { k: 'bewertung', typ: 'zahl', label: 'Bewertung (optional)' }] },
      { k: 'empfehlung', typ: 'text', label: 'Empfohlenes Konzept', std: '', hilfe: 'leer = Konzept mit der höchsten Bewertung' },
      { k: 'einheit', typ: 'text', label: 'Einheit der Bewertung', std: 'Punkte' },
      { k: 'unterschiede', typ: 'bool', label: 'Gemeinsamkeiten und Unterschiede hervorheben', std: true }],
    plaene: [['std', 'Lösungsraum, Konzept für Konzept, Unterschiede, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die drei Konzepte für das Kundenportal unterscheiden sich nur in Betrieb und Preismodell', untertitel: 'Morphologischer Kasten mit sechs Parametern und 22 Ausprägungen, je Konzept ein Pfad, Bewertung in Punkten', quelle: 'Architekturteam, Beispieldaten',
      felder: {
        konzepte: [{ name: 'Cloud-Plattform', wahl: '3-2-3-3-2-3', bewertung: 78 }, { name: 'Eigenbetrieb', wahl: '1-2-5-3-2-3', bewertung: 64 }, { name: 'Ausgelagert', wahl: '4-2-3-3-2-3', bewertung: 71 }],
        empfehlung: '', einheit: 'Punkte', unterschiede: true },
      daten: { spalten: [{ k: 'parameter', label: 'Parameter', typ: 'text' }, { k: 'a1', label: 'Ausprägung 1', typ: 'text' }, { k: 'a2', label: 'Ausprägung 2', typ: 'text' }, { k: 'a3', label: 'Ausprägung 3', typ: 'text' }, { k: 'a4', label: 'Ausprägung 4', typ: 'text' }, { k: 'a5', label: 'Ausprägung 5', typ: 'text' }],
        zeilen: [
          ['Betrieb', 'Eigenes RZ', 'Private Cloud', 'Public Cloud', 'Dienstleister', ''],
          ['Anmeldung', 'Passwort', 'Passkey', 'App-Freigabe', '', ''],
          ['Preismodell', 'Kostenlos', 'Monatsabo', 'Nach Nutzung', 'Freemium', 'Jahreslizenz'],
          ['Kanal', 'Web', 'App', 'Web und App', '', ''],
          ['Datenhaltung', 'Deutschland', 'EU', 'Weltweit', '', ''],
          ['Support', 'Chat', 'Telefon', 'Chatbot', 'Vor Ort', '']] }
    },
    build(g, B) {
      const T = B.T, lab = B.fs('label'), sm = B.fs('klein'), alles = B.plan === 'alles', box = B.box;
      const spk = B.spalten().map((s) => s.k);
      if (!spk.includes('parameter')) return B.warnung('Die Spalte „parameter“ fehlt.');
      let oc = spk.filter((k) => k !== 'parameter');
      if (!oc.length) return B.warnung('Es fehlen Spalten für die Ausprägungen.');
      if (oc.length > MAXO) { B.warnung('Gezeigt werden höchstens {m} Ausprägungen je Parameter; {n} weitere Spalten bleiben unberücksichtigt.', { m: MAXO, n: oc.length - MAXO }); oc = oc.slice(0, MAXO); }
      const zeilen = B.zeilen(); if (!zeilen.length) return B.warnung('Keine Daten.');
      /* Parameter mit ihren Ausprägungen (leere Zellen zählen nicht) */
      let R = []; let ohne = 0;
      zeilen.forEach((r) => {
        const opt = oc.filter((k) => !leer(r[k]) && String(r[k]).trim()).map((k) => ({ k, text: String(r[k]).trim() }));
        if (!opt.length) { if (!leer(r.parameter)) ohne++; return; }
        R.push({ r, nm: leer(r.parameter) ? B.t('Parameter {n}', { n: R.length + 1 }) : String(r.parameter).trim(), opt });
      });
      if (ohne) B.warnung('{n} Parameter ohne Ausprägung bleiben unberücksichtigt.', { n: ohne });
      if (!R.length) return B.warnung('Keine Ausprägungen eingetragen.');
      if (R.length > MAXR) { B.warnung('Gezeigt werden die ersten {m} Parameter; {n} weitere bleiben unberücksichtigt.', { m: MAXR, n: R.length - MAXR }); R = R.slice(0, MAXR); }
      const nR = R.length, anz = R.map((r) => r.opt.length), raum = anz.reduce((a, b) => a * b, 1), nOpt = GS.sum(anz), maxO = GS.max(anz);
      /* Konzepte als Pfade */
      const rohK = Array.isArray(g.felder && g.felder.konzepte) ? g.felder.konzepte : [];
      let K = [];
      rohK.forEach((c, fi) => {
        if (!c || typeof c !== 'object') return;
        const nm = leer(c.name) ? B.t('Konzept {n}', { n: K.length + 1 }) : String(c.name).trim(), w = wahlLesen(c.wahl, R);
        if (w.leer) { B.warnung('Konzept „{k}“ hat noch keine Wahl und bleibt unberücksichtigt.', { k: nm }); return; }
        w.fehl.forEach((t) => B.warnung('Konzept „{k}“: „{w}“ passt zu keiner Ausprägung.', { k: nm, w: t }));
        if (w.zuviel) B.warnung('Konzept „{k}“ nennt {n} Werte mehr, als es Parameter gibt; sie bleiben unberücksichtigt.', { k: nm, n: w.zuviel });
        const offen = w.idx.filter((x) => x == null).length;
        if (offen === nR) { B.warnung('Konzept „{k}“ wählt keine gültige Ausprägung und bleibt unberücksichtigt.', { k: nm }); return; }
        if (offen) B.warnung('Konzept „{k}“ legt {n} von {m} Parametern nicht fest.', { k: nm, n: offen, m: nR });
        K.push({ fi, nm, idx: w.idx, score: GS.isNum(c.bewertung) ? GS.num(c.bewertung) : null });
      });
      if (K.length > MAXK) { B.warnung('Gezeigt werden die ersten {m} Konzepte; {n} weitere bleiben unberücksichtigt.', { m: MAXK, n: K.length - MAXK }); K = K.slice(0, MAXK); }
      const nK = K.length;
      K.forEach((c, k) => { c.k = k; c.col = B.ser(k); c.dash = STRICH[k]; });
      if (!nK) B.warnung('Noch kein Konzept: Tragen Sie unter „Konzepte“ je Konzept die Wahl ein, zum Beispiel 3-2-1.');
      const namen = new Set(); K.forEach((c) => { if (namen.has(c.nm)) B.warnung('Der Name „{k}“ kommt mehrfach vor.', { k: c.nm }); namen.add(c.nm); });

      /* ---------------------------------------------------------------- Auswertung */
      R.forEach((r, i) => {
        r.wahl = K.map((c) => c.idx[i]);
        const def = r.wahl.filter((x) => x != null), d = new Set(def);
        r.nVar = d.size; r.konsens = nK >= 2 && def.length === nK && d.size === 1; r.diff = d.size >= 2;
        r.von = r.opt.map((o, j) => K.filter((c) => c.idx[i] === j));
      });
      const genutzt = GS.sum(R.map((r) => r.von.filter((x) => x.length).length));
      const teilraum = R.reduce((a, r) => a * Math.max(1, r.nVar), 1);
      const konsR = R.filter((r) => r.konsens), diffR = R.filter((r) => r.diff);
      K.forEach((c) => { c.eigen = nK >= 2 ? R.filter((r, i) => c.idx[i] != null && r.von[c.idx[i]].length === 1) : []; c.fest = c.idx.filter((x) => x != null).length; });
      const paare = [];
      for (let a = 1; a < nK; a++) for (let b = 0; b < a; b++) { const gl = R.filter((r, i) => K[a].idx[i] != null && K[a].idx[i] === K[b].idx[i]); paare.push({ a, b, gl, n: gl.length }); }
      const einheit = String(B.f('einheit', '') || '').trim();
      const scoreTxt = (c) => (c.score == null ? '' : D.ztext(c.score, Math.abs(c.score % 1) > 1e-9 ? 1 : 0, einheit));
      /* Empfehlung: Feld oder höchste Bewertung (bei Gleichstand keine) */
      let emp = null; const ef = String(B.f('empfehlung', '') || '').trim();
      if (ef) { emp = K.find((c) => c.nm === ef) || K.find((c) => c.nm.toLowerCase() === ef.toLowerCase()) || null; if (!emp) B.warnung('Konzept „{k}“ kommt unter den Konzepten nicht vor.', { k: ef }); }
      const mitS = K.filter((c) => c.score != null).sort((x, y) => y.score - x.score || x.k - y.k);
      if (!emp && !ef && mitS.length >= 2 && mitS[0].score > mitS[1].score) emp = mitS[0];
      const zeigU = B.fb('unterschiede', true) && nK >= 2;

      /* Kernsatz */
      const KK = nK === 2 ? B.t('Beide Konzepte') : B.t('Die {k} Konzepte', { k: zw(B, nK) });
      /* Parameternamen im Satz: im Deutschen schlicht, im Englischen in Anführungszeichen (Vorlage „{p}“ im Wörterbuch) */
      const nD = diffR.length, nm = (L) => aufzaehlen(B, L.map((r) => B.t('{p}', { p: r.nm })));
      let s1;
      if (!nK) s1 = B.t('Der Kasten spannt {r} Kombinationen auf; noch ist kein Konzept als Pfad eingetragen.', { r: GS.fmt(raum, 0) });
      else if (nK === 1) s1 = B.t('„{k}“ wählt eine von {r} Kombinationen; zum Vergleich fehlt ein zweites Konzept.', { k: K[0].nm, r: GS.fmt(raum, 0) });
      else if (!nD) s1 = konsR.length === nR ? B.t('{K} sind in allen {m} Parametern gleich.', { K: KK, m: zw(B, nR) }) : B.t('{K} widersprechen sich in keinem Parameter, legen aber nicht alle fest.', { K: KK });
      else if (nD === nR) s1 = B.t('{K} unterscheiden sich in allen {m} Parametern.', { K: KK, m: zw(B, nR) });
      else if (nD * 2 <= nR) s1 = nD === 1 ? B.t('{K} unterscheiden sich nur in einem von {m} Parametern: {a}.', { K: KK, m: zw(B, nR), a: nm(diffR) }) : B.t('{K} unterscheiden sich nur in {n} von {m} Parametern: {a}.', { K: KK, n: zw(B, nD), m: zw(B, nR), a: nm(diffR) });
      else s1 = konsR.length ? B.t('{K} unterscheiden sich in {n} von {m} Parametern; einig sind sie nur bei {a}.', { K: KK, n: zw(B, nD), m: zw(B, nR), a: nm(konsR) }) : B.t('{K} unterscheiden sich in {n} von {m} Parametern.', { K: KK, n: zw(B, nD), m: zw(B, nR) });
      let s2 = '';
      if (nK >= 2) s2 = genutzt * 2 < nOpt ? B.t('Zusammen nutzen sie nur {u} von {m} Ausprägungen.', { u: GS.fmt(genutzt, 0), m: GS.fmt(nOpt, 0) }) : B.t('Zusammen nutzen sie {u} von {m} Ausprägungen.', { u: GS.fmt(genutzt, 0), m: GS.fmt(nOpt, 0) });
      if (emp) s2 = emp.score == null ? B.t('Empfohlen ist „{k}“.', { k: emp.nm }) : B.t('Empfohlen ist „{k}“ ({v}).', { k: emp.nm, v: scoreTxt(emp) });
      const kText = s2 ? B.t('{a} {b}', { a: s1, b: s2 }) : s1;

      /* ---------------------------------------------------------------- Schritte */
      const einzeln = nK <= 4 ? nK : 3, nKS = nK > einzeln ? einzeln + 1 : nK;
      const kStep = (k) => (alles ? 0 : k < einzeln ? k + 1 : einzeln + 1);
      const sU = alles ? 0 : zeigU ? nKS + 1 : null, sK = alles ? 0 : (sU != null ? sU : nKS) + 1, sE = sU != null ? sU : sK;
      if (!alles) {
        B.schritt(0, B.t('Lösungsraum mit {r} Kombinationen', { r: GS.fmt(raum, 0) }));
        K.slice(0, einzeln).forEach((c, k) => B.schritt(k + 1, B.t('Konzept {n}: {k}', { n: k + 1, k: c.nm })));
        if (nK > einzeln) B.schritt(einzeln + 1, B.tn(nK - einzeln, 'Ein weiteres Konzept', '{n} weitere Konzepte'));
        if (sU != null) B.schritt(sU, B.t('Gemeinsamkeiten und Unterschiede'));
        B.schritt(sK, nK >= 2 ? B.t('Was die Konzepte unterscheidet') : B.t('Aussage'));
      }

      /* ---------------------------------------------------------------- Aufteilung */
      /* breit: Kasten links, rechts Konzepte, Übereinstimmung und Kernsatz; schmal: darunter eine fließende Legende und der Kernsatz */
      const schmal = box.w < 1150, gapP = schmal ? 32 : 56, LH = T.font.lh;
      const pw = schmal ? box.w : GS.clamp(Math.round(box.w * 0.25), 400, 500);
      const br = 14, nameX = 2 * br + 66;
      const eigenTxt = (c) => (c.eigen.length ? B.t('eigener Weg bei {a}', { a: nm(c.eigen) }) : B.t('kein eigener Weg'));
      const scoreW = mitS.length ? GS.max(K.map((c) => GS.textW(scoreTxt(c), lab, 700, T))) + 12 : 0;
      const nameW = pw - nameX - scoreW, empT = B.t('empfohlen'), empW = GS.textW(empT, sm, 700, T) + 12;
      /* „empfohlen“ steht rechts in der Zeile darunter, wenn es neben den eigenen Weg passt, sonst in einer eigenen Zeile */
      const empNeben = (c) => emp === c && GS.textW(eigenTxt(c), sm, 400, T) + empW <= pw - nameX;
      const subW = (c) => (empNeben(c) ? pw - nameX - empW : pw - nameX - 8);
      const lay = { zust: zeigU && !schmal, sub: zeigU && !schmal, matrix: nK >= 2 && !schmal, kern: true };
      const legKopfH = sm * 1.2 + 14;
      const nameHL = (c) => Math.min(B.mass(c.nm, lab, 700, nameW - 8).h, 2 * lab * LH);
      if (K.some((c) => (schmal ? GS.textW(c.nm, lab, 700, T) + 4 > pw * 0.6 : B.mass(c.nm, lab, 700, nameW - 8).h > 2 * lab * LH + 1))) B.warnung('Lange Namen von Konzepten werden gekürzt; der volle Name steht im Tooltip.');
      const legRowH = (c) => Math.max(2 * br, nameHL(c)) + (lay.sub ? 4 + B.mass(eigenTxt(c), sm, 400, subW(c)).h : 0) + (emp === c && !(lay.sub && empNeben(c)) ? sm * 1.2 + 2 : 0) + 16;
      const flussW = (c) => 2 * br + 62 + Math.min(GS.textW(c.nm, lab, 700, T) + 4, pw * 0.6) + (c.score != null ? 12 + GS.textW(scoreTxt(c), sm, 400, T) : 0);
      const rhF = 2 * br + 14;
      const fluss = () => { const pos = []; let x = 0, row = 0; K.forEach((c) => { const w = flussW(c); if (x > 0 && x + w > pw) { x = 0; row++; } pos.push({ c, x, row, w }); x += w + 32; }); return { pos, h: nK ? (row + 1) * rhF : 0 }; };
      const zustH = () => (lay.zust ? sm * 1.25 * 2 + 22 : 0);
      const chM = sm * 1.2 + 12, cwM = nK >= 2 ? Math.min(118, Math.floor((pw - 2 * br - 16) / (nK - 1)) - 6) : 0;
      const matH = () => (lay.matrix ? sm * 1.2 + 12 + 2 * br + 6 + (nK - 1) * (chM + 6) + 12 : 0);
      const kM = () => kernMass(B, { text: kText, w: pw });
      const panelHv = () => (schmal ? fluss().h + (lay.kern ? (nK ? 16 : 0) + kM().h : 0) : (nK ? legKopfH + GS.sum(K.map(legRowH)) + 8 : 0) + zustH() + matH() + 16 + kM().h);
      /* Der Kasten braucht je Parameter eine Zeile, in der eine Textzeile mit bis zu drei Rahmen Platz hat */
      const gyMin = nK ? (nK + 1) * 4 + 8 : 14, hdrH = Math.round(B.fs('titel') * 1.2);
      const kopfGrid = hdrH + 16 + (nK ? 2 * br + 4 : 0);
      const chNeed = sm * LH + 2 * (Math.min(nK, 3) * 2 + 3) + 2;
      const gridMin = kopfGrid + gyMin + nR * chNeed + (nR - 1) * gyMin;
      if (box.h < gridMin) {
        /* Zu flach für den Kasten: nur Lösungsraum und Kernsatz, mit Warnung */
        B.warnung('Zu wenig Platz für den Kasten mit {n} Parametern: Gezeigt werden nur Lösungsraum und Kernsatz.', { n: nR });
        const bg = B.fs('titel'), rt = GS.fmt(raum, 0), bw = GS.textW(rt, bg, 700, T), lt = B.t('mögliche Kombinationen'), hw = bw + 16 + GS.textW(lt, lab, 700, T) + 48;
        B.text({ id: 'raum', x: box.x, y: box.y, text: rt, size: bg, weight: 700, color: GS.textFarbe(T.c.primary, T), maxLines: 1, st: 0, ef: 'zaehlen', zahl: { wert: raum, dec: 0 }, dim: false });
        B.text({ id: 'raum:t', x: box.x + bw + 16, y: box.y + (bg * LH - lab * LH) / 2, text: lt, size: lab, weight: 700, color: 'text', maxLines: 1, st: 0, dim: false });
        const kw = Math.min(box.w - hw, 900);
        if (kw >= 360) kernBox(B, { id: 'kern', x: box.x + hw, y: box.y, w: kw, text: kText, base: { st: 0 } });
        return;
      }
      if (schmal) { if (box.h - gapP - panelHv() < gridMin) lay.kern = false; }
      else for (const k of ['zust', 'sub', 'matrix']) { if (panelHv() <= box.h) break; lay[k] = false; }
      const panelH = panelHv();
      if (schmal) { if (!lay.kern) B.warnung('Zu wenig Platz für den Kernsatz: Er entfällt in diesem Format.'); }
      else if (panelH > box.h + 1) B.warnung('Zu wenig Platz für Konzepte und Kernsatz: Format vergrößern oder weniger Konzepte zeigen.');
      else if (nK >= 2 && !lay.matrix) B.warnung('Zu wenig Platz für die Übereinstimmung je Paar: Sie entfällt in diesem Format.');
      const G = schmal ? { x: box.x, y: box.y, w: box.w, h: box.h - (panelH ? panelH + gapP : 0) } : { x: box.x, y: box.y, w: box.w - pw - gapP, h: box.h };
      const panel = schmal ? { x: box.x, y: G.y + G.h + gapP, w: box.w, h: panelH } : { x: box.x + box.w - pw, y: box.y, w: pw, h: box.h };

      /* ---------------------------------------------------------------- Kasten: Maße */
      let gy = nK ? GS.clamp((nK + 1) * 8 + 8, 28, 56) : 18;
      const gTop0 = G.y + kopfGrid;
      const chAus = (gyy) => (G.y + G.h - gTop0 - gyy - (nR - 1) * gyy) / nR;
      let ch = chAus(gy);
      const chMin = Math.max(chNeed, sm * 1.25 + 14), chMax = lab * 3 + 18;
      if (ch < chMin) { gy = gyMin; ch = chAus(gy); }
      if (ch < chNeed - 0.5) B.warnung('Zu wenig Platz für {n} Parameter: Format vergrößern oder Parameter zusammenfassen.', { n: nR });
      ch = Math.max(20, Math.min(ch, chMax));
      const gTop = gTop0 + gy, rowY = (i) => gTop + i * (ch + gy);
      const dyL = nK > 1 ? Math.min(10, (gy - 12) / (nK - 1)) : 0;
      const gapY = (k, i) => rowY(i) - gy / 2 + (k - (nK - 1) / 2) * dyL;   /* Spur im Zwischenraum über Zeile i */
      /* Spalten: Parameter links, Ausprägungen, rechts das Urteil je Parameter (schmal nur ein Haken neben dem Parameter) */
      const annT = (r) => (r.konsens ? B.t('gleich') : r.diff ? B.t('{n} Varianten', { n: GS.fmt(r.nVar, 0) }) : '');
      const annW = zeigU && !schmal ? Math.max(...R.map((r) => GS.textW(annT(r), sm, 700, T) + (r.konsens ? 30 : 0)), 60) + 22 : 0;
      const hakW = zeigU && schmal ? 26 : 0;
      const parW = GS.clamp(GS.max(R.map((r) => GS.textW(r.nm, lab, 700, T))) + 22 + hakW, 130, Math.round(G.w * 0.22));
      const cx0 = G.x + parW, cxEnd = G.x + G.w - annW, gc = 10, colW = (cxEnd - cx0) / maxO, cw = colW - gc;
      const fi = nK ? Math.max(2, Math.min(4, (ch - sm * 1.2 - 8) / (2 * nK))) : 0;   /* Abstand der geschachtelten Rahmen */
      const padV = ch >= 50 ? 5 : 3, insV = (n) => n * fi + padV, insH = (n) => n * fi + 4;
      /* eine Schriftgröße für alle Zellen: die größte, in der jede Ausprägung ungekürzt passt */
      const zLines = (n, s) => Math.max(1, Math.floor((ch - 2 * insV(n) + 2) / (s * LH)));
      const passt = (s) => R.every((r) => r.opt.every((o, j) => { const n = r.von ? r.von[j].length : 0, f = GS.fit({ text: o.text, size: s, weight: 400, w: cw - 2 * insH(n), maxLines: zLines(n, s), noshrink: true }, T); return !f.overflow && !f.hart; }));
      const cs = [lab, 22, sm].find((s) => s <= lab && ch >= s * 1.2 + 10 && passt(s)) || sm;
      if (!passt(cs)) B.warnung('Lange Ausprägungen werden in den Zellen gekürzt: Texte kürzen oder Format vergrößern.');
      const dx = nK > 1 ? Math.min(16, (cw - 28) / (nK - 1)) : 0;
      const laneX = (k, j) => cx0 + j * colW + cw / 2 + (k - (nK - 1) / 2) * dx;
      const zellF = T.c.panel2, konsF = GS.mix(T.c.primary, T.c.bg, T.dark ? 0.62 : 0.8), leerF = T.c.bg;
      const hebeT = GS.textFarbe(T.c.primary, T);

      /* ---------------------------------------------------------------- Kopf: Größe des Lösungsraums */
      const big = B.fs('titel'), raumTxt = GS.fmt(raum, 0), bigW = GS.textW(raumTxt, big, 700, T);
      const formel = nR > 1 ? anz.map((a) => GS.fmt(a, 0)).join('\u00a0×\u00a0') : B.tn(anz[0], 'eine Ausprägung', '{n} Ausprägungen');
      const kTip = GS.tip(B.t('Lösungsraum'), [B.t('{f} = {r} Kombinationen', { f: formel, r: raumTxt }), nK >= 2 ? B.t('Aus den gewählten Ausprägungen lassen sich {t} Kombinationen bilden ({p} des Lösungsraums).', { t: GS.fmt(teilraum, 0), p: pz(teilraum / raum * 100, teilraum / raum < 0.01 ? 1 : 0) }) : null]);
      B.text({ id: 'raum', x: G.x, y: G.y, text: raumTxt, size: big, weight: 700, color: hebeT, maxLines: 1, st: 0, ord: 0, ef: 'zaehlen', zahl: { wert: raum, dec: 0 }, dim: false, tip: kTip });
      const lx0 = G.x + bigW + 16, labT = B.t('mögliche Kombinationen');
      const labW = Math.max(GS.textW(labT, lab, 700, T), GS.textW(formel, sm, 400, T)) + 8;
      B.text({ id: 'raum:t', x: lx0, y: G.y + hdrH / 2 - lab * 1.2 + 2, text: labT, size: lab, weight: 700, color: 'text', maxLines: 1, st: 0, ord: 1, dl: 0.2, ef: 'einblenden', dim: false });
      B.text({ id: 'raum:f', x: lx0, y: G.y + hdrH / 2 + 4, text: formel, size: sm, color: 'muted', maxLines: 1, st: 0, ord: 1, dl: 0.4, ef: 'einblenden', dim: false, tip: kTip });
      /* Nutzung der Ausprägungen: wächst Konzept für Konzept (Textwechsel) */
      const nutzTxt = (s) => {
        const da = K.filter((c) => kStep(c.k) <= s);
        if (!da.length) return B.t('{m} Ausprägungen in {n} Parametern', { m: GS.fmt(nOpt, 0), n: GS.fmt(nR, 0) });
        const u = GS.sum(R.map((r, i) => new Set(da.map((c) => c.idx[i]).filter((x) => x != null)).size));
        return B.tn(da.length, 'Ein Konzept nutzt {u} von {m} Ausprägungen', '{n} Konzepte nutzen {u} von {m} Ausprägungen', { u: GS.fmt(u, 0), m: GS.fmt(nOpt, 0) });
      };
      const stX = lx0 + labW + 24, stW = G.x + G.w - stX;
      const nutzFit = (t) => GS.fit({ text: t, size: sm, weight: 700, w: stW, maxLines: 2, noshrink: true }, T);
      const nutzAlle = (alles ? [99] : GS.range(nKS + 1)).map(nutzTxt);
      if (stW >= 160 && nutzAlle.every((t) => { const f = nutzFit(t); return !f.overflow && !f.hart; })) {
        const zvN = {}; if (!alles) for (let s = 1; s <= nKS; s++) { const t = nutzTxt(s); zvN[s] = { text: t, lines: nutzFit(t).lines }; }
        const t0 = nutzAlle[0];
        B.text({ id: 'nutzung', x: stX, y: G.y, w: stW, h: hdrH, va: 'middle', align: 'right', text: t0, size: sm, weight: 700, color: 'muted', maxLines: 2, st: 0, ord: 2, dl: 0.5, ef: 'einblenden', dim: false, zv: Object.keys(zvN).length ? zvN : undefined,
          tip: GS.tip(B.t('Nutzung der Ausprägungen'), [B.t('genutzt: {u} von {m}', { u: GS.fmt(genutzt, 0), m: GS.fmt(nOpt, 0) }), B.t('von keinem Konzept gewählt: {f}', { f: GS.fmt(nOpt - genutzt, 0) })]) });
      }

      /* ---------------------------------------------------------------- Pfade (unter den Zellen, die sie verdecken) */
      const badgeCy = G.y + hdrH + 16 + br;
      const bI = K.map((c) => ({ c, y: laneX(c.k, c.idx[0] != null ? c.idx[0] : 0), h: 2 * br + 2 }));
      GS.entzerren(bI, cx0, cxEnd); K.forEach((c, k) => { c.bx = bI[k].y; });
      K.forEach((c) => {
        const k = c.k, runs = []; let cur = null;
        R.forEach((r, i) => {
          const j = c.idx[i]; if (j == null) { cur = null; return; }
          const x = laneX(k, j);
          if (!cur) { cur = []; runs.push(cur); if (i === 0) cur.push([c.bx, badgeCy + br], [c.bx, gapY(k, 0)], [x, gapY(k, 0)]); }
          else { const xp = cur[cur.length - 1][0]; cur.push([xp, gapY(k, i)], [x, gapY(k, i)]); }
          cur.push([x, rowY(i) + ch / 2]);
        });
        const wahlT = R.map((r, i) => (c.idx[i] == null ? B.t('{p}: offen', { p: r.nm }) : B.t('{p}: {o}', { p: r.nm, o: r.opt[c.idx[i]].text })));
        c.tip = GS.tip(B.t('Konzept {n}: {k}', { n: c.k + 1, k: c.nm }), wahlT.concat(c.score != null ? [B.t('Bewertung: {v}', { v: scoreTxt(c) })] : []));
        runs.filter((p) => p.length >= 2).forEach((pts, ri) => B.poly({ id: 'k:' + k + ':p' + ri, grp: 'k' + k, kat: c.nm, pts, stroke: c.col, sw: alles && emp === c ? 5.5 : 3.5, dash: c.dash, cap: c.dash === 'dot' ? 'round' : 'butt', fill: null, st: kStep(k), ord: 1, ef: 'zeichnen', ori: 'oben', zv: !alles && emp === c ? { [sK]: { sw: 5.5 } } : undefined, tip: c.tip }));
      });

      /* ---------------------------------------------------------------- Zellen, Rahmen, Parameter */
      R.forEach((r, i) => {
        const y = rowY(i), konsT = zeigU && r.konsens;
        r.opt.forEach((o, j) => {
          const x = cx0 + j * colW, von = r.von[j], ungenutzt = zeigU && !von.length;
          const fEnd = konsT && von.length ? konsF : ungenutzt || (konsT && !von.length) ? leerF : zellF, tEnd = ungenutzt ? T.c.muted : T.c.text;
          const tip = GS.tip(B.t('{p}: {o}', { p: r.nm, o: o.text }), [von.length ? B.t('gewählt von {k}', { k: aufzaehlen(B, von.map((c) => c.nm)) }) : nK ? B.t('von keinem Konzept gewählt') : null, B.t('Ausprägung {j} von {n}', { j: j + 1, n: r.opt.length })]);
          const zv = !alles && sU != null && (fEnd !== zellF || tEnd !== T.c.text);
          B.rect({ id: 'z:' + i + ':' + j, x, y, w: cw, h: ch, fill: alles ? fEnd : zellF, stroke: T.c.line, sw: 1.5, rx: 6, st: 0, ord: 2, dl: 0.04 * i + 0.02 * j, ef: 'einblenden', dim: false, zv: zv ? { [sU]: { fill: fEnd } } : undefined, tip });
          const iv = insV(von.length), ih = insH(von.length);
          B.text({ id: 'z:' + i + ':' + j + ':t', x: x + ih, y: y + iv - 1, w: cw - 2 * ih, h: ch - 2 * iv + 2, va: 'middle', align: 'center', text: o.text, size: cs, color: alles ? tEnd : T.c.text, maxLines: zLines(von.length, cs), st: 0, ord: 3, dl: 0.04 * i + 0.02 * j + 0.1, ef: 'einblenden', dim: false,
            zv: zv && tEnd !== T.c.text ? { [sU]: { color: tEnd } } : undefined, tip, bind: D.cellBind(r.r, B, o.k) });
          /* Rahmen der Konzepte, die hier wählen: geschachtelt, je in Farbe und Linienart des Konzepts */
          von.forEach((c, q) => B.rect({ id: 'z:' + i + ':' + j + ':k' + c.k, grp: 'k' + c.k, kat: c.nm, x: x + q * fi, y: y + q * fi, w: cw - 2 * q * fi, h: ch - 2 * q * fi, fill: null, stroke: c.col, sw: 2.5, dash: c.dash, rx: Math.max(2, 6 - q), st: kStep(c.k), ord: 4, dl: 0.15 + 0.75 * (i + 0.5) / nR, ef: 'zeichnen', ori: 'oben', tip: c.tip }));
        });
        /* Parameter: einige Zeilen treten zurück, die strittigen bleiben kräftig */
        B.text({ id: 'par:' + i, x: G.x, y, w: parW - 18 - hakW, h: ch, va: 'middle', text: r.nm, size: lab, weight: 700, color: alles && konsT ? T.c.muted : T.c.text, maxLines: Math.max(1, Math.min(2, Math.floor(ch / (lab * 1.18)))), st: 0, ord: 2, dl: 0.04 * i, ef: 'einblenden', dim: false,
          zv: !alles && konsT ? { [sU]: { color: T.c.muted } } : undefined, bind: D.cellBind(r.r, B, 'parameter'),
          tip: GS.tip(r.nm, [B.tn(r.opt.length, 'eine Ausprägung', '{n} Ausprägungen'), nK >= 2 ? (r.konsens ? B.t('alle Konzepte wählen „{o}“', { o: r.opt[r.wahl[0]].text }) : r.diff ? B.t('{n} verschiedene Ausprägungen gewählt', { n: GS.fmt(r.nVar, 0) }) : B.t('nicht von allen Konzepten festgelegt')) : null]) });
        /* Urteil je Parameter rechts: gleich (mit Haken) oder Zahl der Varianten */
        if (zeigU && schmal && r.konsens) GS.E.haken(B, 'an:' + i + ':h', cx0 - 26, y + ch / 2, 10, hebeT, { st: sU, ord: 5, dl: 0.1 + 0.05 * i, dim: false });
        else if (zeigU && !schmal && annT(r)) {
          const ax = cxEnd + 14, bz = { st: sU, ord: 5, dl: 0.1 + 0.05 * i, dim: false };
          if (r.konsens) GS.E.haken(B, 'an:' + i + ':h', ax + 10, y + ch / 2, 11, hebeT, bz);
          B.text(Object.assign({}, bz, { id: 'an:' + i, x: ax + (r.konsens ? 28 : 0), y, w: annW - 14 - (r.konsens ? 28 : 0), h: ch, va: 'middle', text: annT(r), size: sm, weight: 700, color: r.konsens ? 'muted' : 'text', maxLines: 1, ef: 'einblenden' }));
        }
      });
      /* Nummern am Anfang der Pfade */
      K.forEach((c) => {
        const base = { grp: 'k' + c.k, kat: c.nm, st: kStep(c.k), ord: 6, tip: c.tip };
        B.circle(Object.assign({}, base, { id: 'k:' + c.k + ':b', cx: c.bx, cy: badgeCy, r: br, fill: c.col, stroke: T.c.bg, sw: 2, ef: 'wachsen', wvon: 0, zv: !alles && emp === c ? { [sK]: { r: br + 3 } } : undefined }));
        B.text(Object.assign({}, base, { id: 'k:' + c.k + ':bn', x: c.bx - br, y: badgeCy - br, w: 2 * br, h: 2 * br, va: 'middle', align: 'center', text: GS.fmt(c.k + 1, 0), size: sm, weight: 700, color: GS.auf(c.col, T), maxLines: 1, ef: 'einblenden', dl: 0.1 }));
      });

      /* ---------------------------------------------------------------- Seitenleiste: Konzepte, Lesehilfe, Übereinstimmung, Kernsatz */
      const lx = panel.x, lw = panel.w; let y = panel.y;
      if (schmal && nK) {
        const fl = fluss();
        fl.pos.forEach(({ c, x, row, w }) => {
          const base = { grp: 'k' + c.k, kat: c.nm, st: kStep(c.k), ord: 10 + c.k * 0.1, tip: c.tip }, x0 = lx + x, cy = y + row * rhF + rhF / 2, nw = Math.min(GS.textW(c.nm, lab, 700, T) + 4, pw * 0.6);
          if (emp === c) B.rect({ id: 'leg:' + c.k + ':e', x: x0 - 10, y: cy - rhF / 2 + 2, w: w + 20, h: rhF - 4, fill: null, stroke: 'primary', sw: 2.5, rx: 6, st: sK, ord: 0, ef: 'zeichnen', dim: false });
          B.circle(Object.assign({}, base, { id: 'leg:' + c.k + ':b', cx: x0 + br, cy, r: br, fill: c.col, stroke: null, ef: 'wachsen', wvon: 0 }));
          B.text(Object.assign({}, base, { id: 'leg:' + c.k + ':bn', x: x0, y: cy - br, w: 2 * br, h: 2 * br, va: 'middle', align: 'center', text: GS.fmt(c.k + 1, 0), size: sm, weight: 700, color: GS.auf(c.col, T), maxLines: 1 }));
          B.line(Object.assign({}, base, { id: 'leg:' + c.k + ':m', x1: x0 + 2 * br + 8, y1: cy, x2: x0 + 2 * br + 50, y2: cy, stroke: c.col, sw: 4, dash: c.dash, cap: c.dash === 'dot' ? 'round' : 'butt', ef: 'zeichnen', role: 'legende' }));
          B.text(Object.assign({}, base, { id: 'leg:' + c.k, x: x0 + 2 * br + 62, y: cy - lab * LH / 2, w: nw, h: lab * LH, text: c.nm, size: lab, weight: 700, color: 'text', maxLines: 1, noshrink: true, bind: 'felder.konzepte.' + c.fi + '.name' }));
          if (c.score != null) B.text(Object.assign({}, base, { id: 'leg:' + c.k + ':s', x: x0 + 2 * br + 62 + nw + 12, y: cy - sm * LH / 2, text: scoreTxt(c), size: sm, color: emp === c && alles ? hebeT : 'muted', maxLines: 1, bind: 'felder.konzepte.' + c.fi + '.bewertung', zv: !alles && emp === c ? { [sK]: { color: hebeT } } : undefined }));
        });
        y += fl.h;
      }
      if (!schmal && nK) {
        B.text({ id: 'leg:k', x: lx, y, w: nameX + nameW, text: B.t('Konzepte'), size: sm, weight: 700, color: 'muted', maxLines: 1, st: 1, dim: false });
        if (mitS.length) B.text({ id: 'leg:s', x: lx + lw - scoreW, y, w: scoreW, text: B.t('Bewertung'), size: sm, weight: 700, color: 'muted', align: 'right', maxLines: 1, st: 1, dim: false });
        y += legKopfH;
        B.line({ id: 'leg:l', x1: lx, y1: y - 7, x2: lx + lw, y2: y - 7, stroke: 'lineStrong', sw: 1.5, st: 1, dim: false, role: 'tabelle' });
        K.forEach((c) => {
          const rh = legRowH(c), st = kStep(c.k), base = { grp: 'k' + c.k, kat: c.nm, st, ord: 10 + c.k * 0.1, tip: c.tip }, y0 = y + 9, cy = y0 + Math.max(2 * br, lab * 1.2) / 2;
          if (emp === c) B.rect({ id: 'leg:' + c.k + ':e', x: lx - 10, y: y + 2, w: lw + 20, h: rh - 4, fill: null, stroke: 'primary', sw: 2.5, rx: 6, st: sK, ord: 0, ef: 'zeichnen', dim: false });
          B.circle(Object.assign({}, base, { id: 'leg:' + c.k + ':b', cx: lx + br, cy, r: br, fill: c.col, stroke: null, ef: 'wachsen', wvon: 0 }));
          B.text(Object.assign({}, base, { id: 'leg:' + c.k + ':bn', x: lx, y: cy - br, w: 2 * br, h: 2 * br, va: 'middle', align: 'center', text: GS.fmt(c.k + 1, 0), size: sm, weight: 700, color: GS.auf(c.col, T), maxLines: 1 }));
          B.line(Object.assign({}, base, { id: 'leg:' + c.k + ':m', x1: lx + 2 * br + 10, y1: cy, x2: lx + nameX - 14, y2: cy, stroke: c.col, sw: 4, dash: c.dash, cap: c.dash === 'dot' ? 'round' : 'butt', ef: 'zeichnen', role: 'legende' }));
          const nt = B.text(Object.assign({}, base, { id: 'leg:' + c.k, x: lx + nameX, y: cy - lab * 0.6, w: nameW - 8, h: nameHL(c), text: c.nm, size: lab, weight: 700, color: 'text', maxLines: 2, noshrink: true, bind: 'felder.konzepte.' + c.fi + '.name' }));
          if (c.score != null) B.text(Object.assign({}, base, { id: 'leg:' + c.k + ':s', x: lx + lw - scoreW, y: cy - lab * 0.6, w: scoreW, text: scoreTxt(c), size: lab, weight: 700, color: emp === c && alles ? hebeT : 'text', align: 'right', maxLines: 1, bind: 'felder.konzepte.' + c.fi + '.bewertung', zv: !alles && emp === c ? { [sK]: { color: hebeT } } : undefined }));
          let sy = Math.max(nt.y + nt.h, cy + br) + 4;
          if (lay.sub) {
            const ut = B.text(Object.assign({}, base, { id: 'leg:' + c.k + ':u', x: lx + nameX, y: sy, w: subW(c), text: eigenTxt(c), size: sm, color: 'muted', maxLines: 3, st: sE, dl: 0.1 * c.k }));
            if (!empNeben(c)) sy = ut.y + ut.h + 2;
          }
          if (emp === c) B.text(Object.assign({}, base, { id: 'leg:' + c.k + ':em', x: lx + lw - empW, y: sy, w: empW, text: empT, size: sm, weight: 700, color: hebeT, align: 'right', maxLines: 1, st: sK }));
          y += rh;
          B.line(Object.assign({}, base, { id: 'leg:' + c.k + ':l', x1: lx, y1: y, x2: lx + lw, y2: y, stroke: 'line', sw: 1.5, role: 'tabelle', ef: 'einblenden', tip: undefined }));
        });
        y += 8;
      }
      /* Lesehilfe zu Beginn: wie der Kasten zu lesen ist; weicht der Liste, sobald das erste Konzept erscheint (nur, wenn Platz ist) */
      if (!alles && nK && !schmal) {
        const lh = [B.t('Jede Zeile ist ein Parameter der Lösung, jede Zelle eine seiner Ausprägungen.'), B.t('Ein Konzept wählt je Parameter genau eine Ausprägung; sein Pfad verbindet die Wahl von oben nach unten.'), B.t('Der Lösungsraum ist das Produkt der Ausprägungen je Parameter: {f} ergibt {r} Kombinationen.', { f: formel, r: raumTxt })];
        const tx = lx + 58, tw = lw - 58, hh = sm * 1.2 + 14 + GS.sum(lh.map((t) => B.mass(t, sm, 400, tw).h + 18));
        if (hh <= panel.h * 0.75) {
          const bz = { st: 0, aus: 1, dim: false, ord: 60 };
          B.text(Object.assign({}, bz, { id: 'lh:k', x: lx, y: panel.y, w: lw, text: B.t('So lesen Sie den Kasten'), size: sm, weight: 700, color: 'muted', maxLines: 1, ef: 'einblenden', dl: 0.6 }));
          let ly = panel.y + sm * 1.2 + 14;
          lh.forEach((t, j) => {
            const d = { dl: 0.8 + 0.25 * j }, my = ly + sm * 0.6;
            if (j === 0) B.rect(Object.assign({}, bz, d, { id: 'lh:0:m', x: lx, y: my - 13, w: 42, h: 26, fill: zellF, stroke: T.c.line, sw: 1.5, rx: 4, ef: 'einblenden' }));
            if (j === 1) B.poly(Object.assign({}, bz, d, { id: 'lh:1:m', pts: [[lx + 8, my - 16], [lx + 8, my], [lx + 34, my], [lx + 34, my + 16]], stroke: B.ser(0), sw: 3.5, fill: null, ef: 'zeichnen' }));
            if (j === 2) B.text(Object.assign({}, bz, d, { id: 'lh:2:m', x: lx, y: ly - 4, w: 46, text: '×', size: 40, weight: 700, color: hebeT, align: 'center', maxLines: 1, ef: 'einblenden' }));
            const tt = B.text(Object.assign({}, bz, d, { id: 'lh:' + j, x: tx, y: ly, w: tw, text: t, size: sm, color: 'text', maxLines: 4, ef: 'einblenden' }));
            ly = tt.y + tt.h + 18;
          });
        }
      }
      /* Lesehilfe zu den Zellen */
      if (lay.zust) {
        const bz = { st: sU, ord: 30, dim: false }, sw0 = 34, sh0 = sm * 1.05;
        [[konsF, B.t('von allen Konzepten gewählt')], [leerF, B.t('von keinem Konzept gewählt')]].forEach(([f, t], j) => {
          const yy = y + 10 + j * sm * 1.25;
          B.rect(Object.assign({}, bz, { id: 'zu:' + j, x: lx, y: yy + (sm * 1.2 - sh0) / 2, w: sw0, h: sh0, fill: f, stroke: T.c.line, sw: 1.5, rx: 4, ef: 'einblenden', dl: 0.2 + 0.1 * j }));
          B.text(Object.assign({}, bz, { id: 'zu:' + j + ':t', x: lx + sw0 + 12, y: yy, w: lw - sw0 - 12, text: t, size: sm, color: j ? 'muted' : 'text', maxLines: 1, ef: 'einblenden', dl: 0.25 + 0.1 * j }));
        });
        y += zustH();
      }
      /* Übereinstimmung je Paar: Dreiecksmatrix mit den Nummern der Konzepte */
      if (lay.matrix) {
        const stM = sE, bz = { st: stM, ord: 40, dim: false };
        B.text(Object.assign({}, bz, { id: 'mx:k', x: lx, y: y + 6, w: lw, text: B.t('Gleiche Wahl je Paar von Konzepten'), size: sm, weight: 700, color: 'muted', maxLines: 1, ef: 'einblenden' }));
        const my = y + 6 + sm * 1.2 + 6, mx0 = lx + 2 * br + 16;
        for (let b = 0; b < nK - 1; b++) {
          const c = K[b], cx = mx0 + b * (cwM + 6) + cwM / 2;
          B.circle(Object.assign({}, bz, { id: 'mx:c' + b, cx, cy: my + br, r: br, fill: c.col, stroke: null, ef: 'wachsen', wvon: 0, tip: c.tip }));
          B.text(Object.assign({}, bz, { id: 'mx:c' + b + ':t', x: cx - br, y: my, w: 2 * br, h: 2 * br, va: 'middle', align: 'center', text: GS.fmt(b + 1, 0), size: sm, weight: 700, color: GS.auf(c.col, T), maxLines: 1 }));
        }
        for (let a = 1; a < nK; a++) {
          const c = K[a], ry = my + 2 * br + 6 + (a - 1) * (chM + 6);
          B.circle(Object.assign({}, bz, { id: 'mx:r' + a, cx: lx + br, cy: ry + chM / 2, r: br, fill: c.col, stroke: null, ef: 'wachsen', wvon: 0, tip: c.tip }));
          B.text(Object.assign({}, bz, { id: 'mx:r' + a + ':t', x: lx, y: ry + chM / 2 - br, w: 2 * br, h: 2 * br, va: 'middle', align: 'center', text: GS.fmt(a + 1, 0), size: sm, weight: 700, color: GS.auf(c.col, T), maxLines: 1 }));
          for (let b = 0; b < a; b++) {
            const p = paare.find((q) => q.a === a && q.b === b), share = p.n / nR, f = GS.mix(T.c.primary, T.c.bg, T.dark ? 0.85 - 0.6 * share : 0.92 - 0.62 * share);
            const verschieden = R.filter((r, i) => K[a].idx[i] != null && K[b].idx[i] != null && K[a].idx[i] !== K[b].idx[i]);
            const tip = GS.tip(B.t('{a} und {b}', { a: K[b].nm, b: c.nm }), [p.n ? B.t('gleich bei {a}', { a: nm(p.gl) }) : B.t('in keinem Parameter gleich'), verschieden.length ? B.t('verschieden bei {a}', { a: nm(verschieden) }) : null]);
            const x = mx0 + b * (cwM + 6);
            B.rect(Object.assign({}, bz, { id: 'mx:' + a + ':' + b, x, y: ry, w: cwM, h: chM, fill: f, stroke: null, rx: 4, ef: 'einblenden', dl: 0.1 * (a + b), tip }));
            B.text(Object.assign({}, bz, { id: 'mx:' + a + ':' + b + ':t', x: x + 4, y: ry, w: cwM - 8, h: chM, va: 'middle', align: 'center', text: B.t('{g} von {m}', { g: GS.fmt(p.n, 0), m: GS.fmt(nR, 0) }), size: sm, weight: 700, color: GS.auf(f, T), maxLines: 1, ef: 'einblenden', dl: 0.1 * (a + b) + 0.1, tip }));
          }
        }
        y += matH();
      }
      y += nK ? 16 : 0;
      const kH = kM().h, kY = Math.max(y, panel.y + panel.h - kH);
      if (lay.kern) kernBox(B, { id: 'kern', x: lx, y: Math.min(kY, box.y + box.h - kH), w: lw, text: kText, base: { st: sK, ord: 50 },
        tip: GS.tip(B.t('Lösungsraum'), [B.t('{f} = {r} Kombinationen', { f: formel, r: raumTxt }), nK >= 2 ? B.t('einig bei {n} von {m} Parametern', { n: GS.fmt(konsR.length, 0), m: GS.fmt(nR, 0) }) : null, nK ? B.t('genutzt: {u} von {m}', { u: GS.fmt(genutzt, 0), m: GS.fmt(nOpt, 0) }) : null]) });
    }
  });

})();
