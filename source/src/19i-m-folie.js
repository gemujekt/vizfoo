/* vizfoo · Folie aus mehreren Teilen (gemeinsamer Titel, Aufteilung in Felder) und freier Textblock */
'use strict';
(() => {
  /* Aufteilungen der Inhaltsfläche einer Folie: je Feld [x, y, breite, höhe] in Anteilen der Fläche.
     Die Bezeichnungen werden beim Anzeigen übersetzt. */
  GS.AUFTEILUNG = GS.nachschlagewerk({
    '1-1': { name: 'Zwei Hälften', felder: [[0, 0, 1 / 2, 1], [1 / 2, 0, 1 / 2, 1]] },
    '2-1': { name: 'Zwei Drittel links, ein Drittel rechts', felder: [[0, 0, 2 / 3, 1], [2 / 3, 0, 1 / 3, 1]] },
    '1-2': { name: 'Ein Drittel links, zwei Drittel rechts', felder: [[0, 0, 1 / 3, 1], [1 / 3, 0, 2 / 3, 1]] },
    '1-1-1': { name: 'Drei Spalten', felder: [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]] },
    'oben-unten': { name: 'Oben und unten', felder: [[0, 0, 1, 1 / 2], [0, 1 / 2, 1, 1 / 2]] },
    '1+2': { name: 'Links groß, rechts zwei übereinander', felder: [[0, 0, 1 / 2, 1], [1 / 2, 0, 1 / 2, 1 / 2], [1 / 2, 1 / 2, 1 / 2, 1 / 2]] },
    '2x2': { name: 'Vier Felder', felder: [[0, 0, 1 / 2, 1 / 2], [1 / 2, 0, 1 / 2, 1 / 2], [0, 1 / 2, 1 / 2, 1 / 2], [1 / 2, 1 / 2, 1 / 2, 1 / 2]] }
  });
  GS.aufteilung = (g) => GS.AUFTEILUNG[(g && g.felder && g.felder.aufteilung)] || GS.AUFTEILUNG['1-1'];
  /* Teile einer Folie: vollständige Grafiken mit `feld` (Nummer des Feldes ab 0). Sie stehen in der Folie, nicht in der Liste des Projekts. */
  GS.teile = (g) => (g && g.modul === 'folie' && Array.isArray(g.teile) ? g.teile : []);
  GS.teilIn = (g, feld) => GS.teile(g).find((t) => t.feld === feld) || null;
  GS.folieVon = (p, id) => ((p && p.grafiken) || []).find((g) => GS.teile(g).some((t) => t.id === id)) || null;
  GS.grafikVon = (p, id) => { for (const g of (p && p.grafiken) || []) { if (g.id === id) return g; const t = GS.teile(g).find((x) => x.id === id); if (t) return t; } return null; };
  GS.alleGrafiken = (p) => [].concat(...((p && p.grafiken) || []).map((g) => [g].concat(GS.teile(g))));
  /* Flächen der Felder in der Inhaltsfläche */
  GS.folienFelder = (g, box) => {
    const luecke = 48;
    return GS.aufteilung(g).felder.map((f) => {
      let x0 = box.x + f[0] * box.w, x1 = box.x + (f[0] + f[2]) * box.w, y0 = box.y + f[1] * box.h, y1 = box.y + (f[1] + f[3]) * box.h;
      if (f[0] > 0.001) x0 += luecke / 2; if (f[0] + f[2] < 0.999) x1 -= luecke / 2;
      if (f[1] > 0.001) y0 += luecke / 2; if (f[1] + f[3] < 0.999) y1 -= luecke / 2;
      return { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
    });
  };
  const teilMass = (t) => (GS.MASSSTAB.includes(+t.massstab) ? +t.massstab : 1);
  const zvSchieben = (zv, off) => { const o = {}; Object.keys(zv).forEach((k) => { o[+k + off] = zv[k]; }); return o; };
  const zvEnde = (zv) => { const keys = Object.keys(zv).map(Number).sort((a, b) => a - b); return { 0: Object.assign({}, ...keys.map((q) => zv[q])) }; };

  /* Einen Teil in sein Feld bauen.
     art 'aktiv': der gerade bearbeitete Teil, mit eigenen Kennungen, Bindungen und Schritten;
     art 'kontext': Nachbar des bearbeiteten Teils, fertig aufgebaut und ohne Schritte;
     art 'folge': Teil der ganzen Folie, seine Schritte beginnen bei `ab`. Gibt den letzten belegten Schritt zurück. */
  GS.teilBauen = async (B, t, feld, i, art, ab, eigenePlaene) => {
    const m = GS.MODULE[t.modul], R = B.root, pre = art === 'aktiv' ? '' : 't' + i + ':', s = teilMass(t);
    if (!m) {
      /* Form aus einer neueren Fassung: Der Teil bleibt und zeigt im Feld einen Platzhalter */
      const Z = GS.Zeichenschutz, satz = GS.tg(Z.TEXTE.unbekannt), i0 = R.els.length;
      B.warnung('Feld {n}: {w}', { n: i + 1, w: satz });
      Z.kasten(new GS.B({ g: t, T: B.T, W: B.W, H: B.H, ctx: B.ctx, prefix: pre, root: R, box: feld }), feld, satz);
      R.els.slice(i0).forEach((e) => { if (art !== 'aktiv') e.teil = t.id; if (art === 'kontext') e.kontext = true; else e.st = ab; });
      return ab;
    }
    if (t.modul === 'folie' || t.modul === 'lagebild') { B.warnung('Feld {n}: Diese Darstellung kann nicht Teil einer Folie sein.', { n: i + 1 }); return ab; }
    const k = GS.clamp(Math.min(feld.w / 1500, feld.h / 760) * 1.2, 0.8, 1);
    const b = new GS.B({ g: t, T: B.T, W: B.W, H: B.H, ctx: B.ctx, prefix: pre, k, box: { x: feld.x, y: feld.y, w: feld.w / s, h: feld.h / s } });
    b.plan = art === 'aktiv' || (art === 'folge' && eigenePlaene) ? (t.schrittplan || m.planStd || 'std') : 'alles';
    const base = { st: 0, ef: 'einblenden', dim: false, ord: 0 };
    /* Zwischenüberschrift des Teils mit feiner Linie */
    if (t.titel) {
      const h = b.text(Object.assign({}, base, { id: 'titel', role: 'zwischentitel', bind: 'titel', x: b.box.x, y: b.box.y, w: b.box.w, text: t.titel, size: 26, weight: 700, color: 'title', maxLines: 2 }));
      b.line(Object.assign({}, base, { id: 'titel:l', role: 'zwischentitel', x1: b.box.x, y1: h.y + h.h + 10, x2: b.box.x + b.box.w, y2: h.y + h.h + 10, stroke: 'line', sw: 2 }));
      const y = h.y + h.h + 30; b.box = { x: b.box.x, y, w: b.box.w, h: Math.max(60, feld.y + feld.h / s - y) };
    }
    try { await m.build(t, b); }
    catch (e) { console.error(e); B.warnung('Feld {n}: Fehler beim Aufbau: {f}', { n: i + 1, f: e.message }); }
    if (art === 'aktiv') { GS.extrasBauen(t, b); GS.anpassungenAnwenden(t, b); }
    /* im Studio: ein Teil ohne Inhalt bleibt sichtbar und anklickbar */
    if (B.ctx.platzhalter && !b.els.some((e) => e.role !== 'zwischentitel')) {
      b.rect({ id: 'leer', role: 'leerhinweis', x: b.box.x, y: b.box.y, w: b.box.w, h: b.box.h, fill: null, stroke: 'line', sw: 2, dash: '8 8', rx: 6, st: 0, dim: false });
      b.text({ id: 'leer:t', role: 'leerhinweis', x: b.box.x + 20, y: b.box.y, w: b.box.w - 40, h: b.box.h, text: B.t('{name}: noch ohne Inhalt', { name: GS.tmg(t.modul, m.name) }), size: B.fs('label'), color: 'muted', align: 'center', va: 'middle', st: 0, dim: false });
    }
    /* im Studio: feiner Rahmen um das Feld des bearbeiteten Teils */
    if (art === 'aktiv' && B.ctx.platzhalter) b.rect({ id: 'teilrahmen', role: 'platzhalter', x: feld.x - 14 / s, y: feld.y - 14 / s, w: (feld.w + 28) / s, h: (feld.h + 28) / s, fill: null, stroke: 'primary', sw: 2, dash: '6 6', rx: 6, st: 0, dim: false, op: 0.6 });
    if (b.plan === 'alles') b.els.forEach((e) => { if (e.role !== 'extra' || e.st == null) e.st = 0; });
    if (s !== 1) {
      b.els.forEach((e) => { GS.skaliereEl(e, s, feld.x, feld.y, 0, 0); if (e.t === 'text') e.skaliert = s; });
      Object.values(b.clips).forEach((c) => { c.x = feld.x + (c.x - feld.x) * s; c.y = feld.y + (c.y - feld.y) * s; c.w *= s; c.h *= s; });
    }
    let max = 0;
    b.els.forEach((e) => { if (e.st > max) max = e.st; if (e.aus != null && e.aus > max) max = e.aus; if (e.zv) Object.keys(e.zv).forEach((q) => { if (+q > max) max = +q; }); });
    Object.values(b.clips).forEach((c) => Object.keys(c.zv || {}).forEach((q) => { if (+q > max) max = +q; }));
    if (b.plan === 'alles') max = Math.min(max, Math.max(0, ...b.els.map((e) => e.st || 0)));
    const name = (n) => pre + n;
    b.els.forEach((e) => {
      if (art !== 'aktiv') {
        e.teil = t.id; delete e.bind; delete e.ziehen;
        if (typeof e.grp === 'string') e.grp = name(e.grp);
        if (typeof e.legende === 'string') e.legende = name(e.legende);
        if (e.clip) e.clip = name(e.clip);
      }
      if (art === 'kontext') { e.st = 0; e.aus = undefined; e.kontext = true; if (e.zv) e.zv = zvEnde(e.zv); }
      else if (art === 'folge' && ab) { e.st += ab; if (e.aus != null) e.aus += ab; if (e.zv) e.zv = zvSchieben(e.zv, ab); }
      R.ids.add(e.id); R.els.push(e);
    });
    Object.keys(b.clips).forEach((n) => { const c = b.clips[n]; if (c.zv) c.zv = art === 'kontext' ? zvEnde(c.zv) : zvSchieben(c.zv, art === 'folge' ? ab : 0); R.clips[art === 'aktiv' ? n : name(n)] = c; });
    if (art !== 'kontext') {
      b.stepTitles.forEach((x, n) => { if (x && !R.stepTitles[n + ab]) R.stepTitles[n + ab] = x; });
      Object.keys(b.stepHebe).forEach((n) => { R.stepHebe[+n + ab] = (R.stepHebe[+n + ab] || []).concat(b.stepHebe[n].map((id) => (b.ids.has(pre + id) ? pre + id : id))); });
      if (art === 'aktiv') Object.keys(b.stepKamera).forEach((n) => { R.stepKamera[+n + ab] = b.stepKamera[n]; });
      if (art === 'folge' && ab && !R.stepTitles[ab]) R.stepTitles[ab] = t.titel || GS.tmg(t.modul, m.name);
    }
    b.warn.forEach((w) => R.warn.push(GS.tm('folie', 'Feld {n}: {w}', { n: i + 1, w })));
    if (b.legende0 && art === 'aktiv') R.legende0 = b.legende0;
    return ab + max;
  };

  GS.modul({
    key: 'folie', gruppe: 'frei', name: 'Folie aus mehreren Teilen', symbol: 'kennzahl',
    kurz: 'Eine Folie mit gemeinsamem Titel, deren Fläche sich mehrere Darstellungen und Textblöcke teilen, etwa Grafik links und Text rechts.',
    felder: [{ k: 'aufteilung', typ: 'auswahl', label: 'Aufteilung', opt: Object.keys(GS.AUFTEILUNG).map((k) => [k, GS.AUFTEILUNG[k].name]), std: '1-1' }],
    plaene: [['teil', 'Teil für Teil'], ['schritte', 'Jeder Teil mit seinen eigenen Schritten'], ['alles', 'Alles auf einmal']],
    beispiel: { titel: 'Die Folie verbindet eine Darstellung mit ihrer Einordnung', untertitel: '', quelle: '', kennzeichnung: 'beispiel', felder: { aufteilung: '1-1' } },
    async build(g, B) {
      const felder = GS.folienFelder(g, B.box), aktiv = B.ctx.teilAktiv || null, plan = B.plan;
      const teile = GS.teile(g).filter((t) => t.feld >= 0 && t.feld < felder.length).sort((a, b) => a.feld - b.feld);
      let ab = 0, erster = true;
      for (let i = 0; i < felder.length; i++) {
        const t = teile.find((x) => x.feld === i), f = felder[i];
        if (!t) {
          /* freies Feld: nur im Studio sichtbar */
          if (B.ctx.platzhalter) {
            B.rect({ id: 'frei:' + i, role: 'platzhalter', feld: i, x: f.x, y: f.y, w: f.w, h: f.h, fill: null, stroke: 'line', sw: 2, dash: '8 8', rx: 6, st: 0, dim: false });
            B.text({ id: 'frei:' + i + ':t', role: 'platzhalter', feld: i, x: f.x + 20, y: f.y, w: f.w - 40, h: f.h, text: B.t('Feld {n} ist frei: Darstellung oder Textblock einfügen', { n: i + 1 }), size: B.fs('label'), color: 'muted', align: 'center', va: 'middle', st: 0, dim: false });
          }
          continue;
        }
        if (aktiv) await GS.teilBauen(B, t, f, i, t.id === aktiv ? 'aktiv' : 'kontext', 0);
        else if (plan === 'alles') await GS.teilBauen(B, t, f, i, 'kontext', 0);
        else { const start = erster ? 0 : ab + 1; ab = await GS.teilBauen(B, t, f, i, 'folge', start, plan === 'schritte'); }
        erster = false;
      }
      if (!aktiv) B.root.els.forEach((e) => { if (e.kontext) delete e.kontext; });
    }
  });

  /* ================================================================ Freier Textblock */
  GS.modul({
    key: 'textblock', gruppe: 'frei', name: 'Textblock mit Absätzen und Aufzählung', symbol: 'merksatz',
    kurz: 'Freier Text für Einordnung, Kernaussagen oder nächste Schritte: Absätze und Aufzählungspunkte, auf Wunsch mit einer großen Kennzahl darüber. Auch als Teil einer Folie neben einer Darstellung.',
    felder: [
      { k: 'text', typ: 'area', label: 'Text', std: '', hilfe: 'Absätze durch eine Leerzeile trennen; Zeilen mit „- “ am Anfang werden Aufzählungspunkte' },
      { k: 'kennzahl', typ: 'text', label: 'Kennzahl (groß, optional)', std: '' }, { k: 'kennzahlText', typ: 'text', label: 'Beschriftung der Kennzahl', std: '' },
      { k: 'kasten', typ: 'bool', label: 'Farbig hinterlegen', std: false }],
    plaene: [['absatz', 'Absatz für Absatz'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Punkte entscheiden über den Erfolg der Einführung', untertitel: 'Einordnung der Projektleitung', quelle: '',
      felder: { text: 'Die Einführung liegt im Plan, hängt aber an drei Voraussetzungen.\n\n- Die Schnittstelle zum Bestandssystem ist bis Ende März abgenommen\n- Der Fachbereich stellt zwei Personen für den Test frei\n- Die Schulungen beginnen vier Wochen vor dem Start\n\nOhne diese Punkte verschiebt sich der Start um ein Quartal.', kennzahl: '', kennzahlText: '', kasten: false }
    },
    build(g, B) {
      const T = B.T, kasten = B.fb('kasten', false), pad = kasten ? 28 : 0;
      const box = { x: B.box.x + pad, y: B.box.y + pad, w: B.box.w - 2 * pad, h: B.box.h - 2 * pad };
      const roh = String(B.f('text', '') || '').replace(/\r/g, ''), kz = String(B.f('kennzahl', '') || '').trim();
      /* Blöcke: Absatz oder Aufzählungspunkt, je mit Zeile im Feld (für die Prüfung) */
      const bl = [];
      roh.split('\n').forEach((z) => {
        const t = z.trim(), p = /^[-–•*]\s+(.*)$/.exec(t);
        if (!t) { if (bl.length) bl[bl.length - 1].ende = true; return; }
        const letzter = bl[bl.length - 1];
        if (p) bl.push({ art: 'punkt', text: p[1] });
        else if (letzter && letzter.art === 'absatz' && !letzter.ende) letzter.text += ' ' + t;
        else bl.push({ art: 'absatz', text: t });
      });
      if (!bl.length && !kz) return B.warnung('Kein Text.');
      if (kasten) B.rect({ id: 'kasten', x: B.box.x, y: B.box.y, w: B.box.w, h: B.box.h, fill: 'panel3', rx: 6, st: 0, dim: false, ef: 'einblenden' });
      let y = box.y, gruppe = 0;
      if (kz) {
        const z = B.text({ id: 'kz', x: box.x, y, w: box.w, text: kz, size: B.fs(72), weight: 700, color: 'primary', maxLines: 1, st: 0, bind: 'felder.kennzahl' });
        y = z.y + z.h + 2;
        const zt = String(B.f('kennzahlText', '') || '');
        if (zt) { const u = B.text({ id: 'kz:t', x: box.x, y, w: box.w, text: zt, size: B.fs('label'), color: 'muted', maxLines: 3, st: 0, bind: 'felder.kennzahlText' }); y = u.y + u.h; }
        y += 28;
      }
      /* Schrift so wählen, dass alles in die Fläche passt: von Textgröße bis zur kleinsten Schrift */
      const ein = 34, hoehe = (size) => { let h = 0; bl.forEach((b, i) => { const w = box.w - (b.art === 'punkt' ? ein : 0); h += B.mass(b.text, size, 400, w).h + (i < bl.length - 1 ? (b.art === 'punkt' && bl[i + 1].art === 'punkt' ? size * 0.45 : size * 0.8) : 0); }); return h; };
      let size = GS.FS.text; const frei = box.y + box.h - y;
      while (size > GS.FS.klein && hoehe(size) > frei) size -= 2;
      bl.forEach((b, i) => {
        if (i > 0 && !(b.art === 'punkt' && bl[i - 1].art === 'punkt')) gruppe++;
        const st = B.plan === 'absatz' ? gruppe : 0;
        if (B.plan === 'absatz' && st > 0) B.schritt(st, b.text.length > 60 ? b.text.slice(0, 57) + '…' : b.text);
        const base = { st, ord: i, grp: 'b' + i, ef: 'einblenden' };
        const rest = Math.max(size * 1.3, box.y + box.h - y);
        if (b.art === 'punkt') {
          B.rect(Object.assign({}, base, { id: 'p:' + i + ':m', x: box.x + 4, y: y + size * 0.48, w: 12, h: 12, fill: 'primary' }));
          const t = B.text(Object.assign({}, base, { id: 'p:' + i, x: box.x + ein, y, w: box.w - ein, text: b.text, size, min: GS.FS.klein, h: i === bl.length - 1 ? rest : undefined }));
          y = t.y + (i === bl.length - 1 ? B.mass(b.text, size, 400, box.w - ein).h : t.h);
        } else {
          const t = B.text(Object.assign({}, base, { id: 'a:' + i, x: box.x, y, w: box.w, text: b.text, size, min: GS.FS.klein, h: i === bl.length - 1 ? rest : undefined }));
          y = t.y + (i === bl.length - 1 ? B.mass(b.text, size, 400, box.w).h : t.h);
        }
        if (i < bl.length - 1) y += b.art === 'punkt' && bl[i + 1].art === 'punkt' ? size * 0.45 : size * 0.8;
      });
      void T;
    }
  });
})();
