/* vizfoo · Module: Diagramme für Zahlen, Vergleiche und Verteilungen (20) */
'use strict';

(() => {
  const D = {};
  /* sichtbare Reihen mit fester Farbe je ursprünglicher Position */
  D.reihen = (B, ausser) => B.reihen(ausser).map((r, i) => ({ k: r.k, label: r.label || r.k, i, color: B.ser(i) })).filter((r) => !(B.ctx.aus && B.ctx.aus[r.k]));
  D.alleReihen = (B, ausser) => B.reihen(ausser).map((r, i) => ({ k: r.k, label: r.label || r.k, i, color: B.ser(i) }));
  D.legendeReihen = (B, R, marker) => { if (R.length > 1 || (B.ctx.aus && Object.keys(B.ctx.aus).length)) B.legende(D.alleReihen(B).filter((r) => R.some((x) => x.k === r.k) || (B.ctx.aus && B.ctx.aus[r.k])).map((r) => ({ name: r.label, color: B.ctx.aus && B.ctx.aus[r.k] ? B.T.c.context : r.color, grp: r.k, marker }))); };
  D.dec = (B, vals) => { const d = B.f('dec'); return d === '' || d == null ? GS.decFor(vals) : GS.num(d); };
  D.einheit = (B) => B.f('einheit', '');
  D.ztext = (v, dec, einheit, vz) => GS.mitEinheit(vz ? GS.fmtS(v, dec) : GS.fmt(v, dec), einheit);
  /* Zählwert mit Vor- und Nachsatz der Einheit (im Englischen Währung vorn: EUR 18.6m), passend zu D.ztext */
  D.zahl = (v, dec, einheit, vz) => { const e = GS.einheitTeile(einheit); return { wert: v, dec, praefix: e.praefix, suffix: e.suffix, vorzeichen: !!vz }; };
  /* Zahl in einer Beschriftung ('Summe {v}', '{v} am {x}'): Text und Zählwert aus derselben übersetzten Vorlage, Präfix und Rest passen zur Sprache;
     werte füllt weitere Platzhalter außer {v} */
  D.zahlIn = (B, vorlage, v, dec, einheit, vz, werte) => { const z = D.zahl(v, dec, einheit, vz), t = B.t(vorlage, werte).split('{v}'); z.praefix = (t[0] || '') + z.praefix; z.suffix += t.slice(1).join('{v}'); return { text: t.join(D.ztext(v, dec, einheit, vz)), zahl: z }; };
  /* Prozentwert mit Zeichen nach Inhaltssprache (12,5 % oder 12.5%) */
  D.pz = (v, dec, vz) => GS.mitEinheit(vz ? GS.fmtS(v, dec) : GS.fmt(v, dec), '%');
  D.cellBind = (row, B, k) => { const sp = B.spalten(); const ci = sp.findIndex((s) => s.k === k); return ci >= 0 && row._i != null ? 'daten.' + row._i + '.' + ci : undefined; };
  D.hell = (B, col, f) => GS.mix(col, B.T.c.bg, f == null ? 0.6 : f);
  D.normCdf = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  /* ---- Lücken: GS.fehlt und B.luecke sagen, was fehlt; hier die Hilfen für Formen mit mehreren Reihen
     D.fehlt(v)              Zelle einer Zahlenspalte ohne lesbare Zahl
     D.zellen(rows, keys)    Zahl der fehlenden Zellen in den genannten Spalten
     D.abschnitte(a)         zusammenhängende Bereiche [von, bis] einer Liste, in der null eine Lücke ist
     D.innen(a)              Lücken zwischen erstem und letztem Wert; davor und danach beginnt die Reihe später oder endet früher
     D.linienzug(B, o, pts)  Linie, die an Lücken (null in pts) unterbrochen ist; ein einzelner Wert zwischen zwei Lücken wird ein Punkt
     D.stuetzen(ab, xp, n)   Stützstellen [Index, x] einer Fläche über einem Abschnitt; ein einzelner Zeitpunkt bekommt eine schmale Breite */
  D.fehlt = (v) => GS.zahlLesen(v) == null;
  D.zellen = (rows, keys) => GS.sum(rows.map((r) => keys.filter((k) => D.fehlt(r[k])).length));
  D.abschnitte = (a) => { const o = []; a.forEach((v, i) => { if (v == null) return; const l = o[o.length - 1]; if (l && l[1] === i - 1) l[1] = i; else o.push([i, i]); }); return o; };
  D.innen = (a) => { const A = D.abschnitte(a); return A.length ? a.slice(A[0][0], A[A.length - 1][1] + 1).filter((v) => v == null).length : 0; };
  D.linienzug = (B, o, pts) => D.abschnitte(pts).forEach(([a, b], k) => {
    const id = o.id + (k ? '~' + (k + 1) : '');
    if (a < b || pts.length === 1) B.poly(Object.assign({}, o, { id, pts: pts.slice(a, b + 1) }));
    else B.circle({ id, cx: pts[a][0], cy: pts[a][1], r: Math.max(5, o.sw || 0), fill: o.stroke, st: o.st, ord: o.ord, dl: o.dl, grp: o.grp, kat: o.kat, dim: o.dim, tip: o.tip, ef: 'einblenden' });
  });
  D.stuetzen = ([a, b], xp, n) => (a === b && n > 1 ? [[a, xp(a) - 5], [a, xp(a) + 5]] : GS.range(b - a + 1).map((i) => [a + i, xp(a + i)]));
  D.median = (a) => { const s = a.slice().sort((p, q) => p - q), n = s.length; return !n ? 0 : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  /* ---- Flächen und Mengen gibt es nur ab null: negative Werte auslassen und einmal je Grafik melden
     D.ohneNegative(B, rows, k)  Zeilen ohne die mit negativem Wert in Spalte k
     D.mengen(B, rows, keys)     Werte je Reihe und Zeile, null bei Lücke oder negativem Wert; meldet beides */
  D.meldeNegative = (B, n) => { const w = B.root._negativ || (B.root._negativ = {}); if (!n || w[B.prefix]) return; w[B.prefix] = n; B.warnung(n === 1 ? 'Ein negativer Wert ist ausgelassen: Diese Form zeigt nur Werte ab null.' : '{n} negative Werte sind ausgelassen: Diese Form zeigt nur Werte ab null.', { n: GS.fmt(n, 0) }); };
  D.ohneNegative = (B, rows, k) => { const gut = rows.filter((r) => !(GS.num(r[k]) < 0)); D.meldeNegative(B, rows.length - gut.length); return gut; };
  D.mengen = (B, rows, keys) => { B.luecke(D.zellen(rows, keys)); D.meldeNegative(B, GS.sum(rows.map((r) => keys.filter((k) => GS.num(r[k]) < 0).length))); return keys.map((k) => rows.map((r) => { const v = GS.zahlLesen(r[k]); return v == null || v < 0 ? null : v; })); };
  /* Hervorhebung nur, wenn die Kategorie in den Daten vorkommt; sonst würde alles abgeblendet */
  D.hebeTreffer = (B, hebe, namen) => { if (!hebe) return ''; if (namen.includes(String(hebe))) return hebe; B.warnung('Hervorhebung „{h}“ kommt in den Daten nicht vor und wird ignoriert: Feld „Kategorie hervorheben“ leeren oder anpassen.', { h: hebe }); return ''; };
  GS.D = D;

  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' },
    hebe: { k: 'hebe', typ: 'text', label: 'Kategorie hervorheben', std: '' }
  };

  /* ================================================================ 1 Säulen */
  GS.modul({
    key: 'saeulen', gruppe: 'zahlen', name: 'Säulen gruppiert und gestapelt', symbol: 'kennzahl',
    kurz: 'Werte über Kategorien vergleichen, mehrere Reihen nebeneinander oder gestapelt.',
    daten: { spalten: [{ k: 'kategorie', label: 'Kategorie', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [{ k: 'stapeln', typ: 'bool', label: 'Gestapelt', std: false }, { k: 'summe', typ: 'bool', label: 'Summen über gestapelten Säulen', std: true }, F.einheit, F.dec, F.hebe],
    plaene: [['reihe', 'Je Reihe ein Schritt'], ['kategorie', 'Je Kategorie ein Schritt'], ['alles', 'Alles auf einmal']],
    perioden: true, filter: 'kategorie',
    beispiel: {
      titel: 'Kritische Schwachstellen werden seit dem zweiten Quartal schneller geschlossen', untertitel: 'Geschlossene Schwachstellen je Quartal nach Schweregrad', quelle: 'Schwachstellenmanagement, Auswertung Beispieldaten',
      felder: { stapeln: false },
      daten: { spalten: [{ k: 'kategorie', label: 'Quartal', typ: 'text' }, { k: 'kritisch', label: 'Kritisch', typ: 'zahl' }, { k: 'hoch', label: 'Hoch', typ: 'zahl' }],
        zeilen: [['Q1 2026', 42, 118], ['Q2 2026', 57, 131], ['Q3 2026', 71, 140], ['Q4 2026', 78, 152]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B), stack = B.fb('stapeln'), ein = D.einheit(B); let hebe = B.f('hebe', '');
      D.legendeReihen(B, R);
      if (!rows.length || !R.length) { B.warnung('Keine Daten.'); return; }
      const kats = rows.map((r) => String(r.kategorie));
      hebe = D.hebeTreffer(B, hebe, kats);
      const vals = rows.map((r) => R.map((s) => GS.zahlLesen(r[s.k]))), da = (v) => v.filter((x) => x != null); B.luecke(D.zellen(rows, R.map((s) => s.k)));
      const dec = D.dec(B, da([].concat(...vals)));
      const box = B.box, lab = B.fs('label');
      const band = GS.band(kats.length, box.x, box.x + box.w, 0.32);
      const katH = GS.katHoehe(B, kats, band.bw + band.step * 0.25, 2);
      let hi = 0, lo = 0;
      vals.map(da).forEach((v) => { if (!v.length) return; if (stack) { hi = Math.max(hi, GS.sum(v.filter((x) => x > 0))); lo = Math.min(lo, GS.sum(v.filter((x) => x < 0))); } else { hi = Math.max(hi, GS.max(v)); lo = Math.min(lo, GS.min(v)); } });
      if (hi === lo) hi = lo + 1;
      const top = box.y + lab * 1.7, bot = box.y + box.h - katH - (lo < 0 ? lab * 1.6 : 0);
      const ys = GS.lin(lo, hi, bot, top), y0 = ys(0);
      B.line({ id: 'basis', role: 'achse', x1: box.x, y1: y0, x2: box.x + box.w, y2: y0, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      GS.katAchse(B, kats, band, box.y + box.h - katH, { hebe, bind: (i) => D.cellBind(rows[i], B, 'kategorie') });
      const plan = B.plan;
      R.forEach((s, j) => { if (plan === 'reihe') B.schritt(j + 1, s.label); });
      kats.forEach((k, i) => { if (plan === 'kategorie') B.schritt(i + 1, k); });
      const sub = stack ? null : GS.band(R.length, 0, band.bw, R.length > 1 ? 0.08 : 0, 0);
      kats.forEach((kat, i) => {
        let pos = 0, neg = 0;
        const dim = hebe && hebe !== kat;
        R.forEach((s, j) => {
          const v = vals[i][j]; if (v == null) return; const st = plan === 'reihe' ? j + 1 : plan === 'kategorie' ? i + 1 : 0;
          let x, w, ya, yb;
          if (stack) { x = band.pos(i); w = band.bw; if (v >= 0) { ya = ys(pos + v); yb = ys(pos); pos += v; } else { ya = ys(neg); yb = ys(neg + v); neg += v; } }
          else { x = band.pos(i) + sub.pos(j); w = sub.bw; ya = ys(Math.max(0, v)); yb = ys(Math.min(0, v)); }
          const col = dim ? D.hell(B, s.color, 0.62) : s.color;
          const base = { st, ord: i, grp: s.k, kat, filt: { feld: 'kategorie', wert: kat }, tip: GS.tip(kat, [s.label + ': ' + D.ztext(v, dec, ein)]) };
          B.rect(Object.assign({ id: 'bar:' + kat + ':' + s.k, x, y: ya, w, h: Math.max(0, yb - ya), fill: col, ef: 'wachsen', ori: v >= 0 ? 'unten' : 'oben', ankerY: y0, bind: D.cellBind(rows[i], B, s.k) }, base));
          const txt = D.ztext(v, dec, ein);
          if (stack) {
            const tw = GS.textW(txt, lab, 400, T);
            if (yb - ya >= lab * 1.25 && tw <= w - 8) B.text(Object.assign({ id: 'val:' + kat + ':' + s.k, x, y: ya, w, h: yb - ya, text: txt, size: lab, color: GS.auf(col, T), align: 'center', va: 'middle', ef: 'zaehlen', zahl: D.zahl(v, dec, ein), dl: 0.35 }, base));
          } else {
            const ty = v >= 0 ? ya - lab * 1.35 : yb + 6;
            B.text(Object.assign({ id: 'val:' + kat + ':' + s.k, x: x - 20, y: ty, w: w + 40, text: txt, size: R.length > 3 ? B.fs('klein') : lab, color: dim ? 'muted' : 'text', weight: hebe === kat ? 700 : 400, align: 'center', ef: 'zaehlen', zahl: D.zahl(v, dec, ein), dl: 0.35 }, base));
          }
        });
        /* mit einer Lücke wäre die Summe zu klein: dann steht keine */
        if (stack && B.fb('summe', true) && R.length > 1 && da(vals[i]).length === R.length) {
          const tot = GS.sum(vals[i]);
          B.text({ id: 'sum:' + kat, x: band.pos(i) - 20, y: ys(Math.max(pos, 0)) - lab * 1.35, w: band.bw + 40, text: D.ztext(tot, dec, ein), size: lab, weight: 700, align: 'center', st: plan === 'reihe' ? R.length : plan === 'kategorie' ? i + 1 : 0, ord: i, ef: 'zaehlen', zahl: D.zahl(tot, dec, ein), dl: 0.5, kat });
        }
      });
    }
  });

  /* ================================================================ 2 Balken als Rangfolge */
  GS.modul({
    key: 'balken', gruppe: 'vergleich', name: 'Balken als Rangfolge', symbol: 'kennzahl',
    kurz: 'Rangfolge waagerecht, sortiert; mit Zeitregler als Rennen über Perioden.',
    daten: { spalten: [{ k: 'kategorie', label: 'Kategorie', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'sortieren', typ: 'bool', label: 'Absteigend sortieren', std: true }, { k: 'topn', typ: 'zahl', label: 'Nur die ersten N', std: '' }, F.einheit, F.dec, F.hebe],
    plaene: [['std', 'Gemeinsamer Aufbau'], ['einzeln', 'Ein Balken je Schritt'], ['alles', 'Alles auf einmal']],
    perioden: true, filter: 'kategorie',
    beispiel: {
      titel: 'Phishing bleibt mit Abstand der häufigste Einstieg in gemeldete Vorfälle', untertitel: 'Gemeldete Sicherheitsvorfälle 2026 nach Einstiegsvektor', quelle: 'Vorfallregister, Beispieldaten',
      daten: { spalten: [{ k: 'kategorie', label: 'Einstiegsvektor', typ: 'text' }, { k: 'wert', label: 'Vorfälle', typ: 'zahl' }],
        zeilen: [['Phishing', 148], ['Gestohlene Zugangsdaten', 96], ['Ungepatchte Schwachstelle', 71], ['Fehlkonfiguration Cloud', 54], ['Dienstleister', 38], ['Innentäter', 12]] },
      felder: { hebe: 'Phishing' }
    },
    build(g, B) {
      const T = B.T; let rows = B.zeilen(); const ein = D.einheit(B); let hebe = B.f('hebe', '');
      if (!rows.length) return B.warnung('Keine Daten.');
      rows = rows.map((r) => ({ r, k: String(r.kategorie), v: GS.num(r.wert) }));
      hebe = D.hebeTreffer(B, hebe, rows.map((x) => x.k));
      if (B.fb('sortieren', true)) rows.sort((a, b) => b.v - a.v);
      const n0 = GS.num(B.f('topn', 0)); if (n0 > 0) rows = rows.slice(0, n0);
      const dec = D.dec(B, rows.map((x) => x.v));
      const box = B.box, lab = B.fs('label'), txt = B.fs('text');
      const n = rows.length, rowH = Math.min(84, box.h / n), barH = Math.max(14, rowH * 0.58);
      const labW = Math.min(box.w * 0.34, GS.max(rows.map((x) => GS.textW(x.k, txt, 400, T))) + 24);
      const valW = GS.max(rows.map((x) => GS.textW(D.ztext(x.v, dec, ein), txt, 700, T))) + 20;
      /* negative Werte: die Null rückt in die Fläche, links von den Balken bleibt Platz für ihre Zahl */
      const lo = Math.min(0, GS.min(rows.map((x) => x.v))), hi = GS.max(rows.map((x) => x.v)), xs = GS.lin(lo, Math.max(hi, lo < 0 ? 0 : 1e-9), box.x + labW + (lo < 0 ? valW : 0), box.x + box.w - (hi > 0 || lo === 0 ? valW : 12)), x0 = xs(0);
      const y0 = box.y + (box.h - n * rowH) / 2;
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: y0 - 6, x2: x0, y2: y0 + n * rowH + 6, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      rows.forEach((x, i) => {
        const cy = y0 + i * rowH + rowH / 2, st = B.plan === 'einzeln' ? i + 1 : 0, hl = hebe ? hebe === x.k : true;
        if (B.plan === 'einzeln') B.schritt(i + 1, x.k);
        const col = hl ? (hebe ? T.c.primary : T.c.primary) : D.hell(B, T.c.primary, 0.62);
        const base = { st, ord: i, kat: x.k, filt: { feld: 'kategorie', wert: x.k }, tip: GS.tip(x.k, [D.ztext(x.v, dec, ein)]) };
        B.text(Object.assign({ id: 'lab:' + x.k, x: box.x, y: cy, vAnchor: 'middle', w: labW - 20, text: x.k, size: txt, weight: hebe === x.k ? 700 : 400, color: hl ? 'text' : 'muted', align: 'right', maxLines: 2, ef: 'einblenden', bind: D.cellBind(x.r, B, 'kategorie') }, base));
        const neg = x.v < 0, bw = Math.abs(xs(x.v) - x0);
        B.rect(Object.assign({ id: 'bar:' + x.k, x: neg ? x0 - bw : x0, y: cy - barH / 2, w: bw, h: barH, fill: col, ef: 'wachsen', ori: neg ? 'rechts' : 'links', bind: D.cellBind(x.r, B, 'wert') }, base));
        B.text(Object.assign({ id: 'val:' + x.k, x: neg ? x0 - bw - 12 : x0 + bw + 12, anchor: neg ? 'end' : undefined, y: cy, vAnchor: 'middle', text: D.ztext(x.v, dec, ein), size: txt, weight: hl && hebe ? 700 : 400, color: hl ? 'text' : 'muted', ef: 'zaehlen', zahl: D.zahl(x.v, dec, ein), dl: 0.3 }, base));
      });
    }
  });

  /* ================================================================ 3 Linie mit Ziel und Schwelle */
  GS.modul({
    key: 'linie', gruppe: 'zahlen', name: 'Linie mit Ziel- und Schwellenwert', symbol: 'kennzahl',
    kurz: 'Verlauf über die Zeit, direkt beschriftet, mit Zielwert und Schwelle.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [{ k: 'ziel', typ: 'zahl', label: 'Zielwert', std: '' }, { k: 'zielText', typ: 'text', label: 'Beschriftung Ziel', std: 'Ziel' },
      { k: 'schwelle', typ: 'zahl', label: 'Schwellenwert', std: '' }, { k: 'schwelleText', typ: 'text', label: 'Beschriftung Schwelle', std: 'Schwelle' },
      { k: 'punkte', typ: 'bool', label: 'Punkte zeigen', std: false }, { k: 'null', typ: 'bool', label: 'Achse bei null beginnen', std: false }, F.einheit, F.dec, { k: 'yTitel', typ: 'text', label: 'Achsentitel', std: '' }],
    plaene: [['reihe', 'Je Reihe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die mittlere Zeit bis zur Eindämmung liegt seit Juli unter dem Zielwert', untertitel: 'Mittlere Zeit bis zur Eindämmung (MTTC) in Stunden, 2026', quelle: 'SOC-Kennzahlen, Beispieldaten',
      felder: { ziel: 8, zielText: 'Ziel 8 Stunden', schwelle: 12, schwelleText: 'Eskalation ab 12 Stunden', einheit: 'h', punkte: true, null: true },
      daten: { spalten: [{ k: 'x', label: 'Monat', typ: 'text' }, { k: 'kritisch', label: 'Kritische Vorfälle', typ: 'zahl' }, { k: 'hoch', label: 'Hohe Vorfälle', typ: 'zahl' }],
        zeilen: [['Jan', 14.2, 9.1], ['Feb', 13.1, 8.7], ['Mär', 12.4, 8.9], ['Apr', 11.0, 8.2], ['Mai', 10.2, 7.6], ['Jun', 9.1, 7.1], ['Jul', 7.8, 6.4], ['Aug', 7.2, 6.0], ['Sep', 6.9, 5.8]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B, ['ziel']), ein = D.einheit(B);
      if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      if (R.length > 1 && B.ctx.aus && Object.keys(B.ctx.aus).length) D.legendeReihen(B, R, 'linie');
      const xs = rows.map((r) => String(r.x));
      const V = R.map((s) => rows.map((r) => GS.zahlLesen(r[s.k])));
      /* davor und danach leer: Die Reihe beginnt später oder endet früher (sichtbar am Ende der Linie); nur Lücken dazwischen werden gemeldet */
      B.luecke(GS.sum(V.map(D.innen)));
      const all = [].concat(...V).filter((v) => v != null);
      const ziel = B.f('ziel', '') === '' ? null : GS.num(B.f('ziel')), schw = B.f('schwelle', '') === '' ? null : GS.num(B.f('schwelle'));
      const ext = all.concat(ziel != null ? [ziel] : [], schw != null ? [schw] : []);
      const dec = D.dec(B, all);
      let lo = GS.min(ext), hi = GS.max(ext); if (B.fb('null')) lo = Math.min(0, lo);
      [lo, hi] = GS.nice(lo, hi, 5);
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const endW = Math.min(box.w * 0.3, GS.max(R.map((s, j) => GS.textW(s.label, lab, 700, T), GS.textW('00.000,0 h', lab, 400, T))) + 40);
      const tickW = GS.max(GS.ticks(lo, hi, 5).map((t) => GS.textW(GS.fmt(t, GS.decFor(GS.ticks(lo, hi, 5))), sm, 400, T))) + 24;
      const x0 = box.x + tickW, x1 = box.x + box.w - endW;
      const yTitel = B.f('yTitel', '');
      const top = box.y + (yTitel ? sm * 1.8 : 8), bot = box.y + box.h - lab * 1.9;
      const ysk = GS.lin(lo, hi, bot, top);
      const xp = (i) => (xs.length === 1 ? (x0 + x1) / 2 : x0 + i * (x1 - x0) / (xs.length - 1));
      if (yTitel) GS.achsTitel(B, yTitel, box.x, box.y);
      GS.wertAchse(B, ysk, x0 - 10, GS.ticks(lo, hi, 5), {});
      B.line({ id: 'basis', role: 'achse', x1: x0 - 10, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      const every = Math.max(1, Math.ceil(xs.length / Math.max(2, Math.floor((x1 - x0) / (GS.max(xs.map((x) => GS.textW(x, lab, 400, T))) + 24)))));
      xs.forEach((x, i) => { if (i % every === 0 || i === xs.length - 1) B.text({ id: 'xl:' + i, role: 'achse', x: xp(i), y: bot + 12, anchor: 'middle', text: x, size: lab, color: 'muted', st: 0, ef: 'einblenden', dim: false, bind: D.cellBind(rows[i], B, 'x') }); });
      const refl = (v, txt, id, col, dash) => {
        if (v == null) return;
        const y = ysk(v);
        B.line({ id, x1: x0, y1: y, x2: x1, y2: y, stroke: col, sw: 2, dash, st: 0, dim: false, ef: 'aufdecken', role: 'referenz' });
        B.text({ id: id + ':t', x: x0 + 8, y: y - sm * 1.35, text: txt, size: sm, color: GS.textFarbe(GS.farbe(T, col), T), st: 0, ef: 'einblenden', dim: false, role: 'referenz' });
      };
      refl(ziel, B.f('zielText', B.t('Ziel')), 'ziel', 'text', 'dash');
      refl(schw, B.f('schwelleText', B.t('Schwelle')), 'schwelle', 'grenze', 'fein');
      const ends = [];
      R.forEach((s, j) => {
        const st = B.plan === 'reihe' ? j + 1 : 0; if (B.plan === 'reihe') B.schritt(j + 1, s.label);
        const pts = V[j].map((v, i) => (v == null ? null : [xp(i), ysk(v)]));
        if (pts.length > 1) D.linienzug(B, { id: 'linie:' + s.k, stroke: s.color, sw: j === 0 ? 5 : 4, st, ord: 0, grp: s.k, ef: 'zeichnen', cap: 'round', tip: GS.tip(s.label, []) }, pts);
        V[j].forEach((v, i) => {
          if (v == null) return;
          const tip = GS.tip(xs[i], [s.label + ': ' + D.ztext(v, dec, ein)]);
          if (B.fb('punkte')) B.circle({ id: 'pt:' + s.k + ':' + i, cx: xp(i), cy: ysk(v), r: 7, fill: 'bg', stroke: s.color, sw: 3, st, ord: 1 + i * 0.01, dl: 0.6 + i * 0.05, grp: s.k, ef: 'wachsen', wvon: 0, tip });
          B.circle({ id: 'hit:' + s.k + ':' + i, cx: xp(i), cy: ysk(v), r: 18, hit: true, st, grp: s.k, tip, bind: D.cellBind(rows[i], B, s.k) });
        });
        const li = V[j].map((v, i) => [v, i]).filter((p) => p[0] != null).pop();
        if (li) ends.push({ s, j, v: li[0], i: li[1], y: ysk(li[0]), h: lab * 2.5, st });
      });
      GS.entzerren(ends, top, bot);
      ends.forEach((e) => {
        const c = GS.textFarbe(e.s.color, T), xl = xp(e.i) + 16;
        B.circle({ id: 'end:' + e.s.k, cx: xp(e.i), cy: ysk(e.v), r: 8, fill: e.s.color, st: e.st, ord: 2, dl: 0.8, grp: e.s.k, ef: 'wachsen', wvon: 0 });
        B.text({ id: 'endv:' + e.s.k, x: xl, y: e.y - lab * 1.2, text: D.ztext(e.v, dec, ein), size: lab, weight: 700, color: c, st: e.st, ord: 2, dl: 0.85, grp: e.s.k, ef: 'zaehlen', zahl: D.zahl(e.v, dec, ein) });
        B.text({ id: 'endn:' + e.s.k, x: xl, y: e.y + 2, w: endW - 20, text: e.s.label, size: B.fs('klein'), color: c, st: e.st, ord: 2, dl: 0.9, grp: e.s.k, ef: 'einblenden', maxLines: 2 });
      });
    }
  });

  /* ================================================================ 4 Fläche gestapelt */
  GS.modul({
    key: 'flaeche', gruppe: 'zahlen', name: 'Gestapelte Flächen über die Zeit', symbol: 'kennzahl',
    kurz: 'Zusammensetzung einer Summe über die Zeit.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [F.einheit, F.dec, { k: 'summe', typ: 'bool', label: 'Summe am Ende zeigen', std: true }],
    plaene: [['reihe', 'Je Reihe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Anteil nicht-menschlicher Identitäten wächst schneller als die Belegschaft', untertitel: 'Identitäten im Verzeichnis nach Art, in Tausend', quelle: 'Identitätsverzeichnis, Beispieldaten',
      felder: { einheit: 'Tsd.' },
      daten: { spalten: [{ k: 'x', label: 'Jahr', typ: 'text' }, { k: 'mensch', label: 'Mitarbeitende', typ: 'zahl' }, { k: 'dienst', label: 'Dienstkonten', typ: 'zahl' }, { k: 'agenten', label: 'KI-Agenten', typ: 'zahl' }],
        zeilen: [['2022', 4.1, 6.3, 0], ['2023', 4.2, 8.9, 0.2], ['2024', 4.3, 12.4, 1.1], ['2025', 4.3, 16.2, 3.8], ['2026', 4.4, 19.8, 8.6]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B), ein = D.einheit(B);
      if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const xs = rows.map((r) => String(r.x)), n = xs.length;
      const V = D.mengen(B, rows, R.map((s) => s.k));
      /* fehlt an einem Zeitpunkt eine Reihe, ist die Summe dort unbekannt: der ganze Stapel ist unterbrochen */
      const tot = rows.map((_, i) => (V.some((v) => v[i] == null) ? null : GS.sum(V.map((v) => v[i])))), teile = D.abschnitte(tot);
      if (!teile.length) return B.warnung('Keine Daten.');
      const li = teile[teile.length - 1][1];
      const dec = D.dec(B, [].concat(...V).filter((v) => v != null));
      const [lo, hi] = GS.nice(0, GS.max(tot.filter((v) => v != null)), 5);
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const endW = Math.min(box.w * 0.3, GS.max(R.map((s) => GS.textW(s.label, lab, 400, T))) + 120);
      const tickW = GS.max(GS.ticks(lo, hi, 5).map((t) => GS.textW(GS.fmt(t, GS.decFor(GS.ticks(lo, hi, 5))), sm, 400, T))) + 24;
      const x0 = box.x + tickW, x1 = box.x + box.w - endW, top = box.y + lab * 1.8, bot = box.y + box.h - lab * 1.9;
      const ysk = GS.lin(lo, hi, bot, top), xp = (i) => (n === 1 ? (x0 + x1) / 2 : x0 + i * (x1 - x0) / (n - 1));
      GS.wertAchse(B, ysk, x0 - 10, GS.ticks(lo, hi, 5), {});
      xs.forEach((x, i) => B.text({ id: 'xl:' + i, role: 'achse', x: xp(i), y: bot + 12, anchor: 'middle', text: x, size: lab, color: 'muted', st: 0, ef: 'einblenden', dim: false, bind: D.cellBind(rows[i], B, 'x') }));
      const cum = rows.map(() => 0); const labels = [];
      R.forEach((s, j) => {
        const st = B.plan === 'reihe' ? j + 1 : 0; if (B.plan === 'reihe') B.schritt(j + 1, s.label);
        const low = cum.slice(); V[j].forEach((v, i) => { cum[i] += v; });
        teile.forEach((t, k) => { const p = D.stuetzen(t, xp, n), pts = p.map(([i, x]) => [x, ysk(cum[i])]).concat(p.map(([i, x]) => [x, ysk(low[i])]).reverse());
        B.poly({ id: 'fl:' + s.k + (k ? '~' + (k + 1) : ''), pts, fill: s.color, stroke: 'bg', sw: 2, st, grp: s.k, ef: 'aufdecken', ori: 'links', tip: GS.tip(s.label, rows.map((r, i) => (V[j][i] == null ? null : xs[i] + ': ' + D.ztext(V[j][i], dec, ein)))) }); });
        const yl = (ysk(cum[li]) + ysk(low[li])) / 2;
        labels.push({ s, st, y: yl, h: lab * 1.3, v: V[j][li] });
      });
      GS.entzerren(labels, top, bot); const xE = li === n - 1 ? x1 : xp(li);
      labels.forEach((l) => B.text({ id: 'endl:' + l.s.k, x: xE + 16, y: l.y, vAnchor: 'middle', w: endW - 16, text: l.s.label + '  ' + D.ztext(l.v, dec, ein), size: lab, color: GS.textFarbe(l.s.color, T), st: l.st, dl: 1.0, grp: l.s.k, ef: 'einblenden', maxLines: 1 }));
      B.line({ id: 'basis', role: 'achse', x1: x0 - 10, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      if (B.fb('summe', true)) { const su = D.zahlIn(B, 'Summe {v}', tot[li], dec, ein); B.text({ id: 'summe', x: xE - 6, y: ysk(tot[li]) - lab * 1.5, anchor: 'end', text: su.text, size: lab, weight: 700, st: B.plan === 'reihe' ? R.length : 0, dl: 1.1, ef: 'zaehlen', zahl: su.zahl }); }
    }
  });

  /* ================================================================ 5 Wasserfall */
  GS.modul({
    key: 'wasserfall', gruppe: 'anteile', name: 'Überleitung vom Start- zum Endwert (Wasserfall)', symbol: 'kennzahl',
    kurz: 'Von einem Ausgangswert über Zu- und Abgänge zum Ergebnis.',
    daten: { spalten: [{ k: 'position', label: 'Position', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }, { k: 'art', label: 'Art', typ: 'auswahl', opt: [['delta', 'Veränderung'], ['start', 'Ausgangswert', 'Anfang|Anfangswert|Startwert'], ['zwischen', 'Zwischensumme', 'Zwischenstand|Subtotal'], ['ende', 'Ergebnis', 'Summe|Endsumme|Endwert|Gesamt|Sum|Total|End']] }] },
    felder: [F.einheit, F.dec, { k: 'mehrIstGut', typ: 'bool', label: 'Mehr ist besser', std: false, hilfe: 'färbt Zuwachs als gut, sonst als schlecht' }],
    plaene: [['einzeln', 'Je Position ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Maßnahmen senken das Restrisiko um 9,4 Mio. Euro unter den Risikoappetit', untertitel: 'Erwarteter Jahresverlust aus Cyberrisiken in Mio. Euro', quelle: 'Risikoanalyse nach FAIR, Beispieldaten', felder: { einheit: 'Mio. Euro', dec: 1 },
      daten: { spalten: [{ k: 'position', label: 'Position', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }, { k: 'art', label: 'Art', typ: 'auswahl' }],
        zeilen: [['Ausgangsrisiko', 18.6, 'start'], ['Phishing-resistente Anmeldung', -4.2, 'delta'], ['Segmentierung', -3.1, 'delta'], ['Neue Lieferkettenrisiken', 1.3, 'delta'], ['Wiederanlauf erprobt', -3.4, 'delta'], ['Restrisiko', 0, 'ende']] }
    },
    build(g, B) {
      const T = B.T, alle = B.zeilen(), ein = D.einheit(B), gut = B.fb('mehrIstGut'); if (!alle.length) return B.warnung('Keine Daten.');
      /* Zwischensumme und Ergebnis werden gerechnet: Dort darf der Wert leer (oder 0) bleiben, bei Ausgangswert und Veränderung nicht */
      const summe = (r) => r.art === 'zwischen' || r.art === 'ende', rows = alle.filter((r) => summe(r) || !D.fehlt(r.wert)); B.luecke(alle.length - rows.length);
      if (!rows.length) return;
      let run = 0; const it = rows.map((r) => {
        const art = String(r.art || 'delta'), v = GS.num(r.wert); let a, b, shown;
        if (art === 'start') { run = v; a = 0; b = v; shown = v; }
        else if (art === 'zwischen' || art === 'ende') { a = 0; b = run; shown = run; }
        else { a = run; b = run + v; run = b; shown = v; }
        return { r, art, v, a, b, shown, k: String(r.position) };
      });
      const dec = D.dec(B, it.map((x) => x.shown));
      it.forEach((x) => { if (summe(x.r) && x.v && Math.abs(x.v - x.shown) > 0.5 * Math.pow(10, -dec) + 1e-9) B.warnung('„{p}“: Eingetragen ist {a}, die Positionen ergeben {b}. Gezeigt wird die Summe der Positionen.', { p: x.k, a: D.ztext(x.v, dec, ein), b: D.ztext(x.shown, dec, ein) }); });
      B.legende([{ name: B.t('Erhöhung'), color: gut ? T.c.pos : T.c.neg }, { name: B.t('Senkung'), color: gut ? T.c.neg : T.c.pos }, { name: B.t('Summe'), color: T.c.primary }], { rechts: true });
      const lo = Math.min(0, GS.min(it.map((x) => Math.min(x.a, x.b)))), hi = Math.max(GS.max(it.map((x) => Math.max(x.a, x.b))), 1e-9);
      const box = B.box, lab = B.fs('label');
      const band = GS.band(it.length, box.x, box.x + box.w, 0.3);
      const katH = GS.katHoehe(B, it.map((x) => x.k), band.bw + band.step * 0.25, 3);
      const ys = GS.lin(lo, hi, box.y + box.h - katH, box.y + lab * 1.8);
      GS.katAchse(B, it.map((x) => x.k), band, box.y + box.h - katH, { maxLines: 3, st: 0, bind: (i) => D.cellBind(it[i].r, B, 'position') });
      B.line({ id: 'basis', role: 'achse', x1: box.x, y1: ys(0), x2: box.x + box.w, y2: ys(0), stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      it.forEach((x, i) => {
        const st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, x.k);
        const delta = x.art === 'delta';
        const col = delta ? ((x.v >= 0) === gut ? T.c.pos : T.c.neg) : T.c.primary;
        const y1 = ys(Math.max(x.a, x.b)), y2 = ys(Math.min(x.a, x.b));
        const base = { st, ord: 0, kat: x.k, tip: GS.tip(x.k, [D.ztext(x.shown, dec, ein, delta)]) };
        B.rect(Object.assign({ id: 'bar:' + i, x: band.pos(i), y: y1, w: band.bw, h: Math.max(2, y2 - y1), fill: col, ef: 'wachsen', ori: delta ? (x.v >= 0 ? 'unten' : 'oben') : 'unten', bind: D.cellBind(x.r, B, 'wert') }, base));
        B.text(Object.assign({ id: 'val:' + i, x: band.pos(i) - 30, y: y1 - lab * 1.35, w: band.bw + 60, text: D.ztext(x.shown, dec, ein, delta), size: lab, weight: delta ? 400 : 700, align: 'center', ef: 'zaehlen', zahl: D.zahl(x.shown, dec, ein, delta), dl: 0.35 }, base));
        if (i < it.length - 1) { const yy = ys(x.b); B.line(Object.assign({ id: 'ver:' + i, x1: band.pos(i) + band.bw, y1: yy, x2: band.pos(i + 1), y2: yy, stroke: 'lineStrong', sw: 2, dash: 'fein', ef: 'einblenden', dl: 0.5, role: 'connector' }, base, { tip: undefined })); }
      });
    }
  });

  /* ================================================================ 6 Plan-Ist (IBCS) */
  GS.modul({
    key: 'planist', gruppe: 'vergleich', name: 'Plan-Ist mit Abweichung (IBCS)', symbol: 'kennzahl',
    kurz: 'Ist gegen Plan je Position mit absoluter und relativer Abweichung in IBCS-Notation.',
    daten: { spalten: [{ k: 'kategorie', label: 'Position', typ: 'text' }, { k: 'plan', label: 'Plan', typ: 'zahl' }, { k: 'ist', label: 'Ist', typ: 'zahl' }], pflicht: ['plan', 'ist'] },
    felder: [F.einheit, F.dec, { k: 'mehrIstGut', typ: 'bool', label: 'Mehr ist besser', std: false, hilfe: 'bestimmt die Farbe der Abweichung' }, { k: 'summe', typ: 'bool', label: 'Summenzeile', std: true }],
    plaene: [['std', 'Ist und Plan, dann Abweichungen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Sicherheitsbudget bleibt insgesamt 4 % unter Plan, die Cloud-Sicherheit liegt darüber', untertitel: 'Ausgaben Informationssicherheit 2026 in Tsd. Euro, Ist (IST) gegen Plan (PL)', quelle: 'Controlling, Beispieldaten', felder: { einheit: '', dec: 0 },
      daten: { spalten: [{ k: 'kategorie', label: 'Bereich', typ: 'text' }, { k: 'plan', label: 'Plan', typ: 'zahl' }, { k: 'ist', label: 'Ist', typ: 'zahl' }],
        zeilen: [['Identität und Zugriff', 1840, 1712], ['Cloud-Sicherheit', 1260, 1395], ['SOC und Erkennung', 2210, 2104], ['Awareness', 420, 371], ['Prüfung und Beratung', 690, 602]] }
    },
    build(g, B) {
      const T = B.T; const rows0 = B.zeilen(); const ein = D.einheit(B), gut = B.fb('mehrIstGut');
      if (!rows0.length) return B.warnung('Keine Daten.');
      const rows = rows0.map((r) => ({ r, k: String(r.kategorie), p: GS.num(r.plan), i: GS.num(r.ist) }));
      if (B.fb('summe', true) && rows.length > 1) rows.push({ k: B.t('Summe'), p: GS.sum(rows.map((x) => x.p)), i: GS.sum(rows.map((x) => x.i)), sum: true });
      const dec = D.dec(B, rows.map((x) => x.i));
      const box = B.box, txt = B.fs('text'), lab = B.fs('label');
      const labW = Math.min(box.w * 0.24, GS.max(rows.map((x) => GS.textW(x.k, txt, 700, T))) + 24);
      const headH = lab * 1.6, n = rows.length, rowH = Math.min(86, (box.h - headH) / n), bh = rowH * 0.5;
      /* schmale Fläche: Zahlen ohne Einheit, die Einheit steht im Spaltenkopf */
      const eng = box.w < 900, einL = eng ? '' : ein, pW = (box.w - labW) * (eng ? 0.4 : 0.46), aW = (box.w - labW) * 0.3, rW = (box.w - labW) * (eng ? 0.3 : 0.24);
      const xP = box.x + labW, xA = xP + pW, xR = xA + aW, y0 = box.y + headH;
      const st1 = B.plan === 'alles' ? 0 : 0, st2 = B.plan === 'alles' ? 0 : 1, st3 = B.plan === 'alles' ? 0 : 2;
      B.schritt(0, B.t('Ist und Plan')); B.schritt(1, B.t('Absolute Abweichung')); B.schritt(2, B.t('Relative Abweichung'));
      /* schmale Fläche (etwa als Teil einer Folie): Spaltenköpfe bleiben einzeilig, notfalls in kurzer Fassung */
      const head = (id, x, w, t, st, kurz) => B.text({ id, x, y: box.y, w, text: kurz && GS.textW(t, lab, 700, T) > w - 8 ? kurz : t, size: lab, weight: 700, color: 'muted', st, ef: 'einblenden', align: 'center', maxLines: 1 });
      head('h1', xP, pW, B.t('Ist und Plan') + (eng && ein ? ' (' + String(ein).trim() + ')' : ''), st1, B.t('Ist und Plan')); head('h2', xA, aW, B.t('Abweichung zum Plan'), st2, B.t('Abweichung')); head('h3', xR, rW, B.t('in %'), st3);
      const nonSum = rows.filter((x) => !x.sum);
      const mn = Math.min(0, GS.min(nonSum.map((x) => Math.min(x.p, x.i)))), mx = Math.max(0, GS.max(nonSum.map((x) => Math.max(x.p, x.i)))) || (mn < 0 ? 0 : 1), xsP = GS.lin(mn, mx, xP + 10, xP + pW - GS.textW('0.000.000', lab, 400, T) - 16);
      const dmax = GS.max(nonSum.map((x) => Math.abs(x.i - x.p))) || 1, aMid = xA + aW / 2, xsA = GS.lin(-dmax, dmax, xA + Math.min(70, aW * 0.32), xA + aW - Math.min(70, aW * 0.32));
      /* Abweichung in Prozent vom Betrag des Plans, damit die Richtung auch bei negativem Plan stimmt; bei Plan 0 gibt es keine */
      const proz = (x) => (x.p ? (x.i - x.p) / Math.abs(x.p) * 100 : null);
      const rmax = GS.max(nonSum.map((x) => Math.abs(proz(x) || 0))) || 1, rMid = xR + rW / 2, xN = xsP(0), mR = Math.min(rW * 0.44, Math.max(50, GS.textW('+00,0 %', lab, 400, T) + 14)), xsR = GS.lin(-rmax, rmax, xR + mR, xR + rW - mR);
      B.line({ id: 'achseP', role: 'achse', x1: xN, y1: y0, x2: xN, y2: y0 + (mn < 0 ? nonSum.length : n) * rowH, stroke: 'achse', sw: 2, st: st1, dim: false });
      B.line({ id: 'achseA', role: 'achse', x1: aMid, y1: y0, x2: aMid, y2: y0 + n * rowH, stroke: 'achse', sw: 2, st: st2, dim: false });
      B.line({ id: 'achseR', role: 'achse', x1: rMid, y1: y0, x2: rMid, y2: y0 + n * rowH, stroke: 'achse', sw: 2, st: st3, dim: false });
      rows.forEach((x, i) => {
        const cy = y0 + i * rowH + rowH / 2, d = x.i - x.p, dp = proz(x);
        const good = gut ? d >= 0 : d <= 0, col = good ? T.c.pos : T.c.neg;
        const tip = GS.tip(x.k, [B.t('Ist: {v}', { v: D.ztext(x.i, dec, ein) }), B.t('Plan: {v}', { v: D.ztext(x.p, dec, ein) }), dp == null ? B.t('Abweichung: {v}', { v: D.ztext(d, dec, ein, true) }) : B.t('Abweichung: {v} ({p})', { v: D.ztext(d, dec, ein, true), p: D.pz(dp, 1, true) })]);
        if (x.sum) B.line({ id: 'sumlinie', x1: box.x, y1: cy - rowH / 2, x2: box.x + box.w, y2: cy - rowH / 2, stroke: 'achse', sw: 2, st: st1, dim: false });
        B.text({ id: 'lab:' + i, x: box.x, y: cy, vAnchor: 'middle', w: labW - 16, text: x.k, size: txt, weight: x.sum ? 700 : 400, maxLines: 2, st: st1, ord: i, tip, bind: x.r ? D.cellBind(x.r, B, 'kategorie') : undefined });
        const sumT = B.t('Ist {i}  ·  Plan {p}', { i: D.ztext(x.i, dec, einL), p: D.ztext(x.p, dec, einL) }), sumS = GS.textW(sumT, txt, 700, T) > pW - 30 ? lab : txt;
        if (x.sum) return B.text({ id: 'sumv', x: xP + 22, y: cy, vAnchor: 'middle', w: pW - 26, maxLines: 1, text: sumT, size: sumS, weight: 700, st: st1, ord: i }),
          B.text({ id: 'suma', x: aMid + (d >= 0 ? 8 : -8), y: cy, vAnchor: 'middle', anchor: d >= 0 ? 'start' : 'end', text: D.ztext(d, dec, einL, true), size: txt, weight: 700, color: good ? 'posText' : 'negText', st: st2, ord: i, ef: 'zaehlen', zahl: D.zahl(d, dec, einL, true) }),
          dp != null && B.text({ id: 'sumr', x: rMid + (dp >= 0 ? 8 : -8), y: cy, vAnchor: 'middle', anchor: dp >= 0 ? 'start' : 'end', text: D.pz(dp, 1, true), size: txt, weight: 700, color: good ? 'posText' : 'negText', st: st3, ord: i, ef: 'zaehlen', zahl: { wert: dp, dec: 1, suffix: GS.einheitSuffix('%'), vorzeichen: true } });
        B.rect({ id: 'plan:' + i, x: x.p < 0 ? xsP(x.p) - 8 : xN + 8, y: cy - bh / 2 - 6, w: Math.abs(xsP(x.p) - xN), h: bh, fill: 'bg', stroke: T.dark ? 'text' : 'primaryDark', sw: 2, st: st1, ord: i, ef: 'wachsen', ori: x.p < 0 ? 'rechts' : 'links', tip, bind: D.cellBind(x.r, B, 'plan') });
        B.rect({ id: 'ist:' + i, x: Math.min(xN, xsP(x.i)), y: cy - bh / 2, w: Math.abs(xsP(x.i) - xN), h: bh, fill: T.dark ? 'text' : 'primaryDark', st: st1, ord: i, ef: 'wachsen', ori: x.i < 0 ? 'rechts' : 'links', dl: 0.15, tip, bind: D.cellBind(x.r, B, 'ist') });
        B.text({ id: 'istv:' + i, x: Math.max(xN, xsP(x.i), xsP(x.p) + 8) + 10, y: cy, vAnchor: 'middle', text: D.ztext(x.i, dec, einL), size: lab, st: st1, ord: i, dl: 0.4, ef: 'zaehlen', zahl: D.zahl(x.i, dec, einL) });
        const xa = xsA(d);
        B.rect({ id: 'abw:' + i, x: Math.min(aMid, xa), y: cy - bh / 2, w: Math.abs(xa - aMid), h: bh, fill: col, st: st2, ord: i, ef: 'wachsen', ori: d >= 0 ? 'links' : 'rechts', tip });
        B.text({ id: 'abwv:' + i, x: d >= 0 ? xa + 8 : xa - 8, y: cy, vAnchor: 'middle', anchor: d >= 0 ? 'start' : 'end', text: D.ztext(d, dec, einL, true), size: lab, color: good ? 'posText' : 'negText', st: st2, ord: i, dl: 0.3, ef: 'zaehlen', zahl: D.zahl(d, dec, einL, true) });
        if (dp == null) return; const xr = xsR(dp);
        B.line({ id: 'pin:' + i, x1: rMid, y1: cy, x2: xr, y2: cy, stroke: col, sw: 4, st: st3, ord: i, ef: 'zeichnen' });
        B.rect({ id: 'pinkopf:' + i, x: xr - 7, y: cy - 7, w: 14, h: 14, fill: col, st: st3, ord: i, dl: 0.5, ef: 'wachsen', tip });
        B.text({ id: 'pinv:' + i, x: dp >= 0 ? xr + 14 : xr - 14, y: cy, vAnchor: 'middle', anchor: dp >= 0 ? 'start' : 'end', text: D.pz(dp, 1, true), size: B.fs('klein'), color: good ? 'posText' : 'negText', st: st3, ord: i, dl: 0.55, ef: 'einblenden' });
      });
    }
  });

  /* ================================================================ 7 Streuung und Blasen */
  GS.modul({
    key: 'streuung', gruppe: 'verteilung', name: 'Zusammenhang zweier Größen (Streuung, Blasen)', symbol: 'kennzahl',
    kurz: 'Zwei Merkmale gegeneinander, optional Größe und Gruppe; mit Zeitregler wandern die Punkte.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'x', label: 'X-Wert', typ: 'zahl' }, { k: 'y', label: 'Y-Wert', typ: 'zahl' }, { k: 'groesse', label: 'Größe', typ: 'zahl' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }], pflicht: ['x', 'y'] },
    felder: [{ k: 'xTitel', typ: 'text', label: 'Titel X-Achse', std: '' }, { k: 'yTitel', typ: 'text', label: 'Titel Y-Achse', std: '' }, { k: 'xEinheit', typ: 'text', label: 'Einheit X', std: '' }, { k: 'yEinheit', typ: 'text', label: 'Einheit Y', std: '' },
      { k: 'quadranten', typ: 'bool', label: 'Quadranten zeigen', std: false }, { k: 'xTeiler', typ: 'zahl', label: 'Teilung X (leer = Median)', std: '' }, { k: 'yTeiler', typ: 'zahl', label: 'Teilung Y (leer = Median)', std: '' },
      { k: 'qTexte', typ: 'strs', label: 'Quadrantentexte (oben links; oben rechts; unten links; unten rechts)', std: '' }, { k: 'beschriften', typ: 'bool', label: 'Punkte beschriften', std: true }],
    plaene: [['gruppe', 'Je Gruppe ein Schritt'], ['std', 'Gemeinsamer Aufbau'], ['alles', 'Alles auf einmal']],
    perioden: true, filter: 'gruppe',
    beispiel: {
      titel: 'Zwei Fachanwendungen vereinen hohe Kritikalität mit hoher Angriffsfläche', untertitel: 'Anwendungen nach Kritikalität und Angriffsfläche; Größe = Anzahl Nutzer', quelle: 'Anwendungsinventar, Beispieldaten',
      felder: { xTitel: 'Angriffsfläche (Punkte)', yTitel: 'Kritikalität (Punkte)', quadranten: true, xTeiler: 50, yTeiler: 50, qTexte: 'Schützen;Sofort handeln;Beobachten;Angriffsfläche senken' },
      daten: { spalten: [{ k: 'name', label: 'Anwendung', typ: 'text' }, { k: 'x', label: 'Angriffsfläche', typ: 'zahl' }, { k: 'y', label: 'Kritikalität', typ: 'zahl' }, { k: 'groesse', label: 'Nutzer', typ: 'zahl' }, { k: 'gruppe', label: 'Betrieb', typ: 'text' }],
        zeilen: [['Depotverwaltung', 78, 88, 2400, 'Rechenzentrum'], ['Kundenportal', 86, 74, 9000, 'Cloud'], ['Personalsystem', 34, 62, 1800, 'Cloud'], ['Wiki', 58, 22, 3000, 'Cloud'], ['Handelssystem', 41, 92, 300, 'Rechenzentrum'], ['Reisekosten', 28, 18, 2600, 'Cloud'], ['Datenplattform', 63, 57, 600, 'Cloud'], ['Archiv', 16, 46, 200, 'Rechenzentrum']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const all = B.zeilen({ alle: true, ungefiltert: true });
      const grp = Array.from(new Set(all.map((r) => String(r.gruppe || '')))).filter((x) => x !== '');
      const gcol = (gname) => (grp.length ? B.ser(grp.indexOf(gname)) : T.c.primary);
      if (grp.length > 1) B.legende(grp.map((gname) => ({ name: gname, color: gcol(gname), grp: gname, marker: 'kreis' })));
      const xe = B.f('xEinheit', ''), ye = B.f('yEinheit', '');
      const X = all.map((r) => GS.num(r.x)), Y = all.map((r) => GS.num(r.y)), S = all.map((r) => GS.num(r.groesse)), mitS = S.some((q) => q > 0);
      /* Größe ist freigestellt; ist sie nur bei einzelnen Punkten leer, stehen diese als Ring ohne Größe */
      const ohneS = (r) => mitS && D.fehlt(r.groesse); B.luecke(rows.filter(ohneS).length);
      let [xlo, xhi] = GS.nice(Math.min(0, GS.min(X)), GS.max(X), 5), [ylo, yhi] = GS.nice(Math.min(0, GS.min(Y)), GS.max(Y), 5);
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const xT = B.f('xTitel', ''), yT = B.f('yTitel', '');
      const tickW = GS.max(GS.ticks(ylo, yhi, 5).map((t) => GS.textW(GS.fmt(t), sm, 400, T))) + 24;
      const x0 = box.x + tickW, x1 = box.x + box.w - 20, top = box.y + (yT ? sm * 2 : 10), bot = box.y + box.h - sm * 1.6 - (xT ? sm * 1.8 : 0) - 10;
      const xs = GS.lin(xlo, xhi, x0, x1), ys = GS.lin(ylo, yhi, bot, top);
      const smax = GS.max(S) || 1, rmax = Math.min(box.w, box.h) * 0.06, rad = (v) => (S.some((q) => q > 0) ? Math.max(9, Math.sqrt(Math.max(0, v) / smax) * rmax) : 12);
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(ylo, yhi, 5), {});
      GS.xWertAchse(B, xs, bot + 8, GS.ticks(xlo, xhi, 5), {});
      B.line({ id: 'ax', role: 'achse', x1: x0 - 8, y1: bot + 8, x2: x1, y2: bot + 8, stroke: 'achse', sw: 2, st: 0, dim: false });
      B.line({ id: 'ay', role: 'achse', x1: x0 - 8, y1: top, x2: x0 - 8, y2: bot + 8, stroke: 'achse', sw: 2, st: 0, dim: false });
      if (yT) GS.achsTitel(B, yT, box.x, box.y, { id: 'ytitel' });
      if (xT) GS.achsTitel(B, xT, x1, box.y + box.h - sm * 1.3, { id: 'xtitel', anchor: 'end' });
      if (B.fb('quadranten')) {
                const xt = B.f('xTeiler', '') === '' ? D.median(X) : GS.num(B.f('xTeiler')), yt = B.f('yTeiler', '') === '' ? D.median(Y) : GS.num(B.f('yTeiler'));
        B.line({ id: 'qx', x1: xs(xt), y1: top, x2: xs(xt), y2: bot + 8, stroke: 'lineStrong', sw: 2, dash: 'fein', st: 0, dim: false, role: 'referenz' });
        B.line({ id: 'qy', x1: x0 - 8, y1: ys(yt), x2: x1, y2: ys(yt), stroke: 'lineStrong', sw: 2, dash: 'fein', st: 0, dim: false, role: 'referenz' });
        const qt = GS.strs(B.f('qTexte', ''));
        const qpos = [[x0 + 12, top + 6, 'start'], [x1 - 12, top + 6, 'end'], [x0 + 12, bot - sm * 1.5, 'start'], [x1 - 12, bot - sm * 1.5, 'end']];
        qt.slice(0, 4).forEach((t, i) => B.text({ id: 'qt:' + i, x: qpos[i][0], y: qpos[i][1], anchor: qpos[i][2], text: t, size: lab, weight: 700, color: i === 1 ? 'title' : 'muted', st: 0, dim: false, ef: 'einblenden', role: 'referenz' }));
      }
      const placed = [];
      const ord = rows.map((r, i) => [r, i]).sort((a, b) => GS.num(b[0].groesse) - GS.num(a[0].groesse));
      ord.forEach(([r, i]) => {
        const gname = String(r.gruppe || ''), st = B.plan === 'gruppe' && grp.length ? grp.indexOf(gname) + 1 : 0;
        if (B.plan === 'gruppe' && grp.length) B.schritt(grp.indexOf(gname) + 1, gname);
        const cx = xs(GS.num(r.x)), cy = ys(GS.num(r.y)), ohne = ohneS(r), rr = ohne ? 12 : rad(GS.num(r.groesse)), col = gcol(gname);
        const tip = GS.tip(r.name, [(xT || 'X') + ': ' + GS.mitEinheit(GS.fmt(GS.num(r.x)), xe), (yT || 'Y') + ': ' + GS.mitEinheit(GS.fmt(GS.num(r.y)), ye), mitS && !ohne ? B.t('Größe: {v}', { v: GS.fmt(GS.num(r.groesse)) }) : null, gname || null]);
        B.circle({ id: 'pt:' + r.name, cx, cy, r: rr, fill: ohne ? 'bg' : col, op: 0.82, stroke: ohne ? col : 'bg', sw: ohne ? 3 : 2, st, ord: i, grp: gname, kat: gname, filt: gname ? { feld: 'gruppe', wert: gname } : null, ef: 'wachsen', wvon: 0, tip, bind: D.cellBind(r, B, 'name') });
        if (B.fb('beschriften', true)) {
          const tw = GS.textW(r.name, lab, 400, T); let lx = cx + rr + 8, ly = cy - lab * 0.6;
          if (lx + tw > x1) lx = cx - rr - 8 - tw;
          const bb = { x: lx, y: ly, w: tw, h: lab * 1.2 };
          if (!placed.some((p) => !(bb.x > p.x + p.w || bb.x + bb.w < p.x || bb.y > p.y + p.h || bb.y + bb.h < p.y))) {
            placed.push(bb); B.text({ id: 'ptl:' + r.name, x: lx, y: ly, text: r.name, size: lab, color: 'text', st, ord: i, dl: 0.3, grp: gname, ef: 'einblenden' });
          }
        }
      });
    }
  });

  /* ================================================================ 8 Heatmap */
  GS.modul({
    key: 'heatmap', gruppe: 'verteilung', name: 'Werte als Farbmatrix (Heatmap)', symbol: 'kennzahl',
    kurz: 'Werte in einer Matrix aus Zeilen und Spalten, abgestuft eingefärbt.',
    daten: { spalten: [{ k: 'zeile', label: 'Zeile', typ: 'text' }, { k: 'spalte', label: 'Spalte', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'skala', typ: 'auswahl', label: 'Farbskala', std: 'seq', opt: [['seq', 'Leitfarbe abgestuft'], ['seq2', 'Türkis abgestuft'], ['div', 'Zweiseitig um die Mitte']] }, { k: 'werte', typ: 'bool', label: 'Werte zeigen', std: true }],
    plaene: [['zeile', 'Je Zeile ein Schritt'], ['std', 'Gemeinsamer Aufbau'], ['alles', 'Alles auf einmal']],
    perioden: true, filter: 'zeile',
    beispiel: {
      titel: 'Patch-Rückstände ballen sich bei Servern mit Lieferanten-Betrieb', untertitel: 'Offene kritische Patches nach Plattform und Betriebsverantwortung', quelle: 'Patchmanagement, Beispieldaten',
      daten: { spalten: [{ k: 'zeile', label: 'Plattform', typ: 'text' }, { k: 'spalte', label: 'Betrieb', typ: 'text' }, { k: 'wert', label: 'Offene Patches', typ: 'zahl' }],
        zeilen: [['Windows Server', 'Eigenbetrieb', 12], ['Windows Server', 'Dienstleister', 48], ['Windows Server', 'Cloud', 6], ['Linux Server', 'Eigenbetrieb', 9], ['Linux Server', 'Dienstleister', 37], ['Linux Server', 'Cloud', 4], ['Arbeitsplätze', 'Eigenbetrieb', 21], ['Arbeitsplätze', 'Dienstleister', 15], ['Arbeitsplätze', 'Cloud', 2], ['Netzkomponenten', 'Eigenbetrieb', 18], ['Netzkomponenten', 'Dienstleister', 29], ['Netzkomponenten', 'Cloud', 1]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      const all = B.zeilen({ alle: true, ungefiltert: true });
      /* Zeilen und Spalten der Matrix auch dort, wo der Wert fehlt: das Feld bleibt frei */
      const roh = B.zeilen({ alle: true, ungefiltert: true, pflicht: [] }), Z = Array.from(new Set(roh.map((r) => String(r.zeile)))), S = Array.from(new Set(roh.map((r) => String(r.spalte))));
      const map = new Map(rows.map((r) => [String(r.zeile) + '|' + String(r.spalte), r]));
      const vals = all.map((r) => GS.num(r.wert)), dec = D.dec(B, vals), pal = T[B.f('skala', 'seq')] || T.seq;
      let lo = GS.min(vals), hi = GS.max(vals);
      /* zweiseitige Skala mit Werten beiderseits der Null: gleich weit nach beiden Seiten, die neutrale Farbe liegt bei 0 */
      if (B.f('skala', 'seq') === 'div' && lo < 0 && hi > 0) { hi = Math.max(-lo, hi); lo = -hi; }
      const colOf = (v) => { const f = hi === lo ? 1 : (v - lo) / (hi - lo); return pal[GS.clamp(Math.round(f * (pal.length - 1)), 0, pal.length - 1)]; };
      const box = B.box, lab = B.fs('label');
      const labW = Math.min(box.w * 0.28, GS.max(Z.map((z) => GS.textW(z, lab, 400, T))) + 24);
      const cw0 = (box.w - labW) / S.length;
      const headH = GS.max(S.map((s) => B.mass(s, lab, 700, cw0 - 8).h)) + 14, legH = lab * 2.2;
      const ch = Math.min(150, (box.h - headH - legH) / Z.length), cw = cw0, gap = 4, y0 = box.y + headH;
      S.forEach((s, j) => B.text({ id: 'sp:' + s, x: box.x + labW + j * cw, y: box.y, w: cw - 4, text: s, size: lab, weight: 700, color: 'muted', align: 'center', st: 0, ef: 'einblenden', dim: false }));
      Z.forEach((z, i) => {
        const st = B.plan === 'zeile' ? i + 1 : 0; if (B.plan === 'zeile') B.schritt(i + 1, z);
        B.text({ id: 'ze:' + z, x: box.x, y: y0 + i * ch + ch / 2, vAnchor: 'middle', w: labW - 16, text: z, size: lab, align: 'right', st, ord: 0, maxLines: 2, ef: 'einblenden', kat: z });
        S.forEach((s, j) => {
          const r = map.get(z + '|' + s); if (!r) return;
          const v = GS.num(r.wert), col = colOf(v), x = box.x + labW + j * cw + gap / 2, y = y0 + i * ch + gap / 2;
          const base = { st, ord: B.plan === 'std' ? i + j : j, kat: z, filt: { feld: 'zeile', wert: z }, tip: GS.tip(z + '  ·  ' + s, [D.ztext(v, dec, ein)]) };
          B.rect(Object.assign({ id: 'z:' + z + '|' + s, x, y, w: cw - gap, h: ch - gap, fill: col, ef: 'einblenden', bind: D.cellBind(r, B, 'wert') }, base));
          if (B.fb('werte', true)) B.text(Object.assign({ id: 'zv:' + z + '|' + s, x, y, w: cw - gap, h: ch - gap, text: D.ztext(v, dec, ein), size: lab, color: GS.auf(col, T), align: 'center', va: 'middle', ef: 'zaehlen', zahl: D.zahl(v, dec, ein), dl: 0.2 }, base));
        });
      });
      /* Legende als Farbstufen */
      const ly = y0 + Z.length * ch + lab * 0.8, sw = 56; let lx = box.x + box.w - pal.length * sw - GS.textW(GS.fmt(hi, dec), lab, 400, T) - 12;
      B.text({ id: 'leg:lo', x: lx - 12, y: ly + 11, vAnchor: 'middle', anchor: 'end', text: D.ztext(lo, dec, ein), size: B.fs('klein'), color: 'muted', st: 0, dim: false });
      pal.forEach((c, i) => B.rect({ id: 'leg:' + i, x: lx + i * sw, y: ly, w: sw - 2, h: 22, fill: c, st: 0, dim: false, role: 'legende' }));
      B.text({ id: 'leg:hi', x: lx + pal.length * sw + 10, y: ly + 11, vAnchor: 'middle', text: D.ztext(hi, dec, ein), size: B.fs('klein'), color: 'muted', st: 0, dim: false });
    }
  });

  /* ================================================================ 9 Kalender-Heatmap */
  GS.modul({
    key: 'kalender', gruppe: 'zahlen', name: 'Werte im Kalender (Heatmap)', symbol: 'frist',
    kurz: 'Tageswerte im Kalenderraster, Wochen nebeneinander.',
    daten: { spalten: [{ k: 'datum', label: 'Datum (JJJJ-MM-TT)', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, { k: 'skala', typ: 'auswahl', label: 'Farbskala', std: 'seq', opt: [['seq', 'Leitfarbe abgestuft'], ['seq2', 'Türkis abgestuft']] }],
    plaene: [['monat', 'Je Monat ein Schritt'], ['std', 'Gemeinsamer Aufbau'], ['alles', 'Alles auf einmal']],
    beispiel: (() => {
      const z = []; const r = GS.rng(7); const d0 = new Date(Date.UTC(2026, 3, 1));
      for (let i = 0; i < 183; i++) { const d = new Date(d0.getTime() + i * 864e5); const wd = d.getUTCDay(); const base = wd === 0 || wd === 6 ? 2 : 9; const spike = (i > 95 && i < 103) ? 24 : 0; z.push([d.toISOString().slice(0, 10), Math.round(base + r() * 8 + spike)]); }
      return { titel: 'Eine Phishing-Welle im Juli verdreifacht die Meldungen über zwei Wochen', untertitel: 'Gemeldete verdächtige E-Mails je Tag, April bis September 2026', quelle: 'Meldepostfach, Beispieldaten', daten: { spalten: [{ k: 'datum', label: 'Datum', typ: 'text' }, { k: 'wert', label: 'Meldungen', typ: 'zahl' }], zeilen: z } };
    })(),
    build(g, B) {
      const T = B.T, rows = B.zeilen(), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      const pd = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s)); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
      const it = rows.map((r) => ({ r, d: pd(r.datum), v: GS.num(r.wert) })).filter((x) => x.d).sort((a, b) => a.d - b.d);
      if (!it.length) return B.warnung('Kein gültiges Datum (Format JJJJ-MM-TT).');
      const first = it[0].d, wd = (d) => (d.getUTCDay() + 6) % 7, monday = new Date(first.getTime() - wd(first) * 864e5);
      const week = (d) => Math.floor((d - monday) / (7 * 864e5));
      const nW = week(it[it.length - 1].d) + 1;
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t) => B.t(t));
      const labW = GS.max(WT.filter((t, i) => i % 2 === 0).map((t) => GS.textW(t, lab, 400, T))) + 20, headH = lab * 1.8, legH = lab * 2.4;
      const cs = Math.min(64, (box.w - labW) / nW, (box.h - headH - legH) / 7);
      const x0 = box.x + labW, y0 = box.y + headH;
      const vals = it.map((x) => x.v), lo = GS.min(vals), hi = GS.max(vals), pal = T[B.f('skala', 'seq')] || T.seq;
      const colOf = (v) => pal[GS.clamp(Math.round((hi === lo ? 1 : (v - lo) / (hi - lo)) * (pal.length - 1)), 0, pal.length - 1)];
      WT.forEach((t, i) => { if (i % 2 === 0) B.text({ id: 'wd:' + i, x: box.x, y: y0 + i * cs + cs / 2, vAnchor: 'middle', text: t, size: sm, color: 'muted', st: 0, dim: false }); });
      const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'].map((t) => B.t(t));
      const months = []; it.forEach((x) => { const m = x.d.getUTCFullYear() * 12 + x.d.getUTCMonth(); if (!months.includes(m)) months.push(m); });
      months.forEach((m, mi) => {
        const fx = it.find((x) => x.d.getUTCFullYear() * 12 + x.d.getUTCMonth() === m);
        const st = B.plan === 'monat' ? mi + 1 : 0; if (B.plan === 'monat') B.schritt(mi + 1, MON[m % 12]);
        B.text({ id: 'mon:' + m, x: x0 + week(fx.d) * cs, y: box.y, text: MON[m % 12], size: lab, weight: 700, color: 'muted', st, ef: 'einblenden', dim: false });
      });
      it.forEach((x) => {
        const m = x.d.getUTCFullYear() * 12 + x.d.getUTCMonth(), st = B.plan === 'monat' ? months.indexOf(m) + 1 : 0;
        const ds = B.t('{t}. {m} {j}', { t: x.d.getUTCDate(), m: MON[x.d.getUTCMonth()], j: x.d.getUTCFullYear() });
        B.rect({ id: 'd:' + String(x.r.datum), x: x0 + week(x.d) * cs + 2, y: y0 + wd(x.d) * cs + 2, w: cs - 4, h: cs - 4, rx: 3, fill: colOf(x.v), st, ord: week(x.d), ef: 'wachsen', tip: GS.tip(ds, [GS.mitEinheit(GS.fmt(x.v), ein)]), bind: D.cellBind(x.r, B, 'wert') });
      });
      const ly = y0 + 7 * cs + lab, swd = 40; let lx = x0;
      const wen = B.t('weniger'); B.text({ id: 'leg:t', x: lx, y: ly, text: wen, size: sm, color: 'muted', st: 0, dim: false }); lx += GS.textW(wen, sm, 400, T) + 12;
      pal.forEach((c, i) => B.rect({ id: 'leg:' + i, x: lx + i * swd, y: ly, w: swd - 4, h: sm * 1.1, rx: 3, fill: c, st: 0, dim: false, role: 'legende' }));
      B.text({ id: 'leg:t2', x: lx + pal.length * swd + 8, y: ly, text: B.t('mehr (bis {v})', { v: GS.mitEinheit(GS.fmt(hi), ein) }), size: sm, color: 'muted', st: 0, dim: false });
    }
  });

  /* ================================================================ 10 Sankey */
  GS.modul({
    key: 'sankey', gruppe: 'anteile', name: 'Mengenflüsse (Sankey)', symbol: 'prozess',
    kurz: 'Mengenflüsse zwischen Stufen, Bandbreite proportional zum Wert.',
    daten: { spalten: [{ k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec],
    plaene: [['stufe', 'Je Stufe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Neun von zehn Warnmeldungen werden automatisch geschlossen, bevor ein Mensch sie sieht', untertitel: 'Warnmeldungen im SOC pro Monat vom Eingang bis zum Ergebnis', quelle: 'SIEM und Fallmanagement, Beispieldaten',
      daten: { spalten: [{ k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Meldungen', typ: 'zahl' }],
        zeilen: [['Endgeräte', 'Korrelation', 5200], ['Identität', 'Korrelation', 3100], ['Cloud', 'Korrelation', 2700], ['Netz', 'Korrelation', 1500], ['Korrelation', 'Automatisch geschlossen', 11300], ['Korrelation', 'Analyse', 1200], ['Analyse', 'Fehlalarm', 780], ['Analyse', 'Vorfall', 420]] }
    },
    build(g, B) {
      const T = B.T, rows = D.ohneNegative(B, B.zeilen(), 'wert'), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      if (!window.d3 || !d3.sankey) return B.warnung('Sankey-Layout nicht verfügbar.');
      const names = []; rows.forEach((r) => { [r.von, r.nach].forEach((n) => { n = String(n); if (!names.includes(n)) names.push(n); }); });
      const links = rows.map((r) => ({ source: names.indexOf(String(r.von)), target: names.indexOf(String(r.nach)), value: Math.max(0.0001, GS.num(r.wert)), r })).filter((l) => l.source !== l.target);
      const box = B.box, lab = B.fs('label'), dec = D.dec(B, rows.map((r) => GS.num(r.wert)));
      const lw = Math.min(box.w * 0.2, GS.max(names.map((n) => GS.textW(n, lab, 700, T))) + 30);
      const sk = d3.sankey().nodeWidth(26).nodePadding(Math.max(18, lab)).nodeAlign(d3.sankeyJustify || d3.sankeyLeft).extent([[box.x + lw, box.y + 6], [box.x + box.w - lw, box.y + box.h - 6]]);
      let G; try { G = sk({ nodes: names.map((n) => ({ name: n })), links: links.map((l) => Object.assign({}, l)) }); } catch (e) { return B.warnung('Die Flüsse enthalten einen Kreis.'); }
      const depthMax = GS.max(G.nodes.map((n) => n.depth));
      const root = new Map(); G.nodes.filter((n) => n.depth === 0).forEach((n, i) => root.set(n.index, B.ser(i)));
      G.nodes.slice().sort((a, b) => a.depth - b.depth).forEach((n) => { if (!root.has(n.index)) { const inl = n.targetLinks.slice().sort((a, b) => b.value - a.value)[0]; root.set(n.index, inl ? (inl.source.depth === 0 ? root.get(inl.source.index) : T.c.primary) : T.c.primary); } });
      const stOf = (d) => (B.plan === 'stufe' ? d : 0);
      GS.range(depthMax + 1).forEach((d) => B.schritt(d, d === 0 ? B.t('Eingang') : B.t('Stufe {n}', { n: d + 1 })));
      G.links.forEach((l, i) => {
        const col = root.get(l.source.index);
        const y0a = l.y0 - l.width / 2, y0b = l.y0 + l.width / 2, y1a = l.y1 - l.width / 2, y1b = l.y1 + l.width / 2;
        B.path({ id: 'fl:' + l.source.name + '>' + l.target.name, segs: GS.P.band(l.source.x1, y0a, y0b, l.target.x0, y1a, y1b), fill: col, fillOp: 0.32, st: stOf(l.target.depth), ord: i, ef: 'aufdecken', ori: 'links', grp: l.source.name, tip: GS.tip(l.source.name + ' → ' + l.target.name, [D.ztext(l.value, dec, ein)]), bind: D.cellBind(links[l.index].r, B, 'wert') });
      });
      const lpos = new Map(); GS.range(depthMax + 1).forEach((d) => { const L = G.nodes.filter((n) => n.depth === d).map((n) => ({ n, y: (n.y0 + n.y1) / 2, h: lab * 2.5 })); GS.entzerren(L, box.y, box.y + box.h); L.forEach((l) => lpos.set(l.n.index, l.y)); });
      G.nodes.forEach((n) => {
        const col = n.depth === 0 ? root.get(n.index) : (T.dark ? T.c.text : T.c.primaryDark);
        const st = stOf(n.depth), tot = n.value;
        B.rect({ id: 'kn:' + n.name, x: n.x0, y: n.y0, w: n.x1 - n.x0, h: Math.max(2, n.y1 - n.y0), fill: col, st, ord: 0, ef: 'wachsen', ori: 'mitte', wvon: 0.6, grp: n.name, tip: GS.tip(n.name, [D.ztext(tot, dec, ein)]) });
        const left = n.depth === 0, xx = left ? n.x0 - 12 : n.x1 + 12, cy = lpos.get(n.index);
        B.text({ id: 'knt:' + n.name, x: xx, y: cy - lab * 1.15, anchor: left ? 'end' : 'start', text: n.name, size: lab, weight: 700, st, dl: 0.2, grp: n.name, maxW: lw - 16 });
        B.text({ id: 'knv:' + n.name, x: xx, y: cy + 2, anchor: left ? 'end' : 'start', text: D.ztext(tot, dec, ein), size: lab, color: 'muted', st, dl: 0.25, grp: n.name, ef: 'zaehlen', zahl: D.zahl(tot, dec, ein) });
      });
    }
  });

  /* ================================================================ 11 Treemap */
  GS.modul({
    key: 'treemap', gruppe: 'anteile', name: 'Anteile als Flächen (Treemap)', symbol: 'plattform',
    kurz: 'Anteile als verschachtelte Flächen nach Gruppe und Element.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'name', label: 'Element', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec],
    plaene: [['gruppe', 'Je Gruppe ein Schritt'], ['alles', 'Alles auf einmal']],
    perioden: true, filter: 'gruppe',
    beispiel: {
      titel: 'Drei Viertel der Cloud-Kosten für Sicherheit entfallen auf Erkennung und Protokollierung', untertitel: 'Monatliche Kosten der Sicherheitsdienste in der Cloud in Tsd. Euro', quelle: 'Cloud-Kostenbericht, Beispieldaten', felder: { einheit: 'Tsd. Euro' },
      daten: { spalten: [{ k: 'gruppe', label: 'Bereich', typ: 'text' }, { k: 'name', label: 'Dienst', typ: 'text' }, { k: 'wert', label: 'Kosten', typ: 'zahl' }],
        zeilen: [['Erkennung', 'SIEM-Aufnahme', 62], ['Erkennung', 'Endpunkt-Schutz', 31], ['Erkennung', 'Cloud-Workload-Schutz', 24], ['Protokollierung', 'Langzeitarchiv', 28], ['Protokollierung', 'Flussprotokolle', 14], ['Identität', 'Privilegierter Zugriff', 12], ['Identität', 'Bedingter Zugriff', 8], ['Haltung', 'CSPM', 11], ['Haltung', 'Schwachstellenscan', 7]] }
    },
    build(g, B) {
      const T = B.T, rows = D.ohneNegative(B, B.zeilen(), 'wert'), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      if (!window.d3 || !d3.treemap) return B.warnung('Treemap-Layout nicht verfügbar.');
      const all = B.zeilen({ alle: true, ungefiltert: true });
      const grp = Array.from(new Set(all.map((r) => String(r.gruppe))));
      const box = B.box, lab = B.fs('label'), dec = D.dec(B, rows.map((r) => GS.num(r.wert)));
      const data = { name: 'root', children: grp.map((gname) => ({ name: gname, children: rows.filter((r) => String(r.gruppe) === gname).map((r) => ({ name: String(r.name), value: Math.max(0, GS.num(r.wert)), r })) })).filter((x) => x.children.length) };
      const total = GS.sum(rows.map((r) => GS.num(r.wert))) || 1;
      const h = d3.hierarchy(data).sum((d) => d.value || 0).sort((a, b) => b.value - a.value);
      d3.treemap().tile(d3.treemapSquarify.ratio(1.4)).size([box.w, box.h]).paddingInner(4).paddingOuter(0).paddingTop((d) => (d.depth === 1 ? lab * 1.7 : 0)).round(true)(h);
      h.children && h.children.forEach((gn) => {
        const gi = grp.indexOf(gn.data.name), col = B.ser(gi), st = B.plan === 'gruppe' ? gi + 1 : 0;
        if (B.plan === 'gruppe') B.schritt(gi + 1, gn.data.name);
        B.text({ id: 'gt:' + gn.data.name, x: box.x + gn.x0, y: box.y + gn.y0 + 2, w: gn.x1 - gn.x0, text: gn.data.name + '  ·  ' + D.pz(gn.value / total * 100, 0), size: lab, weight: 700, color: GS.textFarbe(col, T), st, maxLines: 1, grp: gn.data.name });
        (gn.children || []).forEach((n, j) => {
          const x = box.x + n.x0, y = box.y + n.y0, w = n.x1 - n.x0, hh = n.y1 - n.y0;
          const c = j % 2 ? GS.mix(col, T.c.bg, 0.12) : col;
          const base = { st, ord: j, grp: gn.data.name, kat: gn.data.name, filt: { feld: 'gruppe', wert: gn.data.name }, tip: GS.tip(n.data.name, [gn.data.name, D.ztext(n.value, dec, ein), D.pz(n.value / total * 100, 1)]) };
          B.rect(Object.assign({ id: 'tm:' + gn.data.name + ':' + n.data.name, x, y, w, h: hh, fill: c, ef: 'wachsen', ori: 'mitte', wvon: 0.7, bind: D.cellBind(n.data.r, B, 'wert') }, base));
          const fc = GS.auf(c, T);
          if (w > 90 && hh > lab * 2.8) {
            B.text(Object.assign({ id: 'tmt:' + gn.data.name + ':' + n.data.name, x: x + 12, y: y + 10, w: w - 24, h: hh - lab * 1.6 - 14, text: n.data.name, size: lab, weight: 700, color: fc, ef: 'einblenden', dl: 0.2 }, base));
            B.text(Object.assign({ id: 'tmv:' + gn.data.name + ':' + n.data.name, x: x + 12, y: y + hh - lab * 1.5, w: w - 24, text: D.ztext(n.value, dec, ein), size: lab, color: fc, ef: 'zaehlen', zahl: D.zahl(n.value, dec, ein), dl: 0.25 }, base));
          }
        });
      });
    }
  });

  /* ================================================================ 12 Verteilung */
  GS.modul({
    key: 'verteilung', gruppe: 'verteilung', name: 'Häufigkeitsverteilung (Histogramm)', symbol: 'kennzahl',
    kurz: 'Häufigkeit von Messwerten in Klassen, mit Mittelwert, Median und Grenze.',
    daten: { spalten: [{ k: 'wert', label: 'Messwert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'klassen', typ: 'zahl', label: 'Anzahl Klassen', std: 10 }, F.einheit, { k: 'mittel', typ: 'bool', label: 'Mittelwert zeigen', std: true }, { k: 'median', typ: 'bool', label: 'Median zeigen', std: true },
      { k: 'grenze', typ: 'zahl', label: 'Grenze', std: '' }, { k: 'grenzeText', typ: 'text', label: 'Beschriftung Grenze', std: 'Grenze' }],
    plaene: [['std', 'Verteilung, dann Lagemaße'], ['alles', 'Alles auf einmal']],
    beispiel: (() => {
      const r = GS.rng(3); const z = []; for (let i = 0; i < 220; i++) { const u = r(), v = r(); const n = Math.sqrt(-2 * Math.log(u + 1e-9)) * Math.cos(2 * Math.PI * v); z.push([Math.max(1, Math.round(Math.exp(2.6 + 0.55 * n)))]); }
      return { titel: 'Jede achte kritische Schwachstelle bleibt mindestens 30 Tage offen', untertitel: 'Tage bis zur Behebung, kritische Schwachstellen 2026', quelle: 'Schwachstellenmanagement, Beispieldaten', felder: { klassen: 12, einheit: 'Tage', grenze: 30, grenzeText: 'SLA 30 Tage' }, daten: { spalten: [{ k: 'wert', label: 'Tage bis Behebung', typ: 'zahl' }], zeilen: z } };
    })(),
    build(g, B) {
      const T = B.T, rows = B.zeilen(), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      const v = rows.map((r) => GS.num(r.wert)).sort((a, b) => a - b);
      const k0 = GS.clamp(Math.round(B.fn('klassen', 10)), 3, 40);
      const [lo, hi] = GS.nice(GS.min(v), GS.max(v), k0);
      const edges = GS.ticks(lo, hi, k0); const k = Math.max(1, edges.length - 1);
      const w = (hi - lo) / k || 1; const cnt = GS.range(k).map(() => 0);
      /* Klassengrenzen mit so vielen Nachkommastellen, wie sie brauchen (0,25 statt 0,3) */
      const gd = GS.range(5).find((q) => edges.every((e) => Math.abs(e - GS.round(e, q)) < 1e-9)), fg = (v) => GS.fmt(v, gd == null ? 4 : gd);
      v.forEach((x) => { cnt[GS.clamp(Math.floor((x - lo) / w + 1e-9), 0, k - 1)]++; });
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const top = box.y + lab * 3.2, bot = box.y + box.h - sm * 1.8 - 8;
      const xs = GS.lin(lo, hi, box.x, box.x + box.w), ys = GS.lin(0, GS.max(cnt) || 1, bot, top);
      B.line({ id: 'basis', role: 'achse', x1: box.x, y1: bot, x2: box.x + box.w, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false });
      const ev = Math.max(1, Math.ceil(k / Math.floor(box.w / (GS.textW('0.000', sm, 400, T) + 30))));
      GS.range(k + 1).forEach((i) => { if (i % ev === 0) B.text({ id: 'xt:' + i, role: 'achse', x: xs(lo + i * w), y: bot + 8, anchor: 'middle', text: fg(lo + i * w), size: sm, color: 'muted', st: 0, dim: false }); });
      const grenze = B.f('grenze', '') === '' ? null : GS.num(B.f('grenze'));
      cnt.forEach((c, i) => {
        const x0 = xs(lo + i * w), x1 = xs(lo + (i + 1) * w), over = grenze != null && lo + i * w >= grenze - 1e-9;
        const tip = GS.tip(B.t('{a} bis unter {b}', { a: fg(lo + i * w), b: GS.mitEinheit(fg(lo + (i + 1) * w), ein) }), [B.tn(c, '{n} Wert ({p})', '{n} Werte ({p})', { p: D.pz(c / v.length * 100, 1) })]);
        B.rect({ id: 'bin:' + i, x: x0 + 2, y: ys(c), w: x1 - x0 - 4, h: bot - ys(c), fill: over ? T.c.grenze : T.c.primary, st: 0, ord: i, ef: 'wachsen', ori: 'unten', tip });
        if (c) B.text({ id: 'binv:' + i, x: x0, y: ys(c) - sm * 1.3, w: x1 - x0, text: String(c), size: sm, align: 'center', st: 0, ord: i, dl: 0.3, ef: 'zaehlen', zahl: { wert: c, dec: 0 } });
      });
      const mean = GS.sum(v) / v.length, med = D.median(v);
      const st2 = B.plan === 'alles' ? 0 : 1; B.schritt(1, B.t('Lagemaße'));
      const mk = (id, val, txt, col, row, dash) => { const x = xs(val); B.line({ id, x1: x, y1: bot, x2: x, y2: box.y + row * lab * 1.4 + lab * 1.3, stroke: col, sw: 3, dash, st: st2, ord: row, ef: 'zeichnen', role: 'referenz' }); B.text({ id: id + ':t', x: x + 8, y: box.y + row * lab * 1.4, text: txt, size: lab, weight: 700, color: GS.textFarbe(GS.farbe(B.T, col), B.T), st: st2, ord: row, dl: 0.4 }); };
      if (B.fb('median', true)) mk('median', med, B.t('Median {v}', { v: GS.mitEinheit(GS.fmt(med, 1), ein) }), 'text', 0, null);
      if (B.fb('mittel', true)) mk('mittel', mean, B.t('Mittelwert {v}', { v: GS.mitEinheit(GS.fmt(mean, 1), ein) }), 'accent', 1, 'dash');
      if (grenze != null) { const n = v.filter((x) => x >= grenze).length; mk('grenze', grenze, B.t('{g}: {p} ab diesem Wert', { g: B.f('grenzeText', B.t('Grenze')), p: D.pz(n / v.length * 100, 0) }), 'grenze', 0, 'fein'); }
    }
  });

  /* ================================================================ 13 Boxplot */
  GS.modul({
    key: 'boxplot', gruppe: 'verteilung', name: 'Streuung je Gruppe (Boxplot)', symbol: 'kennzahl',
    kurz: 'Streuung je Gruppe: Median, Quartile, Spannweite und Ausreißer.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'wert', label: 'Messwert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, { k: 'yTitel', typ: 'text', label: 'Achsentitel', std: '' }],
    plaene: [['einzeln', 'Je Gruppe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: (() => {
      const r = GS.rng(11); const z = []; const G = [['Eigenbetrieb', 2.3, 0.35], ['Dienstleister A', 2.9, 0.45], ['Dienstleister B', 2.6, 0.7], ['Cloud', 1.6, 0.4]];
      G.forEach((gg) => { for (let i = 0; i < 40; i++) { const u = r(), v = r(); const n = Math.sqrt(-2 * Math.log(u + 1e-9)) * Math.cos(2 * Math.PI * v); z.push([gg[0], Math.round(Math.exp(gg[1] + gg[2] * n))]); } });
      return { titel: 'Dienstleister A streut am stärksten, Dienstleister B hat die meisten Ausreißer', untertitel: 'Tage bis zum Einspielen kritischer Patches nach Betriebsverantwortung', quelle: 'Patchmanagement, Beispieldaten', felder: { einheit: 'Tage', yTitel: 'Tage' }, daten: { spalten: [{ k: 'gruppe', label: 'Betrieb', typ: 'text' }, { k: 'wert', label: 'Tage', typ: 'zahl' }], zeilen: z } };
    })(),
    build(g, B) {
      const T = B.T, rows = B.zeilen(), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      const grp = Array.from(new Set(rows.map((r) => String(r.gruppe))));
      const q = (a, p) => { const i = (a.length - 1) * p, l = Math.floor(i), u = Math.ceil(i); return a[l] + (a[u] - a[l]) * (i - l); };
      const st = grp.map((gname) => { const a = rows.filter((r) => String(r.gruppe) === gname).map((r) => GS.num(r.wert)).sort((x, y) => x - y); const q1 = q(a, 0.25), q3 = q(a, 0.75), m = q(a, 0.5), iqr = q3 - q1; const lo = a.find((x) => x >= q1 - 1.5 * iqr), hi = a.slice().reverse().find((x) => x <= q3 + 1.5 * iqr); return { gname, a, q1, q3, m, lo, hi, out: a.filter((x) => x < lo || x > hi) }; });
      const all = [].concat(...st.map((s) => s.a)); const [lo, hi] = GS.nice(Math.min(0, GS.min(all)), GS.max(all), 5);
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const tickW = GS.max(GS.ticks(lo, hi, 5).map((t) => GS.textW(GS.fmt(t), sm, 400, T))) + 24;
      const x0 = box.x + tickW, band = GS.band(grp.length, x0, box.x + box.w, 0.45);
      const katH = GS.katHoehe(B, grp, band.step, 2), yT = B.f('yTitel', '');
      const top = box.y + (yT ? sm * 2 : 10), bot = box.y + box.h - katH;
      const ys = GS.lin(lo, hi, bot, top);
      if (yT) GS.achsTitel(B, yT, box.x, box.y);
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(lo, hi, 5), {});
      B.line({ id: 'basis', role: 'achse', x1: x0 - 8, y1: bot, x2: box.x + box.w, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false });
      GS.katAchse(B, grp, band, bot, {});
      st.forEach((s, i) => {
        const stp = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, s.gname);
        const x = band.pos(i), w = band.bw, cx = band.mitte(i);
        const tip = GS.tip(s.gname, [B.t('Median: {v}', { v: GS.mitEinheit(GS.fmt(s.m, 1), ein) }), B.t('Quartile: {a} bis {b}', { a: GS.fmt(s.q1, 1), b: GS.fmt(s.q3, 1) }), B.t('Spannweite: {a} bis {b}', { a: GS.fmt(s.lo, 1), b: GS.fmt(s.hi, 1) }), B.t('Ausreißer: {n}', { n: s.out.length })]);
        const base = { st: stp, ord: i, grp: s.gname, tip };
        B.line(Object.assign({ id: 'wh:' + i, x1: cx, y1: ys(s.hi), x2: cx, y2: ys(s.lo), stroke: 'lineStrong', sw: 2, ef: 'zeichnen' }, base));
        B.line(Object.assign({ id: 'whh:' + i, x1: cx - w * 0.22, y1: ys(s.hi), x2: cx + w * 0.22, y2: ys(s.hi), stroke: 'lineStrong', sw: 2 }, base));
        B.line(Object.assign({ id: 'whl:' + i, x1: cx - w * 0.22, y1: ys(s.lo), x2: cx + w * 0.22, y2: ys(s.lo), stroke: 'lineStrong', sw: 2 }, base));
        B.rect(Object.assign({ id: 'box:' + i, x, y: ys(s.q3), w, h: ys(s.q1) - ys(s.q3), fill: B.ser(i), op: 0.9, ef: 'wachsen', ori: 'mitte', wvon: 0.2 }, base));
        B.line(Object.assign({ id: 'med:' + i, x1: x, y1: ys(s.m), x2: x + w, y2: ys(s.m), stroke: GS.auf(B.ser(i), T), sw: 4, dl: 0.3 }, base));
        B.text(Object.assign({ id: 'medv:' + i, x: x + w + 10, y: ys(s.m), vAnchor: 'middle', text: GS.fmt(s.m, 1), size: lab, weight: 700, dl: 0.4 }, base));
        s.out.forEach((o, j) => B.circle(Object.assign({ id: 'out:' + i + ':' + j, cx: cx + ((j % 3) - 1) * 10, cy: ys(o), r: 6, fill: 'bg', stroke: B.ser(i), sw: 2, dl: 0.5, ef: 'einblenden' }, base)));
      });
    }
  });

  /* ================================================================ 14 Neigung */
  GS.modul({
    key: 'neigung', gruppe: 'vergleich', name: 'Vorher und Nachher als Steigungslinien', symbol: 'kennzahl',
    kurz: 'Veränderung zwischen zwei Zeitpunkten je Element.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'vorher', label: 'Vorher', typ: 'zahl' }, { k: 'nachher', label: 'Nachher', typ: 'zahl' }], pflicht: ['vorher', 'nachher'] },
    felder: [{ k: 'vorherText', typ: 'text', label: 'Bezeichnung vorher', std: 'Vorher' }, { k: 'nachherText', typ: 'text', label: 'Bezeichnung nachher', std: 'Nachher' }, F.einheit, F.dec, { k: 'hebe', typ: 'text', label: 'Element hervorheben', std: '' }, { k: 'mehrIstGut', typ: 'bool', label: 'Mehr ist besser', std: true }],
    plaene: [['std', 'Gemeinsamer Aufbau'], ['einzeln', 'Ein Element je Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Abdeckung mit phishing-resistenter Anmeldung steigt in allen Bereichen, am stärksten in der IT', untertitel: 'Anteil der Konten mit phishing-resistenter Anmeldung in %', quelle: 'Identitätsverzeichnis, Beispieldaten',
      felder: { vorherText: 'Januar 2026', nachherText: 'September 2026', einheit: '%', hebe: 'IT' },
      daten: { spalten: [{ k: 'name', label: 'Bereich', typ: 'text' }, { k: 'vorher', label: 'Januar', typ: 'zahl' }, { k: 'nachher', label: 'September', typ: 'zahl' }],
        zeilen: [['IT', 31, 92], ['Fondsmanagement', 22, 68], ['Vertrieb', 12, 51], ['Verwaltung', 18, 44], ['Personal', 9, 37]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), ein = D.einheit(B), gut = B.fb('mehrIstGut', true); let hebe = B.f('hebe', ''); if (!rows.length) return B.warnung('Keine Daten.');
      /* Differenz zweier Prozentwerte in Prozentpunkten */
      const einD = String(ein).trim() === '%' ? B.t('Pkt.') : ein;
      const it = rows.map((r) => ({ r, n: String(r.name), a: GS.num(r.vorher), b: GS.num(r.nachher) }));
      hebe = D.hebeTreffer(B, hebe, it.map((x) => x.n));
      const dec = D.dec(B, [].concat(...it.map((x) => [x.a, x.b])));
      const box = B.box, lab = B.fs('label'), txt = B.fs('text');
      const lw = GS.max(it.map((x) => GS.textW(x.n + '  ' + D.ztext(x.a, dec, ein), lab, 700, T))) + 30;
      const xa = box.x + Math.max(lw, box.w * 0.3), xb = box.x + box.w - Math.max(lw, box.w * 0.3);
      const top = box.y + txt * 2.2, bot = box.y + box.h - 10;
      const vals = [].concat(...it.map((x) => [x.a, x.b])); const ys = GS.lin(GS.min(vals), GS.max(vals), bot, top);
      B.text({ id: 'ha', x: xa, y: box.y, anchor: 'middle', text: B.f('vorherText', B.t('Vorher')), size: txt, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'hb', x: xb, y: box.y, anchor: 'middle', text: B.f('nachherText', B.t('Nachher')), size: txt, weight: 700, color: 'muted', st: 0, dim: false });
      B.line({ id: 'aa', x1: xa, y1: top - 10, x2: xa, y2: bot + 10, stroke: 'line', sw: 2, st: 0, dim: false, role: 'achse' });
      B.line({ id: 'ab', x1: xb, y1: top - 10, x2: xb, y2: bot + 10, stroke: 'line', sw: 2, st: 0, dim: false, role: 'achse' });
      const L = it.map((x) => ({ x, y: ys(x.a), h: lab * 1.3 })), R = it.map((x) => ({ x, y: ys(x.b), h: lab * 1.3 }));
      GS.entzerren(L, top, bot + 10); GS.entzerren(R, top, bot + 10);
      it.forEach((x, i) => {
        const up = x.b >= x.a, good = gut ? up : !up;
        const col = hebe ? (hebe === x.n ? T.c.primary : T.c.compare) : (good ? T.c.pos : T.c.neg);
        const st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, x.n);
        const strong = !hebe || hebe === x.n;
        const tip = GS.tip(x.n, [B.f('vorherText', B.t('Vorher')) + ': ' + D.ztext(x.a, dec, ein), B.f('nachherText', B.t('Nachher')) + ': ' + D.ztext(x.b, dec, ein), B.t('Veränderung: {v}', { v: D.ztext(x.b - x.a, dec, einD, true) })]);
        const base = { st, ord: i, grp: x.n, tip };
        B.line(Object.assign({ id: 'sl:' + x.n, x1: xa, y1: ys(x.a), x2: xb, y2: ys(x.b), stroke: col, sw: strong ? 5 : 3, ef: 'zeichnen', cap: 'round' }, base));
        B.circle(Object.assign({ id: 'pa:' + x.n, cx: xa, cy: ys(x.a), r: 8, fill: col, ef: 'wachsen', wvon: 0 }, base));
        B.circle(Object.assign({ id: 'pb:' + x.n, cx: xb, cy: ys(x.b), r: 8, fill: col, ef: 'wachsen', wvon: 0, dl: 0.7 }, base));
        const tc = strong ? GS.textFarbe(col, T) : T.c.muted;
        B.text(Object.assign({ id: 'la:' + x.n, x: xa - 16, y: L[i].y, vAnchor: 'middle', anchor: 'end', text: x.n + '  ' + D.ztext(x.a, dec, ein), size: lab, weight: strong && hebe ? 700 : 400, color: tc, bind: D.cellBind(x.r, B, 'name') }, base));
        B.text(Object.assign({ id: 'lb:' + x.n, x: xb + 16, y: R[i].y, vAnchor: 'middle', text: D.ztext(x.b, dec, ein) + '  ' + (up ? '▲' : '▼') + ' ' + D.ztext(x.b - x.a, dec, einD, true), size: lab, weight: strong && hebe ? 700 : 400, color: tc, dl: 0.75, ef: 'einblenden' }, base));
      });
    }
  });

  /* ================================================================ 15 Hantel */
  GS.modul({
    key: 'hantel', gruppe: 'vergleich', name: 'Abstand zweier Werte je Zeile (Hantel)', symbol: 'kennzahl',
    kurz: 'Abstand zwischen zwei Werten je Zeile, etwa Ist und Ziel.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'wert1', label: 'Wert 1', typ: 'zahl' }, { k: 'wert2', label: 'Wert 2', typ: 'zahl' }], pflicht: ['wert1', 'wert2'] },
    felder: [{ k: 'name1', typ: 'text', label: 'Bezeichnung Wert 1', std: 'Ist' }, { k: 'name2', typ: 'text', label: 'Bezeichnung Wert 2', std: 'Ziel' }, F.einheit, F.dec, { k: 'sortieren', typ: 'bool', label: 'Nach Abstand sortieren', std: true }],
    plaene: [['std', 'Wert 1, dann Wert 2'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Beim Wiederanlauf fehlen vor allem der Datenplattform noch 14 Stunden zum Ziel', untertitel: 'Gemessene Wiederanlaufzeit im Test gegen das Wiederanlaufziel (RTO) in Stunden', quelle: 'Wiederanlauftests 2026, Beispieldaten',
      felder: { name1: 'Ziel (RTO)', name2: 'Gemessen im Test', einheit: 'h' },
      daten: { spalten: [{ k: 'name', label: 'System', typ: 'text' }, { k: 'wert1', label: 'Ziel', typ: 'zahl' }, { k: 'wert2', label: 'Gemessen', typ: 'zahl' }],
        zeilen: [['Depotverwaltung', 4, 6], ['Handelssystem', 2, 2.5], ['Datenplattform', 8, 22], ['Kundenportal', 4, 9], ['E-Mail', 8, 7]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B); let it = B.zeilen().map((r) => ({ r, n: String(r.name), a: GS.num(r.wert1), b: GS.num(r.wert2) })); if (!it.length) return B.warnung('Keine Daten.');
      if (B.fb('sortieren', true)) it.sort((p, q) => Math.abs(q.b - q.a) - Math.abs(p.b - p.a));
      const n1 = B.f('name1', B.t('Wert 1')), n2 = B.f('name2', B.t('Wert 2')), c1 = T.series[0], c2 = T.series[1];
      B.legende([{ name: n1, color: c1, marker: 'kreis', grp: 'w1' }, { name: n2, color: c2, marker: 'kreis', grp: 'w2' }]);
      const dec = D.dec(B, [].concat(...it.map((x) => [x.a, x.b])));
      const box = B.box, txt = B.fs('text'), lab = B.fs('label');
      const labW = Math.min(box.w * 0.3, GS.max(it.map((x) => GS.textW(x.n, txt, 400, T))) + 30);
      const alleW = [].concat(...it.map((x) => [x.a, x.b])), xs = GS.lin(...GS.nice(Math.min(0, GS.min(alleW)), Math.max(0, GS.max(alleW)), 5), box.x + labW + 60, box.x + box.w - 80);
      const rowH = Math.min(96, box.h / it.length), y0 = box.y + (box.h - rowH * it.length) / 2;
      const s2 = B.plan === 'alles' ? 0 : 1; B.schritt(0, n1); B.schritt(1, n2);
      it.forEach((x, i) => {
        const cy = y0 + i * rowH + rowH / 2;
        const tip = GS.tip(x.n, [n1 + ': ' + D.ztext(x.a, dec, ein), n2 + ': ' + D.ztext(x.b, dec, ein), B.t('Abstand: {v}', { v: D.ztext(x.b - x.a, dec, ein, true) })]);
        B.text({ id: 'l:' + x.n, x: box.x, y: cy, vAnchor: 'middle', w: labW, text: x.n, size: txt, st: 0, ord: i, tip, maxLines: 2, bind: D.cellBind(x.r, B, 'name') });
        B.line({ id: 'tr:' + x.n, x1: box.x + labW + 20, y1: cy, x2: box.x + box.w, y2: cy, stroke: 'line', sw: 2, st: 0, dim: false, role: 'achse' });
        const xa = xs(x.a), xb = xs(x.b);
        B.rect({ id: 'bar:' + x.n, x: Math.min(xa, xb), y: cy - 5, w: Math.abs(xb - xa), h: 10, fill: 'lineStrong', st: s2, ord: i, ef: 'wachsen', ori: xb >= xa ? 'links' : 'rechts', tip });
        B.circle({ id: 'a:' + x.n, cx: xa, cy, r: 13, fill: c1, st: 0, ord: i, grp: 'w1', ef: 'wachsen', wvon: 0, tip });
        B.circle({ id: 'b:' + x.n, cx: xb, cy, r: 13, fill: c2, st: s2, ord: i, grp: 'w2', ef: 'wachsen', wvon: 0, dl: 0.4, tip });
        const left = xb >= xa;
        B.text({ id: 'av:' + x.n, x: left ? xa - 22 : xa + 22, y: cy, vAnchor: 'middle', anchor: left ? 'end' : 'start', text: D.ztext(x.a, dec, ein), size: lab, color: GS.textFarbe(c1, T), st: 0, ord: i, grp: 'w1' });
        B.text({ id: 'bv:' + x.n, x: left ? xb + 22 : xb - 22, y: cy, vAnchor: 'middle', anchor: left ? 'start' : 'end', text: D.ztext(x.b, dec, ein), size: lab, weight: 700, color: GS.textFarbe(c2, T), st: s2, ord: i, grp: 'w2', dl: 0.5 });
      });
    }
  });

  /* ================================================================ 16 Bullet */
  GS.modul({
    key: 'bullet', gruppe: 'vergleich', name: 'Ist gegen Ziel mit Bereichen (Bullet)', symbol: 'ziel',
    kurz: 'Kennzahl gegen Ziel vor Bewertungsbereichen, kompakt untereinander.',
    daten: { spalten: [{ k: 'kennzahl', label: 'Kennzahl', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'ziel', label: 'Ziel', typ: 'zahl' }, { k: 'schwach', label: 'Grenze schwach', typ: 'zahl' }, { k: 'gut', label: 'Grenze gut', typ: 'zahl' }, { k: 'max', label: 'Skalenende', typ: 'zahl' }, { k: 'einheit', label: 'Einheit', typ: 'text' }] },
    felder: [{ k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '' }],
    plaene: [['std', 'Bereiche, Ist, Ziel'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Vier von fünf Sicherheitskennzahlen erreichen den guten Bereich, die Schulungsquote noch nicht', untertitel: 'Kennzahlen Informationssicherheit, Stand September 2026', quelle: 'Kennzahlensystem, Beispieldaten',
      daten: { spalten: [{ k: 'kennzahl', label: 'Kennzahl', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'ziel', label: 'Ziel', typ: 'zahl' }, { k: 'schwach', label: 'Schwach bis', typ: 'zahl' }, { k: 'gut', label: 'Gut ab', typ: 'zahl' }, { k: 'max', label: 'Skala', typ: 'zahl' }, { k: 'einheit', label: 'Einheit', typ: 'text' }],
        zeilen: [['Patch-Quote kritisch', 94, 95, 80, 90, 100, '%'], ['MFA-Abdeckung', 97, 98, 85, 95, 100, '%'], ['Schulungsquote', 71, 90, 70, 85, 100, '%'], ['Backups getestet', 88, 90, 60, 80, 100, '%'], ['Privilegierte Konten im Tresor', 92, 100, 70, 90, 100, '%']] }
    },
    build(g, B) {
      const T = B.T, alle = B.zeilen(), rows = alle.filter((r) => !D.fehlt(r.ist));
      /* ohne Ist entfällt die Zeile, ohne Ziel die Zielmarke, ohne Bewertungsgrenzen die Bereiche; das Skalenende darf leer bleiben (dann aus den Werten) */
      B.luecke(alle.length - rows.length + D.zellen(rows, ['ziel', 'schwach', 'gut'])); if (!rows.length) return B.warnung('Keine Daten.');
      const bands = T.dark ? [T.c.line, T.c.flaeche, T.c.panel2] : [T.grau.g400, T.grau.g300, T.grau.g150];
      B.legende([{ name: B.t('Ist'), color: T.dark ? T.c.text : T.c.primaryDark }, { name: B.t('Ziel'), color: T.c.accent }, { name: B.t('schwach'), color: bands[0] }, { name: B.t('mittel'), color: bands[1] }, { name: B.t('gut'), color: bands[2], stroke: T.c.line }], { rechts: true });
      const box = B.box, txt = B.fs('text'), lab = B.fs('label');
      const labW = Math.min(box.w * 0.32, GS.max(rows.map((r) => GS.textW(String(r.kennzahl), txt, 700, T))) + 30);
      const rowH = Math.min(110, box.h / rows.length), y0 = box.y + (box.h - rowH * rows.length) / 2;
      const x0 = box.x + labW, valW = 150, x1 = box.x + box.w - valW;
      const s1 = 0, s2 = B.plan === 'alles' ? 0 : 1, s3 = B.plan === 'alles' ? 0 : 2; B.schritt(0, B.t('Bewertungsbereiche')); B.schritt(1, B.t('Ist-Werte')); B.schritt(2, B.t('Ziele'));
      rows.forEach((r, i) => {
        const cy = y0 + i * rowH + rowH / 2, ein = String(r.einheit || ''), mx = GS.num(r.max) || Math.max(GS.num(r.ist), GS.num(r.ziel), GS.num(r.gut)) * 1.1 || 1;
        const xs = GS.lin(0, mx, x0, x1), ist = GS.num(r.ist), ziel = GS.num(r.ziel), sch = GS.num(r.schwach), gut = GS.num(r.gut), mitZ = !D.fehlt(r.ziel), mitB = !D.fehlt(r.schwach) && !D.fehlt(r.gut);
        const dec = B.f('dec', '') === '' ? GS.decFor([ist, ziel]) : GS.num(B.f('dec'));
        const bh = rowH * 0.56, ok = !mitB || ist >= gut;
        const tip = GS.tip(r.kennzahl, [B.t('Ist: {v}', { v: D.ztext(ist, dec, ein) }), mitZ ? B.t('Ziel: {v}', { v: D.ztext(ziel, dec, ein) }) : null, !mitB ? null : B.t('Schwach bis {a}, gut ab {b}', { a: D.ztext(sch, dec, ein), b: D.ztext(gut, dec, ein) })]);
        B.text({ id: 'l:' + i, x: box.x, y: cy, vAnchor: 'middle', w: labW - 20, text: String(r.kennzahl), size: txt, weight: 700, st: s1, ord: i, maxLines: 2, tip, bind: D.cellBind(r, B, 'kennzahl') });
        if (mitB) [[0, sch], [sch, gut], [gut, mx]].forEach((b, j) => B.rect({ id: 'bd:' + i + ':' + j, x: xs(b[0]), y: cy - bh / 2, w: Math.max(0, xs(b[1]) - xs(b[0])), h: bh, fill: bands[j], st: s1, ord: i, ef: 'wachsen', ori: 'links', dim: false, tip }));
        B.rect({ id: 'ist:' + i, x: x0, y: cy - bh * 0.18, w: Math.max(0, xs(ist) - x0), h: bh * 0.36, fill: T.dark ? 'text' : 'primaryDark', st: s2, ord: i, ef: 'wachsen', ori: 'links', tip, bind: D.cellBind(r, B, 'ist') });
        if (mitZ) B.rect({ id: 'ziel:' + i, x: xs(ziel) - 3, y: cy - bh * 0.42, w: 6, h: bh * 0.84, fill: 'accent', st: s3, ord: i, ef: 'wachsen', ori: 'unten', tip, bind: D.cellBind(r, B, 'ziel') });
        B.text({ id: 'v:' + i, x: x1 + 20, y: cy - lab * 0.7, vAnchor: 'middle', text: D.ztext(ist, dec, ein), size: txt, weight: 700, color: ok ? 'text' : 'negText', st: s2, ord: i, dl: 0.4, ef: 'zaehlen', zahl: D.zahl(ist, dec, ein) });
        if (mitZ) B.text({ id: 'z:' + i, x: x1 + 20, y: cy + lab * 0.75, vAnchor: 'middle', text: B.t('Ziel {v}', { v: D.ztext(ziel, dec, ein) }), size: B.fs('klein'), color: 'muted', st: s3, ord: i, dl: 0.3 });
      });
    }
  });

  /* ================================================================ 17 Reifegradspinne */
  GS.modul({
    key: 'spinne', gruppe: 'vergleich', name: 'Reifegradspinne Ist und Soll', symbol: 'tiefe',
    kurz: 'Reifegrad je Dimension als Netz, Ist gegen Soll.',
    daten: { spalten: [{ k: 'dimension', label: 'Dimension', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'soll', label: 'Soll', typ: 'zahl' }] },
    felder: [{ k: 'max', typ: 'zahl', label: 'Skalenende', std: 5 }, { k: 'istText', typ: 'text', label: 'Bezeichnung Ist', std: 'Ist' }, { k: 'sollText', typ: 'text', label: 'Bezeichnung Soll', std: 'Soll' }],
    plaene: [['std', 'Netz, Ist, Soll'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die größte Lücke zum Zielbild liegt bei Erkennen und Wiederherstellen', untertitel: 'Reifegrad nach NIST CSF 2.0 je Funktion, Skala 0 bis 5', quelle: 'Reifegradbewertung 2026, Beispieldaten',
      felder: { istText: 'Ist 2026', sollText: 'Ziel 2028' },
      daten: { spalten: [{ k: 'dimension', label: 'Funktion', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'soll', label: 'Soll', typ: 'zahl' }],
        zeilen: [['Steuern', 3.2, 4], ['Identifizieren', 3.0, 4], ['Schützen', 3.4, 4], ['Erkennen', 2.3, 4], ['Reagieren', 2.8, 3.5], ['Wiederherstellen', 2.1, 3.5]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      B.luecke(D.zellen(rows, ['ist', 'soll'])); const z1 = (v) => (D.fehlt(v) ? '–' : GS.fmt(GS.num(v), 1));
      const mx = B.fn('max', 5) || 5, n = rows.length, box = B.box, lab = B.fs('label');
      const it = B.f('istText', B.t('Ist')), so = B.f('sollText', B.t('Soll'));
      B.legende([{ name: it, color: T.c.primary }, { name: so, color: T.c.accent, marker: 'linie', dash: 'dash' }], { rechts: true });
      const cx = box.x + box.w / 2, cy = B.box.y + B.box.h / 2;
      const lw = GS.max(rows.map((r) => GS.textW(String(r.dimension), lab, 700, T))) + 20;
      const R = Math.max(80, Math.min(B.box.h / 2 - lab * 2.6, (box.w / 2) - lw - 30));
      const ang = (i) => (i / n) * 360, P = (i, v) => { const a = (ang(i) - 90) * Math.PI / 180, r = R * v / mx; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
      const s2 = B.plan === 'alles' ? 0 : 1, s3 = B.plan === 'alles' ? 0 : 2; B.schritt(0, B.t('Dimensionen')); B.schritt(1, it); B.schritt(2, so);
      GS.range(Math.round(mx)).forEach((l) => B.poly({ id: 'ring:' + l, pts: rows.map((_, i) => P(i, l + 1)), closed: true, stroke: 'line', sw: 2, st: 0, dim: false, ef: 'einblenden', role: 'achse' }));
      rows.forEach((r, i) => {
        const p = P(i, mx);
        B.line({ id: 'sp:' + i, x1: cx, y1: cy, x2: p[0], y2: p[1], stroke: 'line', sw: 2, st: 0, dim: false, role: 'achse' });
        const a = (ang(i) - 90) * Math.PI / 180, lx = cx + (R + 18) * Math.cos(a), ly = cy + (R + 18) * Math.sin(a);
        const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : (Math.cos(a) > 0 ? 'start' : 'end');
        const yy = Math.sin(a) > 0.2 ? ly : (Math.sin(a) < -0.2 ? ly - lab * 2.4 : ly - lab * 1.2);
        const tip = GS.tip(r.dimension, [it + ': ' + z1(r.ist), so + ': ' + z1(r.soll), D.fehlt(r.ist) || D.fehlt(r.soll) ? null : B.t('Lücke: {v}', { v: GS.fmt(GS.num(r.soll) - GS.num(r.ist), 1) })]);
        B.text({ id: 'dl:' + i, x: lx, y: yy, anchor, text: String(r.dimension), size: lab, weight: 700, st: 0, ord: i, tip, bind: D.cellBind(r, B, 'dimension') });
        B.text({ id: 'dv:' + i, x: lx, y: yy + lab * 1.2, anchor, text: B.t('{a} von {b}', { a: z1(r.ist), b: z1(r.soll) }), size: B.fs('klein'), color: 'muted', st: s2, ord: i, dl: 0.5, tip });
      });
      GS.range(Math.round(mx) + 1).forEach((l) => { if (l > 0) B.text({ id: 'rl:' + l, x: cx + 6, y: cy - R * l / mx - B.fs('klein') * 1.2, text: String(l), size: B.fs('klein'), color: 'muted', st: 0, dim: false, role: 'achse' }); });
      const punkte = (k) => rows.map((r, i) => (D.fehlt(r[k]) ? null : P(i, GS.clamp(GS.num(r[k]), 0, mx)))), ip = punkte('ist'), sp = punkte('soll');
      /* mit Lücke: offener Linienzug, der hinter der Lücke beginnt, statt eines Netzes, das über die Dimension hinweg schließt */
      const netz = (o, pts) => { const l = pts.indexOf(null); if (l < 0) return B.poly(Object.assign(o, { pts, closed: true })); delete o.ankerX; delete o.ankerY; D.linienzug(B, Object.assign(o, { ef: 'aufdecken' }), pts.slice(l).concat(pts.slice(0, l))); };
      if (!ip.includes(null)) B.poly({ id: 'ist', pts: ip, closed: true, fill: GS.mix(T.c.primary, T.c.bg, 0.7), op: 0.9, st: s2, ef: 'wachsen', ori: 'mitte', wvon: 0, ankerX: cx, ankerY: cy, grp: 'ist' });
      netz({ id: 'istl', stroke: 'primary', sw: 4, st: s2, ef: 'wachsen', ori: 'mitte', wvon: 0, ankerX: cx, ankerY: cy, grp: 'ist' }, ip);
      ip.forEach((p, i) => p && B.circle({ id: 'ip:' + i, cx: p[0], cy: p[1], r: 7, fill: 'primary', st: s2, dl: 0.6, grp: 'ist', ef: 'wachsen', wvon: 0 }));
      netz({ id: 'soll', stroke: 'accent', sw: 4, dash: 'dash', st: s3, ef: 'aufdecken', grp: 'soll' }, sp);
    }
  });

  /* ================================================================ 18 Kleine Vielfache */
  GS.modul({
    key: 'vielfache', gruppe: 'zahlen', name: 'Viele kleine Diagramme im Vergleich', symbol: 'plattform',
    kurz: 'Gleich aufgebaute Kleindiagramme je Gruppe für den direkten Vergleich.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'x', label: 'Zeitpunkt', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'art', typ: 'auswahl', label: 'Darstellung', std: 'linie', opt: [['linie', 'Linie'], ['saeulen', 'Säulen']] }, { k: 'gemeinsam', typ: 'bool', label: 'Gemeinsame Skala', std: true }],
    plaene: [['std', 'Gemeinsamer Aufbau'], ['einzeln', 'Je Gruppe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: (() => {
      const G = [['Endgeräte', 40, -3], ['Identität', 28, 2.5], ['Cloud', 12, 4], ['Netz', 22, -1.2], ['E-Mail', 35, -2.4], ['Anwendungen', 18, 1.5]]; const M = ['Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep']; const z = [];
      G.forEach((gg) => M.forEach((m, i) => z.push([gg[0], m, Math.max(1, Math.round(gg[1] + gg[2] * i + (i % 2 ? 1.5 : -1)))])));
      return { titel: 'Erkennungsregeln für Cloud und Identität schlagen deutlich häufiger an', untertitel: 'Bestätigte Treffer je Erkennungsbereich und Monat', quelle: 'SOC, Beispieldaten', daten: { spalten: [{ k: 'gruppe', label: 'Bereich', typ: 'text' }, { k: 'x', label: 'Monat', typ: 'text' }, { k: 'wert', label: 'Treffer', typ: 'zahl' }], zeilen: z } };
    })(),
    build(g, B) {
      const T = B.T, rows = B.zeilen(), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      const grp = Array.from(new Set(rows.map((r) => String(r.gruppe)))), xs = Array.from(new Set(B.zeilen({ pflicht: [] }).map((r) => String(r.x)))); /* Zeitpunkte ohne Wert behalten ihren Platz */
      const n = grp.length, box = B.box, lab = B.fs('label'), txt = B.fs('text');
      const cols = Math.min(n, Math.max(1, Math.round(Math.sqrt(n * box.w / box.h / 1.3)))), rowsN = Math.ceil(n / cols);
      const gx = 40, gy = 30, pw = (box.w - gx * (cols - 1)) / cols, ph = (box.h - gy * (rowsN - 1)) / rowsN;
      const vAll = rows.map((r) => GS.num(r.wert)), dec = D.dec(B, vAll), common = B.fb('gemeinsam', true), art = B.f('art', 'linie');
      grp.forEach((gname, gi) => {
        const c = gi % cols, rr = Math.floor(gi / cols), x = box.x + c * (pw + gx), y = box.y + rr * (ph + gy);
        const st = B.plan === 'einzeln' ? gi + 1 : 0; if (B.plan === 'einzeln') B.schritt(gi + 1, gname);
        const vals = xs.map((xx) => { const r = rows.find((q) => String(q.gruppe) === gname && String(q.x) === xx); return r ? GS.num(r.wert) : null; });
        const hi = common ? GS.max(vAll) : GS.max(vals.filter((v) => v != null)), lo = Math.min(0, common ? GS.min(vAll) : GS.min(vals.filter((v) => v != null)));
        const last = vals.filter((v) => v != null).pop();
        const base = { st, ord: gi, grp: gname, kat: gname };
        B.rect(Object.assign({ id: 'pf:' + gname, x, y, w: pw, h: ph, fill: 'panel3', rx: 4, dim: true }, base));
        B.text(Object.assign({ id: 'pt:' + gname, x: x + 18, y: y + 14, w: pw - 36 - 120, text: gname, size: txt, weight: 700, maxLines: 1 }, base));
        if (last != null) B.text(Object.assign({ id: 'pv:' + gname, x: x + pw - 18, y: y + 14, anchor: 'end', text: D.ztext(last, dec, ein), size: txt, weight: 700, color: 'title', ef: 'zaehlen', zahl: D.zahl(last, dec, ein) }, base));
        const ix0 = x + 22, ix1 = x + pw - 22, iy0 = y + txt * 2.2, iy1 = y + ph - lab * 1.8;
        const ys = GS.lin(lo, hi || 1, iy1, iy0), xp = (i) => (xs.length === 1 ? (ix0 + ix1) / 2 : ix0 + i * (ix1 - ix0) / (xs.length - 1));
        B.text(Object.assign({ id: 'px0:' + gname, x: ix0, y: iy1 + 8, text: xs[0], size: B.fs('klein'), color: 'muted' }, base));
        B.text(Object.assign({ id: 'px1:' + gname, x: ix1, y: iy1 + 8, anchor: 'end', text: xs[xs.length - 1], size: B.fs('klein'), color: 'muted' }, base));
        B.line(Object.assign({ id: 'pb:' + gname, x1: ix0, y1: ys(Math.max(lo, 0)), x2: ix1, y2: ys(Math.max(lo, 0)), stroke: 'line', sw: 2, role: 'achse' }, base));
        if (art === 'saeulen') {
          const bd = GS.band(xs.length, ix0, ix1, 0.3);
          vals.forEach((v, i) => { if (v == null) return; B.rect(Object.assign({ id: 'pc:' + gname + ':' + i, x: bd.pos(i), y: ys(Math.max(0, v)), w: bd.bw, h: Math.abs(ys(v) - ys(0)), fill: i === vals.length - 1 ? 'primary' : GS.mix(T.c.primary, T.c.bg, 0.5), ef: 'wachsen', ori: 'unten', tip: GS.tip(gname + '  ·  ' + xs[i], [D.ztext(v, dec, ein)]) }, base)); });
        } else {
          const zug = vals.map((v, i) => (v == null ? null : [xp(i), ys(v)])), pts = zug.filter(Boolean);
          D.linienzug(B, Object.assign({ id: 'pl:' + gname, stroke: 'primary', sw: 4, ef: 'zeichnen', cap: 'round' }, base), zug);
          if (pts.length) B.circle(Object.assign({ id: 'pd:' + gname, cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 7, fill: 'primary', dl: 0.8, ef: 'wachsen', wvon: 0 }, base));
          vals.forEach((v, i) => { if (v != null) B.circle(Object.assign({ id: 'ph:' + gname + ':' + i, cx: xp(i), cy: ys(v), r: 14, hit: true, tip: GS.tip(gname + '  ·  ' + xs[i], [D.ztext(v, dec, ein)]) }, base)); });
        }
      });
    }
  });

  /* ================================================================ 19 Log-Skala */
  GS.modul({
    key: 'logskala', gruppe: 'zahlen', name: 'Größenordnungen auf Log-Skala', symbol: 'tiefe',
    kurz: 'Werte über viele Zehnerpotenzen auf einer gemeinsamen Achse einordnen.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }], pflicht: ['wert'] },
    felder: [F.einheit, { k: 'achsTitel', typ: 'text', label: 'Achsentitel', std: '' }],
    plaene: [['einzeln', 'Je Wert ein Schritt, aufsteigend'], ['std', 'Gemeinsamer Aufbau'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwischen einem Phishing-Klick und einem Großausfall liegen fünf Zehnerpotenzen Schaden', untertitel: 'Typischer Schaden je Ereignis in Euro, logarithmische Skala', quelle: 'Schadenfälle und Branchenstudien, Beispieldaten', felder: { einheit: 'Euro', achsTitel: 'Schaden je Ereignis in Euro' },
      daten: { spalten: [{ k: 'name', label: 'Ereignis', typ: 'text' }, { k: 'wert', label: 'Schaden', typ: 'zahl' }, { k: 'gruppe', label: 'Art', typ: 'text' }],
        zeilen: [['Gemeldeter Phishing-Klick', 800, 'Häufig'], ['Kompromittiertes Postfach', 18000, 'Häufig'], ['Betrug durch Chef-Masche', 240000, 'Selten'], ['Ransomware an einem Standort', 2600000, 'Selten'], ['Großausfall Kernsystem', 41000000, 'Sehr selten']] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B); const alle = B.zeilen(), rows = alle.filter((r) => GS.num(r.wert) > 0).map((r) => ({ r, n: String(r.name), v: GS.num(r.wert), gname: String(r.gruppe || '') })).sort((a, b) => a.v - b.v), weg = alle.length - rows.length;
      if (weg) B.warnung(weg === 1 ? 'Ein Wert ist ausgelassen: Eine logarithmische Skala braucht Werte über null.' : '{n} Werte sind ausgelassen: Eine logarithmische Skala braucht Werte über null.', { n: GS.fmt(weg, 0) });
      if (!rows.length) return B.warnung('Keine Daten.');
      const grp = Array.from(new Set(rows.map((x) => x.gname))).filter(Boolean);
      if (grp.length > 1) B.legende(grp.map((gname, i) => ({ name: gname, color: B.ser(i), marker: 'kreis', grp: gname })));
      const lo = Math.pow(10, Math.floor(Math.log10(GS.min(rows.map((x) => x.v))))), hi = Math.max(lo * 10, Math.pow(10, Math.ceil(Math.log10(GS.max(rows.map((x) => x.v))))));
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const ay = box.y + box.h * 0.56, xs = GS.logS(lo, hi, box.x + 30, box.x + box.w - 30);
      B.line({ id: 'achse', x1: box.x, y1: ay, x2: box.x + box.w, y2: ay, stroke: 'achse', sw: 3, st: 0, dim: false, role: 'achse' });
      for (let p = Math.log10(lo); p <= Math.log10(hi) + 1e-9; p++) {
        const v = Math.pow(10, p), x = xs(v);
        B.line({ id: 'dek:' + p, x1: x, y1: ay - 10, x2: x, y2: ay + 10, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
        B.text({ id: 'dekt:' + p, x, y: ay + 16, anchor: 'middle', text: v >= 1e6 ? B.t('{v} Mio.', { v: GS.fmt(v / 1e6) }) : GS.fmt(v), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' });
      }
      if (B.f('achsTitel', '')) GS.achsTitel(B, B.f('achsTitel'), box.x + box.w, ay + 16 + sm * 1.5, { anchor: 'end' });
      const levels = []; const lvH = lab * 2.7;
      rows.forEach((x, i) => {
        const px = xs(x.v), tw = Math.max(GS.textW(x.n, lab, 700, T), GS.textW(GS.mitEinheit(GS.fmt(x.v), ein), lab, 400, T)) + 16;
        const up = i % 2 === 0; let lvl = 0;
        while (levels.some((l) => l.up === up && l.lvl === lvl && !(px - 8 > l.x1 || px + tw < l.x0))) lvl++;
        let lx = px - 8; if (lx + tw > box.x + box.w) lx = box.x + box.w - tw;
        levels.push({ up, lvl, x0: lx, x1: lx + tw });
        const col = grp.length ? B.ser(grp.indexOf(x.gname)) : T.c.primary;
        const st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, x.n);
        const ly = up ? ay - 40 - lvl * lvH - lab * 2.4 : ay + 40 + sm * 2 + lvl * lvH;
        const base = { st, ord: i, grp: x.gname, tip: GS.tip(x.n, [GS.mitEinheit(GS.fmt(x.v), ein)]) };
        B.line(Object.assign({ id: 'st:' + i, x1: px, y1: ay, x2: px, y2: up ? ly + lab * 2.4 : ly, stroke: col, sw: 2, ef: 'zeichnen' }, base));
        B.circle(Object.assign({ id: 'pt:' + i, cx: px, cy: ay, r: 11, fill: col, stroke: 'bg', sw: 3, ef: 'wachsen', wvon: 0 }, base));
        B.text(Object.assign({ id: 'n:' + i, x: lx + 8, y: ly, text: x.n, size: lab, weight: 700, dl: 0.4, bind: D.cellBind(x.r, B, 'name') }, base));
        B.text(Object.assign({ id: 'v:' + i, x: lx + 8, y: ly + lab * 1.2, text: GS.mitEinheit(GS.fmt(x.v), ein), size: lab, color: 'muted', dl: 0.45 }, base));
      });
    }
  });

  /* ================================================================ 20 Verlustverteilung */
  GS.modul({
    key: 'verlust', gruppe: 'verteilung', name: 'Verlustverteilung mit und ohne Maßnahme', symbol: 'risiko',
    kurz: 'Überschreitungskurve (Loss Exceedance) zweier Szenarien gegen den Risikoappetit.',
    felder: [{ k: 'medOhne', typ: 'zahl', label: 'Median ohne Maßnahme', std: 4 }, { k: 'p90Ohne', typ: 'zahl', label: '90. Perzentil ohne Maßnahme', std: 18 },
      { k: 'medMit', typ: 'zahl', label: 'Median mit Maßnahme', std: 1.6 }, { k: 'p90Mit', typ: 'zahl', label: '90. Perzentil mit Maßnahme', std: 6 },
      { k: 'appetit', typ: 'zahl', label: 'Risikoappetit (Verlustgrenze)', std: 10 }, { k: 'einheit', typ: 'text', label: 'Einheit', std: 'Mio. Euro' },
      { k: 'ohneText', typ: 'text', label: 'Bezeichnung ohne', std: 'Ohne Maßnahme' }, { k: 'mitText', typ: 'text', label: 'Bezeichnung mit', std: 'Mit Maßnahme' }],
    plaene: [['std', 'Ohne, mit, dann Appetit'], ['alles', 'Alles auf einmal']],
    beispiel: { titel: 'Mit der Maßnahme sinkt die Wahrscheinlichkeit, den Risikoappetit zu überschreiten, von 22 % auf 4 %', untertitel: 'Wahrscheinlichkeit, dass der Jahresverlust einen Betrag überschreitet', quelle: 'Monte-Carlo-Simulation nach FAIR, Beispielwerte', felder: {} },
    build(g, B) {
      const T = B.T, ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein');
      const sc = [{ k: 'ohne', med: B.fn('medOhne', 4), p90: B.fn('p90Ohne', 18), name: B.f('ohneText', B.t('Ohne Maßnahme')), col: T.c.neg }, { k: 'mit', med: B.fn('medMit', 1.6), p90: B.fn('p90Mit', 6), name: B.f('mitText', B.t('Mit Maßnahme')), col: T.c.primary }];
      sc.forEach((s) => { s.mu = Math.log(Math.max(1e-9, s.med)); s.sg = Math.max(0.05, (Math.log(Math.max(s.med * 1.0001, s.p90)) - s.mu) / 1.2816); s.ex = (x) => (x <= 0 ? 1 : 1 - D.normCdf((Math.log(x) - s.mu) / s.sg)); });
      const ap = B.fn('appetit', 10);
      B.legende(sc.map((s) => ({ name: s.name, color: s.col, marker: 'linie', grp: s.k })));
      const box = B.box;
      const xmax = GS.nice(0, Math.max(ap * 1.6, Math.exp(sc[0].mu + 2.0 * sc[0].sg)), 6)[1];
      const tickW = GS.textW('100 %', sm, 400, T) + 24;
      const x0 = box.x + tickW, x1 = box.x + box.w - 20, top = box.y + sm * 2, bot = box.y + box.h - sm * 3.6;
      const xs = GS.lin(0, xmax, x0, x1), ys = GS.lin(0, 1, bot, top);
      GS.wertAchse(B, ys, x0 - 8, [0, 0.25, 0.5, 0.75, 1], { fmt: (t) => D.pz(t * 100) });
      GS.xWertAchse(B, xs, bot + 8, GS.ticks(0, xmax, 6), {});
      B.line({ id: 'ax', role: 'achse', x1: x0 - 8, y1: bot + 8, x2: x1, y2: bot + 8, stroke: 'achse', sw: 2, st: 0, dim: false });
      GS.achsTitel(B, B.t('Wahrscheinlichkeit der Überschreitung'), box.x, box.y);
      GS.achsTitel(B, B.t('Jahresverlust in {e}', { e: ein }), x1, box.y + box.h - sm * 1.3, { anchor: 'end', id: 'xtitel' });
      const N = 90, ptsOf = (s) => GS.range(N + 1).map((i) => { const x = xmax * i / N; return [xs(x), ys(s.ex(x))]; });
      const st = (i) => (B.plan === 'alles' ? 0 : i);
      B.schritt(0, sc[0].name); B.schritt(1, sc[1].name); B.schritt(2, B.t('Risikoappetit'));
      const pa = ptsOf(sc[0]), pb = ptsOf(sc[1]);
      B.poly({ id: 'diff', pts: pa.concat(pb.slice().reverse()), fill: GS.mix(T.c.primary, T.c.bg, 0.85), st: st(1), ef: 'aufdecken', dl: 0.6, dim: true, tip: GS.tip(B.t('Risikominderung'), [B.t('Fläche zwischen den Kurven')]) });
      sc.forEach((s, i) => B.poly({ id: 'lec:' + s.k, pts: i ? pb : pa, stroke: s.col, sw: 5, st: st(i), grp: s.k, ef: 'zeichnen', cap: 'round', tip: GS.tip(s.name, [B.t('Median: {v}', { v: GS.mitEinheit(GS.fmt(s.med, 1), ein) }), B.t('90. Perzentil: {v}', { v: GS.mitEinheit(GS.fmt(s.p90, 1), ein) })]) }));
      const xa = xs(ap);
      B.line({ id: 'appetit', x1: xa, y1: bot + 8, x2: xa, y2: top - 4, stroke: 'text', sw: 3, dash: 'dash', st: st(2), ef: 'aufdecken', ori: 'unten', role: 'referenz' });
      B.text({ id: 'appetit:t', x: xa + 10, y: top - 4, text: B.t('Risikoappetit {v}', { v: GS.mitEinheit(GS.fmt(ap, 1), ein) }), size: lab, weight: 700, st: st(2), dl: 0.4 });
      const lbl = sc.map((s) => ({ s, y: ys(s.ex(ap)), h: lab * 1.5 })); GS.entzerren(lbl, top + lab * 2, bot - lab);
      sc.forEach((s, i) => {
        const p = s.ex(ap), y = ys(p);
        B.circle({ id: 'sp:' + s.k, cx: xa, cy: y, r: 10, fill: s.col, stroke: 'bg', sw: 3, st: st(2), dl: 0.6 + i * 0.2, ef: 'wachsen', wvon: 0, grp: s.k });
        B.text({ id: 'spt:' + s.k, x: xa + 18, y: lbl[i].y, vAnchor: 'middle', text: s.name + ': ' + D.pz(p * 100, 0), size: lab, weight: 700, color: GS.textFarbe(s.col, T), st: st(2), dl: 0.7 + i * 0.2, grp: s.k, ef: 'zaehlen', zahl: { wert: p * 100, dec: 0, praefix: s.name + ': ', suffix: GS.einheitSuffix('%') } });
      });
    }
  });
})();
