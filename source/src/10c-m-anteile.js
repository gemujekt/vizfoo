/* vizfoo · Module: Anteile, Hierarchien, Kreisläufe und agile Steuerung (7)
   Donut, Alluvial, Icicle, Kreispackung, Kreislauf, Burn-down, kumulierter Fluss. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' },
    hebe: { k: 'hebe', typ: 'text', label: 'Hervorheben', std: '' },
    zeit: { k: 'zeiteinheit', typ: 'auswahl', label: 'Zeiteinheit', std: '', hilfe: 'Einheit der Zeitachse für Dauer und Verzug', opt: [['', 'Zeitpunkte'], ['tage', 'Tage'], ['wochen', 'Wochen'], ['monate', 'Monate'], ['quartale', 'Quartale'], ['sprints', 'Sprints']] }
  };
  /* Dauer in der Zeiteinheit der Achse ('{n} Wochen'); n als formatierte Zahl, Einzahl nur bei genau 1 */
  const ZEIT = { '': ['{n} Zeitpunkt', '{n} Zeitpunkte'], tage: ['{n} Tag', '{n} Tage'], wochen: ['{n} Woche', '{n} Wochen'], monate: ['{n} Monat', '{n} Monate'], quartale: ['{n} Quartal', '{n} Quartale'], sprints: ['{n} Sprint', '{n} Sprints'] };
  const dauer = (B, n, dec) => { const z = ZEIT[B.f('zeiteinheit', '')] || ZEIT[''], t = GS.fmt(n, dec || 0); return B.t(t === GS.fmt(1, 0) ? z[0] : z[1], { n: t }); };
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  const pz = (f) => GS.mitEinheit(GS.fmt(f * 100, f * 100 < 10 && f > 0 ? 1 : 0), '%');

  /* ================================================================ 159 Anteile als Ring mit Kennzahl (Donut) */
  GS.modul({
    key: 'donut', gruppe: 'anteile', name: 'Anteile als Ring mit Kennzahl (Donut)', symbol: 'kennzahl',
    kurz: 'Ring mit Anteilen, in der Mitte Summe oder eigene Kennzahl, Beschriftung außen mit Wert und Prozent; wahlweise Halbring. Ein Segment hervorheben, kleine Anteile bündeln.',
    daten: { spalten: [{ k: 'kategorie', label: 'Kategorie', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'mitteText', typ: 'text', label: 'Text in der Mitte (leer = Summe)', std: '' }, { k: 'mitteWert', typ: 'text', label: 'Zahl in der Mitte (leer = Summe)', std: '' }, { k: 'halb', typ: 'bool', label: 'Halbring', std: false }, { k: 'sonstigeAb', typ: 'zahl', label: 'Kleine Anteile bündeln unter %', std: 3 }, F.hebe],
    plaene: [['einzeln', 'Ein Segment je Schritt'], ['std', 'Ring, dann Hervorhebung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Mehr als die Hälfte der Vorfälle beginnt mit Phishing oder gestohlenen Zugangsdaten', untertitel: 'Gemeldete Sicherheitsvorfälle 2026 nach Einstiegsvektor, Anteile in %', quelle: 'Vorfallregister, Beispieldaten',
      felder: { mitteText: 'Vorfälle 2026', hebe: 'Phishing' },
      daten: { spalten: [{ k: 'kategorie', label: 'Einstiegsvektor', typ: 'text' }, { k: 'wert', label: 'Vorfälle', typ: 'zahl' }],
        zeilen: [['Phishing', 148], ['Gestohlene Zugangsdaten', 96], ['Ungepatchte Schwachstelle', 71], ['Fehlkonfiguration Cloud', 54], ['Dienstleister', 38], ['Innentäter', 12], ['Verlorene Geräte', 6]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B); let rows = D.ohneNegative(B, B.zeilen(), 'wert').map((r) => ({ r, k: String(r.kategorie || ''), v: Math.max(0, GS.num(r.wert)) })).filter((x) => x.v > 0); if (!rows.length) return B.warnung('Keine Daten.');
      const tot0 = GS.sum(rows.map((x) => x.v)), ab = B.fn('sonstigeAb', 3) / 100, klein = rows.filter((x) => x.v / tot0 < ab);
      if (klein.length > 1) { rows = rows.filter((x) => x.v / tot0 >= ab); rows.push({ k: B.t('Sonstige ({n})', { n: klein.length }), v: GS.sum(klein.map((x) => x.v)), sonst: klein.map((x) => x.k + ' ' + GS.fmt(x.v)) }); }
      const tot = GS.sum(rows.map((x) => x.v)), dec = D.dec(B, rows.map((x) => x.v)), hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), rows.map((x) => x.k)), halb = B.fb('halb');
      const lab = B.fs('label'), sm = B.fs('klein'), box = B.box, labW = Math.min(box.w * 0.26, GS.max(rows.map((x) => GS.textW(x.k, lab, 700, T))) + 20);
      const R = Math.min(halb ? box.h * 0.9 : box.h / 2 - 8, (box.w - 2 * labW - 60) / 2), ri = R * 0.6, cx = box.x + box.w / 2, cy = halb ? box.y + box.h * 0.86 : box.y + box.h / 2;
      const span = halb ? 180 : 360, a0 = halb ? -90 : 0;
      if (B.plan === 'std') { B.schritt(1, B.t('Anteile')); if (hebe) B.schritt(2, hebe); }
      let a = a0; const L = [], Rr = [];
      rows.forEach((x, i) => {
        const w = x.v / tot * span, a1 = a + w, am = (a + a1) / 2, hl = hebe ? hebe === x.k : true, st = B.plan === 'einzeln' ? i + 1 : (B.plan === 'std' ? 1 : 0); if (B.plan === 'einzeln') B.schritt(i + 1, x.k);
        const col = hl ? B.ser(i) : GS.mix(B.ser(i), T.c.bg, 0.6), base = { st, ord: i, grp: 's' + i, kat: x.k, filt: { feld: 'kategorie', wert: x.k }, tip: GS.tip(x.k, [fz(x.v, dec, ein), pz(x.v / tot)].concat(x.sonst || [])) };
        const off = hebe === x.k ? 10 : 0, rad = (am - 90) * Math.PI / 180, ox = off * Math.cos(rad), oy = off * Math.sin(rad);
        B.path(Object.assign({ id: 'seg:' + x.k, segs: GS.P.sektor(cx + ox, cy + oy, R, ri, a, a1), fill: col, stroke: T.c.bg, sw: 2, ef: 'einblenden', dl: 0.08 * i, bind: x.r ? D.cellBind(x.r, B, 'wert') : undefined }, base));
        if (hebe === x.k && B.plan === 'std') B.hebe(2, ['seg:' + x.k]);
        const px = cx + (R + 14) * Math.cos(rad), py = cy + (R + 14) * Math.sin(rad), rechts = Math.cos(rad) >= 0;
        (rechts ? Rr : L).push({ x, i, py, px, am, col, hl, st, base, y: py, h: lab * 2.4 });
        a = a1;
      });
      [L, Rr].forEach((seite, si) => {
        GS.entzerren(seite, halb ? box.y : cy - R - lab, halb ? cy : cy + R + lab);
        seite.forEach((e) => {
          const rechts = si === 1, tx = rechts ? cx + R + 36 : cx - R - 36;
          B.line(Object.assign({ id: 'lead:' + e.x.k, x1: e.px, y1: e.py, x2: tx - (rechts ? 8 : -8), y2: e.y, stroke: 'line', sw: 1.5, role: 'connector', ef: 'zeichnen', dl: 0.2 }, e.base));
          B.text(Object.assign({ id: 'lab:' + e.x.k, x: tx, y: e.y - lab * 1.2, anchor: rechts ? 'start' : 'end', maxW: labW, text: e.x.k, size: lab, weight: e.hl && hebe ? 700 : 400, color: e.hl ? 'text' : 'muted', maxLines: 1, ef: 'einblenden', dl: 0.25 }, e.base));
          B.text(Object.assign({ id: 'val:' + e.x.k, x: tx, y: e.y + 2, anchor: rechts ? 'start' : 'end', text: pz(e.x.v / tot) + ' · ' + fz(e.x.v, dec, ein), size: sm, color: e.hl ? GS.textFarbe(e.col, T) : 'muted', ef: 'zaehlen', zahl: { wert: e.x.v / tot * 100, dec: e.x.v / tot < 0.1 ? 1 : 0, suffix: GS.einheitSuffix('%') + ' · ' + fz(e.x.v, dec, ein) }, dl: 0.3 }, e.base));
        });
      });
      const mw = leer(B.f('mitteWert', '')) ? fz(tot, dec, ein) : String(B.f('mitteWert')), mt = B.f('mitteText', '') || B.t('Summe'), big = B.fs(Math.min(GS.FS.zahl, ri * 0.55));
      B.text({ id: 'mitte:v', x: cx - ri + 8, y: halb ? cy - big * 1.5 : cy - big * 0.75, w: 2 * ri - 16, text: mw, size: big, weight: 700, color: 'title', align: 'center', st: 0, dim: false, maxLines: 1, ef: 'zaehlen', zahl: leer(B.f('mitteWert', '')) ? D.zahl(tot, dec, ein) : undefined });
      B.text({ id: 'mitte:t', x: cx - ri + 8, y: halb ? cy - big * 0.3 : cy + big * 0.55, w: 2 * ri - 16, text: mt, size: sm, color: 'muted', align: 'center', st: 0, dim: false, maxLines: 2 });
    }
  });

  /* ================================================================ 160 Wanderung zwischen Gruppen (Alluvial) */
  GS.modul({
    key: 'alluvial', gruppe: 'anteile', name: 'Wanderung zwischen Gruppen (Alluvial)', symbol: 'prozess',
    kurz: 'Mehrere Stufen mit gestapelten Gruppen, dazwischen Bänder, die zeigen, wie viel von einer Gruppe in welche nächste wandert; Farbe folgt der Gruppe. Für Status-, Segment- und Klassenwechsel über die Zeit.',
    daten: { spalten: [{ k: 'schritt', label: 'Übergang (1 = erste zur zweiten Stufe)', typ: 'zahl', grenze: [0, 60] }, { k: 'von', label: 'Von Gruppe', typ: 'text' }, { k: 'nach', label: 'Nach Gruppe', typ: 'text' }, { k: 'wert', label: 'Menge', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'stufen', typ: 'strs', label: 'Namen der Stufen (durch ; getrennt)', std: '' }, F.einheit, { k: 'hebe', typ: 'text', label: 'Gruppe hervorheben', std: '' }],
    plaene: [['stufe', 'Übergang für Übergang'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Von 120 kritischen Schwachstellen im Januar sind im Juli nur noch 9 offen, 18 wurden akzeptiert', untertitel: 'Status kritischer Schwachstellen über drei Stichtage 2026, Anzahl je Übergang', quelle: 'Schwachstellenmanagement, Beispieldaten',
      felder: { stufen: 'Januar;April;Juli', hebe: 'offen' },
      daten: { spalten: [{ k: 'schritt', label: 'Übergang', typ: 'zahl' }, { k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Anzahl', typ: 'zahl' }],
        zeilen: [[1, 'offen', 'offen', 48], [1, 'offen', 'in Arbeit', 52], [1, 'offen', 'geschlossen', 20], [1, 'in Arbeit', 'geschlossen', 31], [1, 'in Arbeit', 'in Arbeit', 9], [1, 'in Arbeit', 'akzeptiert', 6],
          [2, 'offen', 'offen', 9], [2, 'offen', 'in Arbeit', 21], [2, 'offen', 'geschlossen', 12], [2, 'offen', 'akzeptiert', 6], [2, 'in Arbeit', 'geschlossen', 49], [2, 'in Arbeit', 'akzeptiert', 6], [2, 'in Arbeit', 'in Arbeit', 6], [2, 'geschlossen', 'geschlossen', 51], [2, 'akzeptiert', 'akzeptiert', 6]] }
    },
    build(g, B) {
      const T = B.T, rows = D.ohneNegative(B, B.zeilen(), 'wert').map((r) => ({ r, s: Math.max(1, Math.round(GS.num(r.schritt) || 1)), von: String(r.von || ''), nach: String(r.nach || ''), v: Math.max(0, GS.num(r.wert)) })).filter((x) => x.v > 0); if (!rows.length) return B.warnung('Keine Daten.');
      const nS = GS.max(rows.map((x) => x.s)) + 1, namen = GS.strs(B.f('stufen', '')), ein = B.f('einheit', ''), hebe = B.f('hebe', ''), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const gruppen = []; rows.forEach((x) => { [x.von, x.nach].forEach((k) => { if (!gruppen.includes(k)) gruppen.push(k); }); });
      const farbe = (k) => B.ser(gruppen.indexOf(k)), sn = (i) => namen[i] || B.t('Stufe {n}', { n: i + 1 });
      /* Knoten je Stufe: Summe der ein- und ausgehenden Mengen */
      const knoten = GS.range(nS).map(() => new Map());
      rows.forEach((x) => { const a = knoten[x.s - 1], b = knoten[x.s]; a.set(x.von, (a.get(x.von) || 0) + (knoten[x.s - 1]._in && knoten[x.s - 1]._in.has(x.von) ? 0 : 0)); });
      GS.range(nS).forEach((si) => { const m = knoten[si]; gruppen.forEach((k) => { const aus = GS.sum(rows.filter((x) => x.s - 1 === si && x.von === k).map((x) => x.v)), ein2 = GS.sum(rows.filter((x) => x.s === si && x.nach === k).map((x) => x.v)); const v = Math.max(aus, ein2); if (v > 0) m.set(k, v); else m.delete(k); }); });
      const totMax = GS.max(knoten.map((m) => GS.sum(Array.from(m.values())))) || 1, kopfH = lab * 1.8, pad = 10;
      const nw = Math.max(26, Math.min(44, box.w / (nS * 8))), x0 = box.x + 10, x1 = box.x + box.w - 10, xs = (si) => (nS === 1 ? x0 : x0 + si * (x1 - x0 - nw) / (nS - 1));
      const hAvail = box.h - kopfH - sm * 1.6, skal = (v) => v / totMax * (hAvail - pad * Math.max(0, GS.max(knoten.map((m) => m.size)) - 1));
      const pos = GS.range(nS).map(() => new Map());
      GS.range(nS).forEach((si) => { let y = box.y + kopfH; const m = knoten[si]; const tot = GS.sum(Array.from(m.values())); const yStart = y + (hAvail - (skal(tot) + pad * (m.size - 1))) / 2; y = yStart;
        gruppen.forEach((k) => { if (!m.has(k)) return; const h = skal(m.get(k)); pos[si].set(k, { y, h, ausY: y, einY: y }); y += h + pad; }); });
      if (B.plan === 'stufe') GS.range(nS - 1).forEach((i) => B.schritt(i + 1, sn(i) + ' → ' + sn(i + 1)));
      /* Bänder */
      rows.sort((a, b) => a.s - b.s || gruppen.indexOf(a.von) - gruppen.indexOf(b.von) || gruppen.indexOf(a.nach) - gruppen.indexOf(b.nach)).forEach((x, i) => {
        const pa = pos[x.s - 1].get(x.von), pb = pos[x.s].get(x.nach); if (!pa || !pb) return;
        const h = skal(x.v), ya = pa.ausY, yb = pb.einY; pa.ausY += h; pb.einY += h;
        const hl = !hebe || x.von === hebe || x.nach === hebe, st = B.plan === 'stufe' ? x.s : 0;
        B.path({ id: 'b:' + x.s + ':' + x.von + ':' + x.nach, segs: GS.P.band(xs(x.s - 1) + nw, ya, ya + h, xs(x.s), yb, yb + h), fill: farbe(x.von), fillOp: hl ? 0.55 : 0.18, st, ord: 10 + i, grp: 'g' + gruppen.indexOf(x.von), kat: x.von + ' → ' + x.nach, ef: 'aufdecken', ori: 'links', dl: 0.05 * i, tip: GS.tip(x.von + ' → ' + x.nach, [fz(x.v, 0, ein), B.t('{a} nach {b}', { a: sn(x.s - 1), b: sn(x.s) })]), bind: D.cellBind(x.r, B, 'wert') });
      });
      /* Knoten und Beschriftung */
      GS.range(nS).forEach((si) => {
        const st = B.plan === 'stufe' ? Math.max(0, si) : 0, x = xs(si);
        B.text({ id: 'kopf:' + si, x: x - 100 + nw / 2, y: box.y, w: 200, text: sn(si), size: lab, weight: 700, color: 'title', align: 'center', st, dim: false, maxLines: 1 });
        pos[si].forEach((p, k) => {
          const hl = !hebe || k === hebe, base = { st, ord: si, grp: 'g' + gruppen.indexOf(k), kat: k, tip: GS.tip(k, [B.t('{v} in {s}', { v: fz(knoten[si].get(k), 0, ein), s: sn(si) })]) };
          B.rect(Object.assign({ id: 'n:' + si + ':' + k, x, y: p.y, w: nw, h: Math.max(2, p.h), fill: hl ? farbe(k) : GS.mix(farbe(k), T.c.bg, 0.5), rx: 2, ef: 'wachsen', ori: 'oben' }, base));
          const links = si === nS - 1, tx = links ? x - 10 : x + nw + 10, gew = hl && hebe ? 700 : 400;
          let txt = k + ' ' + GS.fmt(knoten[si].get(k), 0);
          /* Mittlere Stufen: Reicht der Platz bis zur nächsten Stufe nicht (bei der letzten bis zu deren Beschriftung auf gleicher Höhe),
             steht nur die Zahl; der Name steht ohnehin an der ersten und letzten Stufe */
          if (si > 0 && si < nS - 1) {
            let grenze = xs(si + 1) - 6; const ym = p.y + p.h / 2;
            if (si + 1 === nS - 1) pos[nS - 1].forEach((q, k2) => { if (Math.abs(q.y + q.h / 2 - ym) < sm * 1.3) grenze = Math.min(grenze, xs(nS - 1) - 10 - GS.textW(k2 + ' ' + GS.fmt(knoten[nS - 1].get(k2), 0), sm, gew, T) - 8); });
            if (tx + GS.textW(txt, sm, gew, T) + 4 > grenze) txt = GS.fmt(knoten[si].get(k), 0);
          }
          if (p.h >= sm * 0.8 || si === 0 || si === nS - 1) B.text(Object.assign({ id: 'n:' + si + ':' + k + ':t', x: tx, y: p.y + p.h / 2, anchor: links ? 'end' : 'start', vAnchor: 'middle', text: txt, size: sm, weight: gew, color: hl ? 'text' : 'muted', fill: si > 0 && si < nS - 1 ? T.c.bg : undefined, rx: 2, maxLines: 1, ef: 'einblenden', dl: 0.2 }, base));
        });
      });
    }
  });

  /* ================================================================ 161 Hierarchie als Schichtstreifen (Icicle) */
  const baumAusPfaden = (rows, trenner, direkt) => {
    const root = { name: '', children: [], _map: new Map() };
    rows.forEach((r) => { const teile = String(r.pfad || '').split(trenner).map((s) => s.trim()).filter(Boolean); let n = root; teile.forEach((tn, i) => { let c = n._map.get(tn); if (!c) { c = { name: tn, children: [], _map: new Map(), tiefe: i + 1 }; n._map.set(tn, c); n.children.push(c); } n = c; }); if (teile.length) { n.value = (n.value || 0) + Math.max(0, GS.num(r.wert)); n.row = r; } });
    const putz = (n) => { delete n._map; if (n.children.length) { n.children.forEach(putz); if (n.value) { n.children.push({ name: direkt(n.name), children: [], value: n.value, tiefe: n.tiefe + 1 }); delete n.value; } } else if (!n.value) n.value = 0; };
    putz(root); return root;
  };
  GS.modul({
    key: 'icicle', gruppe: 'anteile', name: 'Hierarchie als Schichtstreifen (Icicle)', symbol: 'schichten',
    kurz: 'Pfade wie „Bereich / Team / System“ mit Wert; jede Ebene eine Zeile, Breite nach Summe, Kinder unter den Eltern. Ebene für Ebene lesbar, auch bei vielen Blättern.',
    daten: { spalten: [{ k: 'pfad', label: 'Pfad (mit / getrennt)', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }] },
    felder: [F.einheit, F.dec, { k: 'wurzel', typ: 'text', label: 'Bezeichnung der Wurzel', std: 'Gesamt' }, { k: 'tiefe', typ: 'zahl', label: 'Ebenen zeigen (leer = alle)', std: '' }],
    plaene: [['ebene', 'Ebene für Ebene'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Fünftel der Betriebskosten entfallen auf die Warenwirtschaft, dort vor allem auf die Auftragsverwaltung', untertitel: 'IT-Betriebskosten 2026 in Mio. Euro nach Bereich, Domäne und Anwendung', quelle: 'IT-Controlling, Beispieldaten',
      felder: { einheit: 'Mio. Euro', wurzel: 'IT-Betrieb' },
      daten: { spalten: [{ k: 'pfad', label: 'Pfad', typ: 'text' }, { k: 'wert', label: 'Kosten', typ: 'zahl' }],
        zeilen: [['Warenwirtschaft / Bestellung / Auftragsverwaltung', 9.8], ['Warenwirtschaft / Bestellung / Lagersystem', 5.1], ['Warenwirtschaft / Zahlungsverkehr / Zahlungssystem', 6.2], ['Warenwirtschaft / Zahlungsverkehr / Abgleich', 2.4], ['Warenwirtschaft / Rechnung / Rechnungssystem', 4.0], ['Vertrieb / Kundenportal', 4.6], ['Vertrieb / CRM', 2.1], ['Vertrieb / Kampagnen', 0.9], ['Zentrale Dienste / Personal', 1.3], ['Zentrale Dienste / Finanzen', 1.7], ['Zentrale Dienste / Arbeitsplatz / E-Mail', 1.4], ['Zentrale Dienste / Arbeitsplatz / Kollaboration', 1.9], ['Daten / Datenplattform', 3.2], ['Daten / Berichtswesen', 1.1]] }
    },
    build(g, B) {
      const T = B.T, alle = B.zeilen(), teile = (r) => String(r.pfad || '').split('/').map((s) => s.trim()).filter(Boolean).join('/'), P = alle.map(teile);
      /* leer darf nur eine Zwischenebene sein: Ihr Wert ergibt sich aus den Zeilen darunter */
      const rows = D.ohneNegative(B, alle.filter((r, i) => !D.fehlt(r.wert) || P.some((p) => p.startsWith(P[i] + '/'))), 'wert'); B.luecke(alle.filter((r, i) => D.fehlt(r.wert) && !P.some((p) => p.startsWith(P[i] + '/'))).length); if (!rows.length) return B.warnung('Keine Daten.');
      if (!window.d3 || !d3.hierarchy) return B.warnung('Hierarchie-Layout nicht verfügbar.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const root = baumAusPfaden(rows, '/', (nm) => B.t('{n} (direkt)', { n: nm })); root.name = B.f('wurzel', B.t('Gesamt'));
      const h = d3.hierarchy(root).sum((d) => d.value || 0).sort((a, b) => b.value - a.value);
      const maxT = leer(B.f('tiefe', '')) ? h.height : GS.clamp(Math.round(B.fn('tiefe', 1)), 1, h.height);
      const dec = D.dec(B, rows.map((r) => GS.num(r.wert))), ebH = box.h / (maxT + 1), gap = 3;
      const tot = h.value || 1;
      const lege = (n, x0, x1) => { n.x0 = x0; n.x1 = x1; let x = x0; (n.children || []).forEach((c) => { const w = (x1 - x0) * (c.value / (n.value || 1)); lege(c, x, x + w); x += w; }); };
      lege(h, box.x, box.x + box.w);
      if (B.plan === 'ebene') GS.range(maxT + 1).forEach((d) => B.schritt(d, d ? B.t('Ebene {n}', { n: d }) : root.name));
      const top1 = (n) => { let c = n; while (c.depth > 1) c = c.parent; return c; };
      h.each((n) => {
        if (n.depth > maxT) return;
        const w = n.x1 - n.x0 - gap, y = box.y + n.depth * ebH, st = B.plan === 'ebene' ? n.depth : 0; if (w <= 0) return;
        const anc = n.depth === 0 ? null : top1(n), idx = anc ? h.children.indexOf(anc) : 0, col = n.depth === 0 ? T.c.primary : GS.mix(B.ser(idx), T.c.bg, Math.min(0.7, (n.depth - 1) * 0.28));
        const name = n.data.name, base = { st, ord: n.depth * 1000 + n.x0 / 10, grp: anc ? 'z' + idx : 'root', kat: anc ? anc.data.name : name, tip: GS.tip(name, [fz(n.value, dec, ein), B.t('{p} von {n}', { p: pz(n.value / tot), n: root.name })].concat(n.parent && n.depth > 1 ? [B.t('{p} von {n}', { p: pz(n.value / (n.parent.value || 1)), n: n.parent.data.name })] : [])), bind: n.data.row ? D.cellBind(n.data.row, B, 'wert') : undefined };
        B.rect(Object.assign({ id: 'n:' + n.depth + ':' + name, x: n.x0, y, w, h: ebH - gap, fill: col, rx: 2, ef: 'wachsen', ori: 'links' }, base));
        const tc = GS.auf(col, T), zeile1 = name, zeile2 = fz(n.value, dec, ein) + (n.depth ? ' · ' + pz(n.value / tot) : '');
        const laengstes = GS.max(String(name).split(/\s+/).map((wd) => GS.textW(wd, n.depth === 0 ? lab : sm, 700, T)));
        if (w >= sm * 2.2 && laengstes <= w - 16) B.text(Object.assign({ id: 'n:' + n.depth + ':' + name + ':t', x: n.x0 + 8, y: y + 6, w: w - 16, h: ebH - gap - 12, text: GS.textW(zeile1, sm, 700, T) <= w - 16 && GS.textW(zeile2, sm, 700, T) <= w - 16 && ebH - gap - 12 >= sm * 2.5 ? zeile1 + '\n' + zeile2 : zeile1, size: n.depth === 0 ? lab : sm, weight: 700, color: tc, va: n.depth === 0 ? 'middle' : 'top', align: n.depth === 0 ? 'center' : 'left', maxLines: ebH > sm * 3.2 ? 3 : 2, ef: 'einblenden', dl: 0.2 }, base));
      });
    }
  });

  /* ================================================================ 162 Gruppen als Kreispackung */
  GS.modul({
    key: 'kreispackung', gruppe: 'anteile', name: 'Gruppen als Kreispackung', symbol: 'gruppe',
    kurz: 'Kreise in Kreisen: Jede Gruppe ein Ring, darin die Einheiten mit Fläche nach Wert. Zeigt Größenverhältnisse innerhalb und zwischen Gruppen ohne Achsen.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'name', label: 'Name', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, F.hebe, { k: 'beschriften', typ: 'bool', label: 'Einheiten beschriften', std: true }],
    plaene: [['gruppe', 'Je Gruppe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Anwendungen halten zusammen fast die Hälfte aller privilegierten Konten', untertitel: 'Privilegierte Konten je Anwendung, gruppiert nach Plattform, Oktober 2026', quelle: 'Berechtigungsmanagement, Beispieldaten',
      felder: { hebe: 'Auftragsverwaltung' },
      daten: { spalten: [{ k: 'gruppe', label: 'Plattform', typ: 'text' }, { k: 'name', label: 'Anwendung', typ: 'text' }, { k: 'wert', label: 'Konten', typ: 'zahl' }],
        zeilen: [['Großrechner', 'Auftragsverwaltung', 310], ['Großrechner', 'Zahlungsverkehr', 190], ['Großrechner', 'Rechnungssystem', 120], ['Cloud', 'Kundenportal', 260], ['Cloud', 'Datenplattform', 140], ['Cloud', 'CRM', 90], ['Cloud', 'Kollaboration', 70], ['Cloud', 'Kampagnen', 20], ['Rechenzentrum', 'Lagersystem', 150], ['Rechenzentrum', 'Personalsystem', 60], ['Rechenzentrum', 'Finanzen', 80], ['Rechenzentrum', 'Archiv', 25], ['Rechenzentrum', 'Intranet', 40]] }
    },
    build(g, B) {
      const T = B.T, rows = D.ohneNegative(B, B.zeilen(), 'wert'); if (!rows.some((r) => GS.num(r.wert) > 0)) return B.warnung('Keine Daten.');
      if (!window.d3 || !d3.pack) return B.warnung('Pack-Layout nicht verfügbar.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), box = B.box, hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), rows.map((r) => String(r.name || '')));
      const grp = []; rows.forEach((r) => { const k = String(r.gruppe || ''); if (!grp.includes(k)) grp.push(k); });
      const data = { name: 'root', children: grp.map((k) => ({ name: k, children: rows.filter((r) => String(r.gruppe || '') === k).map((r) => ({ name: String(r.name || ''), value: Math.max(0, GS.num(r.wert)), row: r })) })) };
      const h = d3.hierarchy(data).sum((d) => d.value || 0).sort((a, b) => b.value - a.value), dec = D.dec(B, rows.map((r) => GS.num(r.wert))), tot = h.value || 1;
      const sz = Math.min(box.w, box.h);
      d3.pack().size([sz, sz]).padding((n) => (n.depth === 0 ? 24 : 8))(h);
      const ox = box.x + (box.w - sz) / 2, oy = box.y + (box.h - sz) / 2;
      grp.forEach((k, i) => { if (B.plan === 'gruppe') B.schritt(i + 1, k); });
      const belegt = [], zuerst = [], aussen = [];
      /* Außenbeschriftungen dürfen keine anderen Einheiten verdecken: Rechteck gegen Kreis prüfen */
      const blaetter = h.descendants().filter((n) => n.depth === 2).map((n) => ({ n, cx: ox + n.x, cy: oy + n.y, r: n.r }));
      const trifft = (q, b) => { const dx = GS.clamp(b.cx, q.x, q.x + q.w) - b.cx, dy = GS.clamp(b.cy, q.y, q.y + q.h) - b.cy; return dx * dx + dy * dy < (b.r - 2) * (b.r - 2); };
      const imBox = (q) => q.x >= box.x && q.y >= box.y && q.x + q.w <= box.x + box.w && q.y + q.h <= box.y + box.h;
      h.descendants().filter((n) => n.depth > 0).forEach((n) => {
        const top = n.depth === 1 ? n : n.parent, gi = grp.indexOf(top.data.name), st = B.plan === 'gruppe' ? gi + 1 : 0, col = B.ser(gi), cx = ox + n.x, cy = oy + n.y;
        if (n.depth === 1) {
          B.circle({ id: 'g:' + n.data.name, cx, cy, r: n.r, fill: GS.mix(col, T.c.bg, 0.88), stroke: col, sw: 2, st, ord: 0, grp: 'g' + gi, kat: n.data.name, ef: 'wachsen', wvon: 0, tip: GS.tip(n.data.name, [fz(n.value, dec, ein), pz(n.value / tot)]) });
          const gt = n.data.name + ' · ' + fz(n.value, dec, ein), gw = GS.textW(gt, sm, 700, T) + 8, gh = sm * 1.3, kand = [{ x: cx - gw / 2, y: cy - n.r - gh - 2, w: gw, h: gh }, { x: cx - gw / 2, y: cy + n.r + 4, w: gw, h: gh }, { x: cx + n.r + 6, y: cy - gh / 2, w: gw, h: gh }, { x: cx - n.r - 6 - gw, y: cy - gh / 2, w: gw, h: gh }], gb = S.platziere(belegt, kand, { x: box.x, y: box.y, w: box.w, h: box.h });
          B.text({ id: 'g:' + n.data.name + ':t', x: gb.x, y: gb.y, w: gw, text: gt, size: sm, weight: 700, color: GS.textFarbe(col, T), fill: T.c.bg, rx: 2, align: 'center', st, ord: 0, grp: 'g' + gi, kat: n.data.name, ef: 'einblenden', dl: 0.1 });
        } else {
          const hl = hebe ? hebe === n.data.name : true, base = { st, ord: 1 + n.r / 1000, grp: 'g' + gi, kat: top.data.name, tip: GS.tip(n.data.name, [top.data.name, fz(n.value, dec, ein), B.t('{p} von allen', { p: pz(n.value / tot) })]), bind: D.cellBind(n.data.row, B, 'wert') };
          B.circle(Object.assign({ id: 'k:' + n.data.name, cx, cy, r: Math.max(2, n.r), fill: hl ? col : GS.mix(col, T.c.bg, 0.55), stroke: hl && hebe ? T.c.text : 'bg', sw: hl && hebe ? 3 : 1.5, ef: 'wachsen', wvon: 0, dl: 0.2 }, base));
          if (B.fb('beschriften', true)) {
            /* innen in einer Zeile oder (mehrere Wörter) umbrochen, sonst außen an einer freien Stelle; innen beschriftete Kreise zuerst belegen */
            const tw = GS.textW(n.data.name, sm, 700, T), wort = GS.max(n.data.name.split(/\s+/).map((w) => GS.textW(w, sm, 700, T))), sehne = 2 * Math.sqrt(Math.max(0, n.r * n.r - sm * sm * 3.6)) - 8;
            const iw = tw <= n.r * 1.8 && n.r >= sm * 1.4 ? 2 * n.r : /\s/.test(n.data.name) && n.r >= sm * 2.2 && wort <= sehne ? sehne : 0;
            if (iw) zuerst.push(() => { belegt.push({ x: cx - n.r, y: cy - n.r, w: 2 * n.r, h: 2 * n.r }); B.text(Object.assign({ id: 'k:' + n.data.name + ':t', x: cx - iw / 2, y: cy - n.r, w: iw, h: 2 * n.r, text: n.data.name + '\n' + fz(n.value, dec, ein), size: sm, weight: 700, color: GS.auf(hl ? col : GS.mix(col, T.c.bg, 0.55), T), align: 'center', va: 'middle', maxLines: 3, ef: 'einblenden', dl: 0.35 }, base)); });
            else if (n.r >= sm * 0.9) { const lw = tw + 8, lh = sm * 1.3, d = n.r * 0.7;
              aussen.push({ n, lw, hl, base, kand: [[cx - lw / 2, cy + n.r + 3], [cx - lw / 2, cy - n.r - lh - 3], [cx + n.r + 4, cy - lh / 2], [cx - n.r - 4 - lw, cy - lh / 2], [cx + d + 2, cy - d - lh], [cx - d - 2 - lw, cy - d - lh], [cx + d + 2, cy + d], [cx - d - 2 - lw, cy + d], [cx - lw / 2, cy - lh / 2]].map((p) => ({ x: p[0], y: p[1], w: lw, h: lh })) }); }
          }
        }
      });
      zuerst.forEach((f) => f());
      /* Außenbeschriftungen der Größe nach; findet eine keinen Platz, weicht eine schon gesetzte auf einen anderen freien Platz aus */
      const passt = (q, a) => imBox(q) && S.frei(belegt, q) && !blaetter.some((m) => m.n !== a.n && trifft(q, m));
      aussen.forEach((a) => {
        a.pos = a.kand.find((q) => passt(q, a));
        for (let j = 0; !a.pos && j < aussen.length; j++) {
          const b = aussen[j]; if (b === a || !b.pos) continue;
          belegt.splice(belegt.indexOf(b.pos), 1);
          for (const q of b.kand) { if (q === b.pos || !passt(q, b)) continue; belegt.push(q); a.pos = a.kand.find((p) => passt(p, a)); if (a.pos) { b.pos = q; break; } belegt.pop(); }
          if (!a.pos) belegt.push(b.pos);
        }
        if (a.pos) belegt.push(a.pos);
      });
      aussen.forEach((a) => { if (a.pos) B.text(Object.assign({ id: 'k:' + a.n.data.name + ':t', x: a.pos.x, y: a.pos.y, w: a.lw, text: a.n.data.name, size: sm, weight: a.hl && hebe ? 700 : 400, color: a.hl ? 'text' : 'muted', fill: T.c.bg, rx: 2, align: 'center', ef: 'einblenden', dl: 0.35 }, a.base)); });
      B.text({ id: 'hinweis', x: box.x, y: box.y + box.h - sm * 1.3, w: box.w, text: B.tn(grp.length, 'Fläche proportional zum Wert; Summe {v} in {n} Gruppe.', 'Fläche proportional zum Wert; Summe {v} in {n} Gruppen.', { v: fz(tot, dec, ein) }), size: sm, color: 'muted', st: 0, dim: false, maxLines: 1 });
    }
  });

  /* ================================================================ 163 Kreislauf in Schritten */
  GS.modul({
    key: 'kreislauf', gruppe: 'ablauf', name: 'Kreislauf in Schritten', symbol: 'rotation',
    kurz: 'Schritte im Kreis mit Pfeilen von einem zum nächsten, Symbol und Kurztext je Schritt, Kern in der Mitte. Für wiederkehrende Abläufe wie Verbessern, Prüfen, Steuern.',
    felder: [{ k: 'mitte', typ: 'text', label: 'Text in der Mitte', std: '' }, { k: 'schritte', typ: 'liste', label: 'Schritte', sub: [{ k: 'titel', typ: 'text', label: 'Titel' }, { k: 'text', typ: 'text', label: 'Kurztext' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }] }, { k: 'richtung', typ: 'auswahl', label: 'Richtung', std: 'uhr', opt: [['uhr', 'Im Uhrzeigersinn'], ['gegen', 'Gegen den Uhrzeigersinn']] }],
    plaene: [['schritt', 'Schritt für Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Verbesserungskreislauf schließt sich alle drei Monate mit dem Lagebericht an den Vorstand', untertitel: 'Steuerungskreislauf der Informationssicherheit', quelle: 'ISMS-Handbuch, Beispielinhalte',
      felder: { mitte: 'Sicherheits-\nlage', schritte: [
        { titel: 'Messen', text: 'Kennzahlen aus SOC, Schwachstellen und Identitäten erheben', symbol: 'kennzahl' },
        { titel: 'Bewerten', text: 'Gegen Risikoappetit und Ziele einordnen', symbol: 'pruefung' },
        { titel: 'Entscheiden', text: 'Maßnahmen priorisieren, Budget freigeben', symbol: 'entscheidung' },
        { titel: 'Umsetzen', text: 'Maßnahmen in Linie und Projekten', symbol: 'werkzeug' },
        { titel: 'Berichten', text: 'Lagebericht an Vorstand und Aufsicht', symbol: 'protokoll' }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('schritte'); if (!L.length) return B.warnung('Keine Schritte.');
      const n = L.length, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), box = B.box, gegen = B.f('richtung', 'uhr') === 'gegen';
      const kw = Math.min(300, box.w / 3.4), kh = Math.min(150, box.h / Math.ceil(n / 2) - 12);
      const Rm = Math.min(box.h / 2 - kh / 2 - 6, (box.w - 2 * kw - 100) / 2), cx = box.x + box.w / 2, cy = box.y + box.h / 2, rK = Rm * 0.46;
      const ang = (i) => (gegen ? -1 : 1) * (i / n) * 2 * Math.PI, pt = (i, r) => [cx + r * Math.sin(ang(i)), cy - r * Math.cos(ang(i))];
      B.circle({ id: 'ring', cx, cy, r: Rm, fill: null, stroke: 'line', sw: 2, st: 0, dim: false, role: 'raster', ef: 'einblenden' });
      B.circle({ id: 'kern', cx, cy, r: rK, fill: 'primary', st: 0, dim: false, ef: 'wachsen', wvon: 0 });
      B.text({ id: 'kern:t', x: cx - rK * 0.8, y: cy - rK * 0.8, w: rK * 1.6, h: rK * 1.6, text: B.f('mitte', ''), size: txt, weight: 700, color: GS.auf(T.c.primary, T), align: 'center', va: 'middle', st: 0, dim: false, maxLines: 3, bind: 'felder.mitte' });
      L.forEach((s, i) => {
        const st = B.plan === 'schritt' ? i + 1 : 0; if (B.plan === 'schritt') B.schritt(i + 1, String(s.titel || B.t('Schritt {n}', { n: i + 1 })));
        const p = pt(i, Rm), base = { st, ord: i, grp: 's' + i, kat: String(s.titel || '') };
        /* Pfeilbogen zum nächsten Schritt */
        const a0 = (ang(i) * 180 / Math.PI) + (gegen ? -1 : 1) * (360 / n) * 0.22, a1 = (ang(i + 1) * 180 / Math.PI) - (gegen ? -1 : 1) * (360 / n) * 0.22;
        const arc = GS.P.arc(cx, cy, Rm, a0, a1), ende = [cx + Rm * Math.sin(a1 * Math.PI / 180), cy - Rm * Math.cos(a1 * Math.PI / 180)], vor = [cx + Rm * Math.sin((a1 - (gegen ? -3 : 3)) * Math.PI / 180), cy - Rm * Math.cos((a1 - (gegen ? -3 : 3)) * Math.PI / 180)];
        B.path(Object.assign({ id: 'pf:' + i, segs: arc, fill: null, stroke: 'primary', sw: 4, ef: 'zeichnen', role: 'connector' }, base, { st: B.plan === 'schritt' ? Math.min(n, i + 1) : 0 }));
        const kopf = GS.pfeil(vor, ende, 4);
        B.poly(Object.assign({ id: 'pf:' + i + ':k', pts: kopf.pts, closed: true, fill: T.c.primary, stroke: null, ef: 'einblenden', dl: 0.5, role: 'connector' }, base, { st: B.plan === 'schritt' ? Math.min(n, i + 1) : 0 }));
        /* Knoten */
        B.circle(Object.assign({ id: 'k:' + i, cx: p[0], cy: p[1], r: 34, fill: 'bg', stroke: 'primary', sw: 3, ef: 'wachsen', wvon: 0 }, base));
        if (!B.icon(Object.assign({ id: 'k:' + i + ':i', x: p[0] - 20, y: p[1] - 20, s: 40, ref: s.symbol || '', color: 'primary', ef: 'einblenden', dl: 0.1 }, base))) B.text(Object.assign({ id: 'k:' + i + ':n', x: p[0] - 30, y: p[1] - 30, w: 60, h: 60, text: String(i + 1), size: lab, weight: 700, color: 'primary', align: 'center', va: 'middle', dl: 0.1 }, base));
        /* Karte außen */
        const sa = Math.sin(ang(i)), rechts = sa > -1e-6, kx = rechts ? p[0] + 46 : p[0] - 46 - kw, ky = p[1] - kh / 2;
        const kxC = GS.clamp(kx, box.x, box.x + box.w - kw), kyC = GS.clamp(ky, box.y, box.y + box.h - kh);
        GS.karte(B, { id: 'c:' + i, x: kxC, y: kyC, w: kw, h: kh, fill: 'panel2', titel: String(s.titel || ''), text: String(s.text || ''), titelSize: lab, textSize: sm, st, ord: i, grp: 's' + i, kat: String(s.titel || ''), bindTitel: 'felder.schritte.' + i + '.titel', bindText: 'felder.schritte.' + i + '.text', pad: 14 });
      });
    }
  });

  /* ================================================================ 164 Burn-down mit Ideallinie und Prognose */
  GS.modul({
    key: 'burndown', gruppe: 'plan', name: 'Burn-down mit Ideallinie und Prognose', symbol: 'roadmap',
    kurz: 'Restaufwand je Zeitpunkt gegen die ideale Linie; aus der bisherigen Steigung wird eine Prognose verlängert und das erwartete Ende markiert. Leere Zukunftswerte sind erlaubt.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }, { k: 'rest', label: 'Restaufwand', typ: 'zahl' }, { k: 'umfang', label: 'Gesamtumfang (optional)', typ: 'zahl' }] },
    felder: [F.einheit, F.dec, { k: 'start', typ: 'zahl', label: 'Startumfang (leer = erster Wert)', std: '' }, { k: 'prognoseAb', typ: 'zahl', label: 'Prognose aus den letzten N Werten', std: 4 }, F.zeit],
    plaene: [['std', 'Ideal, Ist, Prognose'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Im bisherigen Tempo ist die Migration erst fünf Sprints nach dem Zieltermin fertig', untertitel: 'Restaufwand der Migration in Story Points je Sprint, Ziel Sprint 10', quelle: 'Projektsteuerung, Beispieldaten',
      felder: { einheit: 'Punkte', prognoseAb: 4, zeiteinheit: 'sprints' },
      daten: { spalten: [{ k: 'x', label: 'Sprint', typ: 'text' }, { k: 'rest', label: 'Rest', typ: 'zahl' }, { k: 'umfang', label: 'Umfang', typ: 'zahl' }],
        zeilen: [['Start', 400, 400], ['S1', 372, 400], ['S2', 340, 410], ['S3', 318, 410], ['S4', 281, 420], ['S5', 262, 420], ['S6', 231, 430], ['S7', 204, 430], ['S8', '', ''], ['S9', '', ''], ['S10', '', '']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      const xs = rows.map((r) => String(r.x)), n = xs.length, rest = rows.map((r) => GS.zahlLesen(r.rest)), umf = rows.map((r) => GS.zahlLesen(r.umfang)); B.luecke(D.innen(rest)); /* am Ende leer: Zukunft */
      const bekannt = rest.map((v, i) => [v, i]).filter((p) => p[0] != null); if (!bekannt.length) return B.warnung('Keine Restwerte.');
      const start = leer(B.f('start', '')) ? bekannt[0][0] : B.fn('start', 0), dec = D.dec(B, bekannt.map((p) => p[0]));
      const all = bekannt.map((p) => p[0]).concat([start], umf.filter((v) => v != null)), [lo, hi] = GS.nice(0, GS.max(all), 5), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      /* Prognose: lineare Regression über die letzten N bekannten Werte */
      const N = GS.clamp(Math.round(B.fn('prognoseAb', 4)), 2, bekannt.length), letzte = bekannt.slice(-N), mx = GS.sum(letzte.map((p) => p[1])) / N, my = GS.sum(letzte.map((p) => p[0])) / N;
      let sxy = 0, sxx = 0; letzte.forEach((p) => { sxy += (p[1] - mx) * (p[0] - my); sxx += (p[1] - mx) * (p[1] - mx); });
      const b1 = sxx ? sxy / sxx : 0, li = bekannt[bekannt.length - 1], endeI = b1 < 0 ? li[1] + li[0] / -b1 : null;
      const extra = endeI != null && endeI > n - 1 ? Math.ceil(endeI) - (n - 1) : 0, xsAll = xs.concat(GS.range(extra).map((i) => '+' + (i + 1)));
      const ticks = GS.ticks(lo, hi, 5), tickW = GS.max(ticks.map((t) => GS.textW(GS.fmt(t), sm, 400, T))) + 24, endW = Math.min(box.w * 0.24, 300);
      const x0 = box.x + tickW, x1 = box.x + box.w - endW, top = box.y + lab * 1.6, bot = box.y + box.h - lab * 1.9;
      const ys = GS.lin(lo, hi, bot, top), xp = (i) => x0 + i * (x1 - x0) / Math.max(1, xsAll.length - 1);
      GS.wertAchse(B, ys, x0 - 10, ticks, {}); B.line({ id: 'basis', role: 'achse', x1: x0 - 10, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false });
      const every = Math.max(1, Math.ceil(xsAll.length / Math.max(2, Math.floor((x1 - x0) / (GS.max(xsAll.map((x) => GS.textW(x, lab, 400, T))) + 24)))));
      xsAll.forEach((x, i) => { if (i % every === 0 || i === xsAll.length - 1) B.text({ id: 'xl:' + i, role: 'achse', x: xp(i), y: bot + 12, anchor: 'middle', text: x, size: lab, color: i >= n ? 'negText' : 'muted', st: 0, dim: false }); });
      if (extra) B.rect({ id: 'ueber', x: xp(n - 1), y: top, w: xp(xsAll.length - 1) - xp(n - 1), h: bot - top, fill: GS.mix(T.c.neg, T.c.bg, 0.9), st: 0, dim: false, role: 'raster', tip: GS.tip(B.t('Über den Zieltermin hinaus'), []) });
      const plan = B.plan === 'std'; if (plan) { B.schritt(1, B.t('Ideallinie')); B.schritt(2, B.t('Ist')); B.schritt(3, B.t('Prognose')); }
      /* Umfang (Scope) */
      if (umf.some((v) => v != null)) { const pu = umf.map((v, i) => (v == null ? null : [xp(i), ys(v)])).filter(Boolean); if (pu.length > 1) B.poly({ id: 'umfang', pts: pu, stroke: 'muted', sw: 2, dash: 'dot', st: plan ? 2 : 0, grp: 'umfang', ef: 'zeichnen', tip: GS.tip(B.t('Gesamtumfang'), [B.t('Änderungen des Umfangs seit Start: {v}', { v: GS.fmtS(umf.filter((v) => v != null).pop() - umf.find((v) => v != null), dec) })]) }); B.text({ id: 'umfang:t', x: pu[pu.length - 1][0] + 10, y: pu[pu.length - 1][1] - sm * 0.65, text: B.t('Umfang {v}', { v: fz(umf.filter((v) => v != null).pop(), dec, ein) }), size: sm, color: 'muted', st: plan ? 2 : 0, grp: 'umfang' }); }
      /* Ideal */
      B.line({ id: 'ideal', x1: xp(0), y1: ys(start), x2: xp(n - 1), y2: ys(0), stroke: 'lineStrong', sw: 2.5, dash: 'dash', st: plan ? 1 : 0, grp: 'ideal', kat: B.t('Ideal'), ef: 'zeichnen', role: 'referenz', tip: GS.tip(B.t('Ideallinie'), [B.t('Gleichmäßiger Abbau bis {x}', { x: xs[n - 1] })]) });
      B.text({ id: 'ideal:t', x: xp(n - 1) + 10, y: ys(0) - sm * 1.4, text: B.t('Ideal: fertig in {x}', { x: xs[n - 1] }), size: sm, color: 'muted', st: plan ? 1 : 0, grp: 'ideal' });
      /* Ist */
      const pi = bekannt.map((p) => [xp(p[1]), ys(p[0])]);
      D.linienzug(B, { id: 'ist', stroke: 'primary', sw: 5, st: plan ? 2 : 0, grp: 'ist', kat: B.t('Ist'), ef: 'zeichnen', cap: 'round', tip: GS.tip(B.t('Restaufwand'), []) }, rest.map((v, i) => (v == null ? null : [xp(i), ys(v)])));
      bekannt.forEach((p, j) => { const ideal = start * (1 - p[1] / Math.max(1, n - 1)), d = p[0] - ideal;
        B.circle({ id: 'pt:' + p[1], cx: xp(p[1]), cy: ys(p[0]), r: 7, fill: d > 0 ? T.c.bg : T.c.primary, stroke: 'primary', sw: 3, st: plan ? 2 : 0, ord: j, grp: 'ist', kat: d > 0 ? B.t('hinter Plan') : B.t('vor Plan'), ef: 'wachsen', wvon: 0, dl: 0.4 + j * 0.05, tip: GS.tip(xs[p[1]], [B.t('Rest {v}', { v: fz(p[0], dec, ein) }), B.t('Ideal {v}', { v: fz(ideal, dec, ein) }), B.t(d > 0 ? 'Rückstand {v}' : 'Vorsprung {v}', { v: fz(Math.abs(d), dec, ein) })]), bind: D.cellBind(rows[p[1]], B, 'rest') }); });
      const off = D.zahlIn(B, '{v} offen', li[0], dec, ein);
      B.text({ id: 'ist:t', x: pi[pi.length - 1][0] + 12, y: pi[pi.length - 1][1] - lab * 0.65, text: off.text, size: lab, weight: 700, color: 'primary', st: plan ? 2 : 0, grp: 'ist', ef: 'zaehlen', zahl: off.zahl, dl: 0.6 });
      /* Prognose */
      if (b1 < 0 && endeI != null) {
        const xe = xp(Math.min(endeI, xsAll.length - 1)), ye = ys(Math.max(0, li[0] + b1 * (Math.min(endeI, xsAll.length - 1) - li[1])));
        B.line({ id: 'prog', x1: pi[pi.length - 1][0], y1: pi[pi.length - 1][1], x2: xe, y2: ye, stroke: 'accent', sw: 3.5, dash: 'dash', st: plan ? 3 : 0, grp: 'prog', kat: B.t('Prognose'), ef: 'zeichnen', tip: GS.tip(B.t('Prognose'), [B.t('Abbau {v} je Zeitpunkt (letzte {n} Werte)', { v: fz(-b1, dec, ein), n: N }), B.t('Fertig etwa bei {x}', { x: xsAll[Math.min(xsAll.length - 1, Math.round(endeI))] })]) });
        B.poly({ id: 'prog:ende', pts: [[xe, ye - 14], [xe + 12, ye], [xe, ye + 14], [xe - 12, ye]], closed: true, fill: T.c.accent, stroke: null, st: plan ? 3 : 0, grp: 'prog', ef: 'wachsen', wvon: 0, dl: 0.8 });
        const verzug = endeI - (n - 1), xf = xsAll[Math.min(xsAll.length - 1, Math.round(endeI))], vzn = GS.fmt(verzug, verzug % 1 ? 1 : 0);
        B.text({ id: 'prog:t', x: x1 + 16, y: Math.min(bot - lab * 3.2, Math.max(top, ye - lab * 1.2)), w: endW - 20, text: verzug > 0.5 ? B.t('Prognose: fertig bei {x}, {d} nach Ziel', { x: xf, d: dauer(B, verzug, verzug % 1 ? 1 : 0) }) : verzug < -0.5 ? B.t('Prognose: fertig bei {x}, {d} vor Ziel', { x: xf, d: dauer(B, -verzug, 0) }) : B.t('Prognose: fertig bei {x}, im Ziel', { x: xf }), size: sm, weight: 700, color: verzug > 0.5 ? 'negText' : 'posText', st: plan ? 3 : 0, grp: 'prog', maxLines: 4, dl: 0.9 });
      } else B.text({ id: 'prog:t', x: x1 + 16, y: top, w: endW - 20, text: B.t('Keine Prognose: Der Restaufwand sinkt zuletzt nicht.'), size: sm, weight: 700, color: 'negText', st: plan ? 3 : 0, maxLines: 3 });
    }
  });

  /* ================================================================ 165 Kumulierter Fluss der Arbeit (CFD) */
  GS.modul({
    key: 'kumuliert', gruppe: 'plan', name: 'Kumulierter Fluss der Arbeit (CFD)', symbol: 'prozess',
    kurz: 'Gestapelte Flächen der Zustände über die Zeit, unten fertig, oben offen; am Stichtag werden Bestand in Arbeit (senkrecht) und mittlere Durchlaufzeit (waagerecht) abgelesen.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [F.einheit, { k: 'stichtag', typ: 'zahl', label: 'Stichtag (Zeile, leer = letzte)', std: '' }, F.zeit],
    plaene: [['reihe', 'Zustand für Zustand (von fertig nach offen)'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Bestand in Arbeit hat sich seit Woche 6 verdoppelt, die Durchlaufzeit steigt auf vier Wochen', untertitel: 'Kumulierte Anzahl Aufgaben je Zustand, Wochen 1 bis 12', quelle: 'Aufgabenboard, Beispieldaten',
      felder: { zeiteinheit: 'wochen' },
      daten: { spalten: [{ k: 'x', label: 'Woche', typ: 'text' }, { k: 'fertig', label: 'Fertig', typ: 'zahl' }, { k: 'test', label: 'In Prüfung', typ: 'zahl' }, { k: 'arbeit', label: 'In Arbeit', typ: 'zahl' }, { k: 'offen', label: 'Offen', typ: 'zahl' }],
        zeilen: [['W1', 4, 1, 3, 30], ['W2', 9, 1, 3, 29], ['W3', 15, 2, 3, 28], ['W4', 22, 2, 3, 26], ['W5', 28, 2, 4, 25], ['W6', 33, 2, 4, 26], ['W7', 37, 3, 5, 27], ['W8', 40, 3, 6, 28], ['W9', 43, 3, 7, 28], ['W10', 45, 4, 7, 30], ['W11', 47, 4, 8, 31], ['W12', 49, 4, 8, 33]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.alleReihen(B), ein = D.einheit(B); if (!rows.length || R.length < 2) return B.warnung('Mindestens zwei Zustandsspalten nötig.');
      const xs = rows.map((r) => String(r.x)), n = xs.length, V = D.mengen(B, rows, R.map((s) => s.k)), kum = rows.map((_, i) => { let a = 0; return V.some((v) => v[i] == null) ? null : V.map((v) => (a += v[i])); });
      /* fehlt ein Zustand, ist die Summe dort unbekannt: der ganze Stapel ist an diesem Zeitpunkt unterbrochen */
      const teile = D.abschnitte(kum); if (!teile.length) return B.warnung('Mindestens zwei Zustandsspalten nötig.');
      const hi = GS.nice(0, GS.max(kum.filter(Boolean).map((k) => k[k.length - 1])), 5)[1], lab = B.fs('label'), sm = B.fs('klein');
      B.legende(R.map((s, j) => ({ name: s.label, color: GS.mix(T.c.primary, T.c.bg, 0.15 + 0.6 * (j / Math.max(1, R.length - 1))), grp: s.k })).reverse());
      const box = B.box;
      const endW = Math.min(B.box.w * 0.26, 320), ticks = GS.ticks(0, hi, 5), tickW = GS.max(ticks.map((t) => GS.textW(GS.fmt(t), sm, 400, T))) + 24;
      const x0 = box.x + tickW, x1 = box.x + box.w - endW, top = box.y + 10, bot = box.y + box.h - lab * 1.9, ys = GS.lin(0, hi, bot, top), xp = (i) => x0 + i * (x1 - x0) / Math.max(1, n - 1);
      GS.wertAchse(B, ys, x0 - 10, ticks, {}); B.line({ id: 'basis', role: 'achse', x1: x0 - 10, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false });
      const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((x1 - x0) / (GS.max(xs.map((x) => GS.textW(x, lab, 400, T))) + 24)))));
      xs.forEach((x, i) => { if (i % every === 0 || i === n - 1) B.text({ id: 'xl:' + i, role: 'achse', x: xp(i), y: bot + 12, anchor: 'middle', text: x, size: lab, color: 'muted', st: 0, dim: false }); });
      R.forEach((s, j) => {
        const st = B.plan === 'reihe' ? j + 1 : 0; if (B.plan === 'reihe') B.schritt(j + 1, s.label);
        const col = GS.mix(T.c.primary, T.c.bg, 0.15 + 0.6 * (j / Math.max(1, R.length - 1)));
        teile.forEach((t, q) => { const p = D.stuetzen(t, xp, n), oben = p.map(([i, x]) => [x, ys(kum[i][j])]), unten = p.map(([i, x]) => [x, ys(j ? kum[i][j - 1] : 0)]).reverse();
        B.poly({ id: 'fl:' + s.k + (q ? '~' + (q + 1) : ''), pts: oben.concat(unten), closed: true, fill: col, stroke: T.c.bg, sw: 1.5, st, ord: j, grp: s.k, kat: s.label, ef: 'aufdecken', ori: 'links', tip: GS.tip(s.label, [B.t('zuletzt {v}', { v: fz(V[j].filter((v) => v != null).pop(), 0, ein) })]) }); });
        rows.forEach((r, i) => kum[i] && B.circle({ id: 'hit:' + s.k + ':' + i, cx: xp(i), cy: (ys(kum[i][j]) + ys(j ? kum[i][j - 1] : 0)) / 2, r: 14, hit: true, st, grp: s.k, tip: GS.tip(xs[i], R.map((q, jj) => q.label + ': ' + fz(V[jj][i], 0, ein))), bind: D.cellBind(r, B, s.k) }));
      });
      /* Stichtag: Bestand in Arbeit (Zustände zwischen fertig und offen) und Durchlaufzeit */
      const wunsch = leer(B.f('stichtag', '')) ? n - 1 : GS.clamp(Math.round(B.fn('stichtag', n)) - 1, 0, n - 1), vorS = kum.slice(0, wunsch + 1), si = vorS.some(Boolean) ? vorS.length - 1 - vorS.slice().reverse().findIndex(Boolean) : teile[0][0], stF = B.plan === 'reihe' ? R.length : 0;
      const fertig = kum[si][0], inArbeit = kum[si][R.length - 2] - fertig, eingang = kum[si][R.length - 2];
      let dlz = null;
      /* Durchlaufzeit: wie viele Zeitpunkte zurück war der Eingang gleich dem heutigen Fertigbestand? */
      for (let i = si; i >= 0; i--) { if (kum[i] && kum[i][R.length - 2] <= fertig + 1e-9) { dlz = si - i; break; } }
      if (dlz == null) dlz = si;
      const yF = ys(fertig), yE = ys(eingang), xS = xp(si), xD = xp(Math.max(0, si - dlz));
      B.line({ id: 'wip', x1: xS, y1: yF, x2: xS, y2: yE, stroke: 'text', sw: 4, st: stF, dim: false, role: 'referenz', ef: 'zeichnen', tip: GS.tip(B.t('Bestand in Arbeit'), [B.t('{v} am {x}', { v: fz(inArbeit, 0, ein), x: xs[si] })]) });
      B.line({ id: 'dlz', x1: xD, y1: yF, x2: xS, y2: yF, stroke: 'accent', sw: 4, arrow: 'both', st: stF, dim: false, role: 'referenz', ef: 'zeichnen', dl: 0.3, tip: GS.tip(B.t('Mittlere Durchlaufzeit'), [B.t('etwa {d}', { d: dauer(B, dlz) })]) });
      const ix = x1 + 16, iw = endW - 20;
      B.text({ id: 'wip:t', x: ix, y: (yF + yE) / 2 - lab * 1.3, w: iw, text: B.t('Bestand in Arbeit'), size: sm, color: 'muted', st: stF, dim: false });
      const wv = D.zahlIn(B, '{v} am {x}', inArbeit, 0, ein, false, { x: xs[si] });
      B.text({ id: 'wip:v', x: ix, y: (yF + yE) / 2 - lab * 1.3 + sm * 1.3, w: iw, text: wv.text, size: lab, weight: 700, st: stF, dim: false, ef: 'zaehlen', zahl: wv.zahl, maxLines: 2, dl: 0.3 });
      const dt = B.t('Durchlaufzeit etwa {d}', { d: dauer(B, dlz) }), dtw = Math.min(Math.max(80, xS - xD), GS.textW(dt, sm, 700, T) + 16);
      B.text({ id: 'dlz:t', x: (xD + xS) / 2 - dtw / 2, y: yF + 14, w: dtw, text: dt, size: sm, weight: 700, color: 'accentText', fill: T.c.bg, rx: 2, st: stF, dim: false, align: 'center', maxLines: 2, dl: 0.5 });
      B.text({ id: 'fertig:v', x: ix, y: Math.min(bot - lab * 2.8, yF + 10), w: iw, text: B.t('{a} fertig, {b} noch nicht', { a: fz(fertig, 0, ein), b: fz(kum[si][R.length - 1] - fertig, 0, ein) }), size: sm, color: 'muted', st: stF, dim: false, maxLines: 2 });
    }
  });
})();
