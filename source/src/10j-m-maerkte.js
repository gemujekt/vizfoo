/* vizfoo · Module: Märkte und Renditen (2)
   Kursverlauf mit Kerzen und gleitenden Durchschnitten (Candlestick), Abweichung von der Normalverteilung (Q-Q-Diagramm).
   Beide rechnen aus den Rohdaten eine eigene Auswertung: Veränderung, Schwankung, größte Bewegungen, Kreuzungen der Durchschnitte;
   Schiefe, Kurtosis, Jarque-Bera, Ränder jenseits von zwei und drei Standardabweichungen, punktweises Band aus Ordnungsstatistiken. */
'use strict';

(() => {
  const D = GS.D;
  const leer = (v) => v === '' || v == null;
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  const pz = (f, d) => GS.mitEinheit(GS.fmt(f * 100, d == null ? 1 : d), '%');
  const pzS = (f, d) => GS.mitEinheit(GS.fmtS(f * 100, d == null ? 1 : d), '%');
  const F = {
    einheit: (h) => ({ k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: h }),
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  const spLabel = (B, k, std) => { const s = B.spalten().find((x) => x.k === k); return (s && s.label) || std; };

  /* ---------------------------------------------------------------- Datum */
  const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  /* 31.12.2026, 2026-12-31 oder 12/31/2026 (englisch; steht der Tag vorn, wird er erkannt, wenn er über 12 liegt) */
  const datum = (s) => {
    const t = String(s == null ? '' : s).trim(); let m, j, mo, d;
    if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(t))) { d = +m[1]; mo = +m[2]; j = +m[3]; }
    else if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))) { j = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) { if (+m[1] > 12) { d = +m[1]; mo = +m[2]; } else { mo = +m[1]; d = +m[2]; } j = +m[3]; }
    else return null;
    return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? { j, m: mo - 1, t: d } : null;
  };
  const zwei = (x) => (x < 10 ? '0' : '') + x;

  /* ---------------------------------------------------------------- Kernsatz oben: große Zahl, daneben der Satz (verkleinert die Inhaltsfläche);
     auf schmalen Flächen steht der Satz unter der Zahl */
  const kopf = (B, o) => {
    const T = B.T, box = B.box, big = B.fs(GS.FS.zahl), lab = B.fs('label'), base = { st: o.st || 0, dim: false }, schmal = o.modus !== 'kurz' && box.w < 1000;
    const zw = schmal ? 0 : GS.textW(o.zahlText, big, 700, T) + 30, tw = box.w - zw, zh = Math.round(big * 1.22);
    const ml = o.ml || (schmal ? 6 : o.modus === 'kurz' ? 2 : 3), text = o.texte ? (o.texte.find((t) => B.mass(t, lab, 400, tw).lines <= ml) || o.texte[o.texte.length - 1]) : o.text;
    const txH = Math.ceil(B.mass(text, lab, 400, tw).h) + 6, th = schmal ? zh + 6 + txH : Math.max(zh, txH);
    B.text(Object.assign({ id: 'kern:z', x: box.x, y: schmal ? box.y : box.y + (th - zh) / 2, text: o.zahlText, size: big, weight: 700, color: o.farbe || 'title', ord: 0, ef: o.zahl ? 'zaehlen' : 'einblenden', zahl: o.zahl, maxLines: 1, tip: o.tip }, base));
    B.text(Object.assign({ id: 'kern:t', x: box.x + zw, y: schmal ? box.y + zh + 6 : box.y, w: tw, h: schmal ? txH : th, va: 'middle', text, size: lab, color: 'text', ord: 1, ef: 'einblenden', dl: 0.25, maxLines: ml }, base));
    B.line({ id: 'kern:l', role: 'achse', x1: box.x, y1: box.y + th + 14, x2: box.x + box.w, y2: box.y + th + 14, stroke: 'line', sw: 1, ef: 'einblenden', st: 0, dim: false });
    const used = th + 36; B.box = { x: box.x, y: box.y + used, w: box.w, h: box.h - used };
  };
  /* Kennzahl: Bezeichnung, darunter Wert und Zusatz (in einer Zeile, wenn Platz ist, sonst darunter) */
  const kennzahlMass = (B, it, w) => {
    const sm = B.fs('klein'), lab = B.fs('label'), T = B.T, vL = Math.min(2, B.mass(it.wert, lab, 700, w).lines);
    const inline = !!it.zusatz && vL === 1 && GS.textW(it.wert, lab, 700, T) + 10 + GS.textW(it.zusatz, sm, 400, T) <= w;
    const zL = it.zusatz && !inline ? Math.min(2, B.mass(it.zusatz, sm, 400, w).lines) : 0;
    return { vL, zL, inline, h: Math.ceil(sm * 1.25 + vL * lab * 1.2 + zL * sm * 1.2 + 16) };
  };
  const kennzahl = (B, it, x, y, w, base, i) => {
    const sm = B.fs('klein'), lab = B.fs('label'), T = B.T, m = it.mass || kennzahlMass(B, it, w);
    B.text(Object.assign({ id: 'kz:' + it.id + ':l', x, y, w, text: it.label, size: sm, color: 'muted', maxLines: 1, ord: i, ef: 'einblenden' }, base));
    const vy = y + sm * 1.25, vw = m.vL === 1 ? Math.min(w, GS.textW(it.wert, lab, 700, T) + 2) : w;
    B.text(Object.assign({ id: 'kz:' + it.id, x, y: vy, w: vw, text: it.wert, size: lab, weight: 700, color: it.farbe || 'text', maxLines: 2, ord: i, ef: 'einblenden', bind: it.bind, tip: it.tip }, base));
    if (it.zusatz) {
      if (m.inline) B.text(Object.assign({ id: 'kz:' + it.id + ':z', x: x + vw + 10, y: vy + (lab - sm) * 0.7, w: w - vw - 10, text: it.zusatz, size: sm, color: 'muted', maxLines: 1, ord: i, ef: 'einblenden' }, base));
      else B.text(Object.assign({ id: 'kz:' + it.id + ':z', x, y: vy + m.vL * lab * 1.2, w, text: it.zusatz, size: sm, color: 'muted', maxLines: 2, ord: i, ef: 'einblenden' }, base));
    }
  };
  /* Warnung mit Einzahl und Mehrzahl */
  const warnN = (B, n, eins, mehr, p) => B.warnung(n === 1 ? eins : mehr, Object.assign({ n }, p || {}));

  /* ================================================================ 237 Kursverlauf mit Kerzen und gleitenden Durchschnitten (Candlestick) */
  const KZ = [
    ['02.01.2026', 96.4, 96.61, 95.39, 95.59, 154], ['05.01.2026', 95.26, 97.2, 94.69, 96.83, 260], ['06.01.2026', 97.09, 97.69, 96.72, 97.46, 121], ['07.01.2026', 97.43, 97.75, 97, 97.5, 188],
    ['08.01.2026', 97.4, 97.79, 97.28, 97.58, 154], ['09.01.2026', 97.51, 98.31, 97.2, 97.32, 182], ['12.01.2026', 97.14, 98.14, 96.39, 97.33, 162], ['13.01.2026', 97.39, 97.94, 95.13, 95.42, 280],
    ['14.01.2026', 95.62, 95.92, 95.1, 95.47, 160], ['15.01.2026', 95.12, 95.72, 94.66, 94.85, 206], ['16.01.2026', 94.94, 96.03, 94.53, 95.33, 183], ['19.01.2026', 95.16, 95.63, 93.61, 94.25, 163],
    ['20.01.2026', 94.15, 94.46, 92.43, 93.26, 216], ['21.01.2026', 93.51, 94.25, 90.74, 91.55, 269], ['22.01.2026', 91.52, 92.37, 90.85, 91.91, 137], ['23.01.2026', 92.03, 92.43, 89.03, 89.32, 292],
    ['26.01.2026', 89.14, 89.24, 88.34, 88.92, 178], ['27.01.2026', 88.86, 90.51, 88.64, 89.62, 237], ['28.01.2026', 89.63, 90.07, 89.51, 89.79, 161], ['29.01.2026', 89.91, 90.55, 88.32, 88.67, 219],
    ['30.01.2026', 88.87, 89.32, 87.18, 87.57, 233], ['02.02.2026', 87.38, 87.6, 86.7, 87.39, 153], ['03.02.2026', 87.43, 87.67, 86.55, 86.69, 225], ['04.02.2026', 86.75, 87.33, 86.02, 86.37, 194],
    ['05.02.2026', 86.22, 86.53, 85.49, 85.95, 164], ['06.02.2026', 86.24, 86.49, 84.98, 85.08, 208], ['09.02.2026', 84.71, 85.79, 84.39, 85.58, 194], ['10.02.2026', 85.77, 86.23, 84.67, 84.76, 162],
    ['11.02.2026', 85, 85.69, 84.76, 85.41, 150], ['12.02.2026', 85.41, 85.82, 85.02, 85.19, 135], ['13.02.2026', 85.23, 85.48, 84.95, 85.26, 138], ['16.02.2026', 85.38, 86.01, 84.44, 84.57, 170],
    ['17.02.2026', 84.87, 85.41, 84.53, 84.92, 167], ['18.02.2026', 84.89, 85.21, 84.34, 84.56, 201], ['19.02.2026', 84.2, 84.36, 83.78, 83.88, 230], ['20.02.2026', 83.9, 84.18, 83.26, 83.9, 112],
    ['23.02.2026', 83.84, 85.46, 83.65, 85.01, 244], ['24.02.2026', 84.98, 86.33, 84.52, 85.63, 161], ['25.02.2026', 85.55, 86.44, 85.38, 86.2, 182], ['26.02.2026', 85.99, 86.43, 85.45, 85.99, 130],
    ['27.02.2026', 85.64, 85.85, 82.69, 83.05, 320], ['02.03.2026', 83.34, 83.74, 82.48, 83.22, 196], ['03.03.2026', 83.39, 83.63, 82.8, 83.51, 183], ['04.03.2026', 83.51, 83.7, 82.84, 83.32, 200],
    ['05.03.2026', 83.32, 83.46, 82.42, 82.66, 200], ['06.03.2026', 82.77, 83.13, 82.02, 82.69, 143], ['09.03.2026', 83.1, 83.29, 82.06, 82.46, 171], ['10.03.2026', 82.4, 83.19, 82.05, 83.1, 187],
    ['11.03.2026', 82.92, 83.91, 82.77, 83.6, 168], ['12.03.2026', 83.3, 83.63, 82.67, 83.42, 163], ['13.03.2026', 83.21, 83.76, 82.61, 82.81, 172], ['16.03.2026', 82.55, 82.65, 81.2, 81.91, 270],
    ['17.03.2026', 82.32, 82.56, 81.34, 81.79, 174], ['18.03.2026', 82.1, 83.13, 80.67, 81.05, 206], ['19.03.2026', 80.64, 80.81, 79.73, 79.85, 259], ['20.03.2026', 79.85, 80, 78.88, 79.79, 179],
    ['23.03.2026', 79.76, 80.93, 79.67, 80.64, 170], ['24.03.2026', 80.64, 81.11, 80.11, 80.32, 237], ['25.03.2026', 80.06, 81.23, 79.82, 81.04, 219], ['26.03.2026', 81.17, 81.67, 80.12, 80.5, 250],
    ['27.03.2026', 80.4, 82.21, 79.29, 81.56, 305], ['30.03.2026', 81.34, 82.36, 80.87, 82.11, 193], ['31.03.2026', 82.02, 82.93, 81.25, 81.8, 243], ['01.04.2026', 81.76, 84.55, 81.63, 84.39, 369],
    ['02.04.2026', 84.37, 87.29, 83.87, 86.17, 320], ['07.04.2026', 86.05, 87.28, 85.68, 86.11, 187], ['08.04.2026', 85.83, 86.33, 84.69, 85.29, 207], ['09.04.2026', 85.19, 86.68, 84.74, 85.92, 267],
    ['10.04.2026', 85.8, 86.02, 85.24, 85.56, 217], ['13.04.2026', 85.62, 86.21, 85.48, 85.87, 184], ['14.04.2026', 86.24, 86.42, 84.62, 85.1, 201], ['15.04.2026', 85.31, 85.42, 83.6, 84.15, 235],
    ['16.04.2026', 84.21, 86.71, 83.76, 86.25, 260], ['17.04.2026', 86.21, 87.21, 85.81, 86.25, 137], ['20.04.2026', 86.06, 86.18, 84.69, 85.05, 193], ['21.04.2026', 85.08, 85.88, 84.53, 85.6, 198],
    ['22.04.2026', 85.64, 87.79, 85.13, 87.45, 261], ['23.04.2026', 87.42, 88.1, 86.91, 87.89, 143], ['24.04.2026', 88.09, 88.31, 87.38, 88.15, 165], ['27.04.2026', 87.88, 89.36, 87.74, 89.08, 197],
    ['28.04.2026', 89.37, 90.05, 89, 89.11, 141], ['29.04.2026', 89.1, 89.48, 87.68, 88.63, 154], ['30.04.2026', 88.73, 89.85, 88.37, 89.49, 221], ['04.05.2026', 90.08, 91.97, 89.53, 91.83, 273],
    ['05.05.2026', 91.85, 92.3, 91.51, 91.92, 167], ['06.05.2026', 91.99, 92.63, 91.55, 92.29, 135], ['07.05.2026', 92.49, 92.84, 91.32, 92.49, 142], ['08.05.2026', 91.91, 92.34, 91.26, 92, 95],
    ['11.05.2026', 91.95, 92.57, 90.35, 91.04, 227], ['12.05.2026', 91.2, 92.11, 89.77, 91.31, 183], ['13.05.2026', 91.57, 91.68, 89.86, 90.51, 200], ['14.05.2026', 90.71, 90.96, 90.52, 90.69, 182],
    ['15.05.2026', 90.86, 92.53, 90.36, 92.19, 265], ['18.05.2026', 92.23, 92.76, 91.89, 92.66, 202], ['19.05.2026', 92.63, 92.75, 90.95, 91.58, 245], ['20.05.2026', 91.32, 92.28, 91.05, 92.06, 181],
    ['21.05.2026', 92.39, 93.14, 91.47, 91.59, 147], ['22.05.2026', 91.43, 91.76, 90.73, 90.88, 186], ['25.05.2026', 90.97, 91.83, 89.36, 89.88, 199], ['26.05.2026', 90.09, 90.95, 89.83, 90.75, 249],
    ['27.05.2026', 90.84, 91.63, 90.45, 91.38, 165], ['28.05.2026', 91.18, 91.71, 91.03, 91.21, 142], ['29.05.2026', 91.21, 91.57, 88.89, 89.72, 218], ['01.06.2026', 89.81, 90.57, 89.36, 89.88, 117],
    ['02.06.2026', 89.78, 90.23, 89.49, 89.64, 185], ['03.06.2026', 89.61, 90.8, 89.1, 90.52, 229], ['04.06.2026', 90.54, 91.49, 90.34, 91.11, 180], ['05.06.2026', 91.09, 92.2, 90.65, 91.65, 189],
    ['08.06.2026', 91.84, 92.18, 90.26, 91.4, 181], ['09.06.2026', 91.58, 91.94, 90.56, 91.24, 178], ['10.06.2026', 91.4, 91.65, 91.17, 91.43, 177], ['11.06.2026', 91.47, 92.09, 90.72, 91.6, 168],
    ['12.06.2026', 91.74, 92.74, 91.45, 92.2, 136], ['15.06.2026', 92.44, 93.29, 92, 92.8, 220], ['16.06.2026', 92.9, 95.17, 92.34, 94.36, 221], ['17.06.2026', 94.34, 94.65, 94.06, 94.23, 160],
    ['18.06.2026', 94.73, 94.93, 93.81, 94.24, 134], ['19.06.2026', 94.1, 95.29, 93.82, 95.1, 196], ['22.06.2026', 95.07, 98.29, 94.13, 97.24, 270], ['23.06.2026', 97.19, 97.62, 96.76, 97.52, 141]
  ];
  GS.modul({
    key: 'kerzen', gruppe: 'zahlen', name: 'Kursverlauf mit Kerzen und gleitenden Durchschnitten (Candlestick)', symbol: 'kennzahl', schraegErlaubt: true,
    kurz: 'Eröffnung, Hoch, Tief und Schluss je Tag, Woche oder Monat als Kerze, darunter der Umsatz, dazu zwei gleitende Durchschnitte und auf Wunsch das Bollinger-Band. Berechnet Veränderung, Hoch und Tief, Anteil steigender Perioden, annualisierte Schwankung, größten Gewinn und Verlust, Kreuzungen der Durchschnitte und seit wann der Kurs über dem langen Durchschnitt liegt.',
    daten: { spalten: [{ k: 'datum', label: 'Datum', typ: 'text' }, { k: 'eroeffnung', label: 'Eröffnung', typ: 'zahl' }, { k: 'hoch', label: 'Hoch', typ: 'zahl' }, { k: 'tief', label: 'Tief', typ: 'zahl' }, { k: 'schluss', label: 'Schluss', typ: 'zahl' }, { k: 'umsatz', label: 'Umsatz (optional)', typ: 'zahl' }] },
    felder: [
      { k: 'schnittKurz', typ: 'zahl', label: 'Kurzer gleitender Durchschnitt (Perioden)', std: 20, hilfe: '0 = aus' },
      { k: 'schnittLang', typ: 'zahl', label: 'Langer gleitender Durchschnitt (Perioden)', std: 50, hilfe: '0 = aus' },
      { k: 'band', typ: 'bool', label: 'Bollinger-Band (20 Perioden, 2 Standardabweichungen)', std: false },
      { k: 'takt', typ: 'auswahl', label: 'Abstand der Perioden', std: 'tage', opt: [['tage', 'Handelstage (252 je Jahr)'], ['wochen', 'Wochen (52 je Jahr)'], ['monate', 'Monate (12 je Jahr)']], hilfe: 'für die Jahresschwankung' },
      F.einheit('zum Beispiel Euro, Punkte'), F.dec,
      { k: 'ereignisse', typ: 'liste', label: 'Ereignisse', hilfe: 'Datum wie in der Datenspalte', sub: [{ k: 'datum', typ: 'text', label: 'Datum' }, { k: 'text', typ: 'text', label: 'Ereignis' }] }],
    plaene: [['std', 'Schlusskurse, Kerzen, Durchschnitte, Marken, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Seit der Zinssenkung im April liegt der Fonds über seiner 50-Tage-Linie und hat den Verlust aufgeholt',
      untertitel: 'Börsenkurs eines Mischfonds je Handelstag in Euro, Umsatz in Tausend Anteilen, erstes Halbjahr 2026', quelle: 'Börsendaten, Beispieldaten',
      felder: { einheit: 'Euro', schnittKurz: 20, schnittLang: 50, band: false, takt: 'tage', ereignisse: [{ datum: '01.04.2026', text: 'Leitzinssenkung' }] },
      daten: { spalten: [{ k: 'datum', label: 'Handelstag', typ: 'text' }, { k: 'eroeffnung', label: 'Eröffnung', typ: 'zahl' }, { k: 'hoch', label: 'Hoch', typ: 'zahl' }, { k: 'tief', label: 'Tief', typ: 'zahl' }, { k: 'schluss', label: 'Schluss', typ: 'zahl' }, { k: 'umsatz', label: 'Umsatz in Tsd. Anteilen', typ: 'zahl' }], zeilen: KZ }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      const sp = B.spalten(), hat = (k) => sp.some((s) => s.k === k);
      if (!hat('schluss')) return B.warnung('Spalte „{s}“ fehlt: Ohne Schlusskurse lässt sich kein Verlauf zeichnen.', { s: 'schluss' });
      const alle = B.zeilen(), roh = alle.filter((r) => !D.fehlt(r.schluss)), mitU = roh.some((r) => GS.num(r.umsatz) > 0);
      /* Umsatz ist freigestellt; fehlt er nur an einzelnen Tagen, wird das gemeldet */
      B.luecke(alle.length - roh.length + (mitU ? D.zellen(roh, ['umsatz']) : 0));
      if (!roh.length) return B.warnung('Keine Kursdaten.');
      let P = roh.map((r) => ({ r, d: leer(r.datum) ? '' : String(r.datum), c: GS.num(r.schluss), o: D.fehlt(r.eroeffnung) ? NaN : GS.num(r.eroeffnung), h: D.fehlt(r.hoch) ? NaN : GS.num(r.hoch), l: D.fehlt(r.tief) ? NaN : GS.num(r.tief), v: D.fehlt(r.umsatz) ? NaN : GS.num(r.umsatz) }));
      const ohneC = P.filter((p) => !(p.c > 0)).length; P = P.filter((p) => p.c > 0);
      if (ohneC) warnN(B, ohneC, 'Eine Periode ohne positiven Schlusskurs bleibt unberücksichtigt.', '{n} Perioden ohne positiven Schlusskurs bleiben unberücksichtigt.');
      if (P.length < 2) return B.warnung('Mindestens zwei Perioden mit Schlusskurs nötig.');
      const MAXN = 400; if (P.length > MAXN) { B.warnung('Gezeigt werden die letzten {m} von {n} Perioden.', { m: MAXN, n: P.length }); P = P.slice(-MAXN); }
      /* fehlende oder unstimmige Werte ergänzen: Eröffnung = voriger Schluss, Hoch und Tief umschließen Eröffnung und Schluss */
      let ohneO = 0, ohneHT = 0, rep = 0;
      P.forEach((p, i) => {
        if (!(p.o > 0)) { p.o = i ? P[i - 1].c : p.c; ohneO++; }
        const ob = Math.max(p.o, p.c), un = Math.min(p.o, p.c);
        if (!(p.h > 0)) { p.h = ob; ohneHT++; } else if (p.h < ob) { p.h = ob; rep++; }
        if (!(p.l > 0)) { p.l = un; ohneHT++; } else if (p.l > un) { p.l = un; rep++; }
      });
      if (ohneO) warnN(B, ohneO, 'Eine Periode ohne Eröffnung: ersatzweise gilt der vorige Schluss.', '{n} Perioden ohne Eröffnung: ersatzweise gilt der vorige Schluss.');
      if (ohneHT) warnN(B, ohneHT, 'Eine Angabe zu Hoch oder Tief fehlt: ersatzweise gelten Eröffnung und Schluss.', '{n} Angaben zu Hoch oder Tief fehlen: ersatzweise gelten Eröffnung und Schluss.');
      if (rep) warnN(B, rep, 'Eine Angabe zu Hoch oder Tief lag innerhalb von Eröffnung und Schluss und wurde angepasst.', '{n} Angaben zu Hoch oder Tief lagen innerhalb von Eröffnung und Schluss und wurden angepasst.');
      const n = P.length, O = P.map((p) => p.o), H = P.map((p) => p.h), L = P.map((p) => p.l), C = P.map((p) => p.c), V = P.map((p) => p.v);
      const mitV = hat('umsatz') && V.some((v) => v > 0);
      const dec = leer(B.f('dec', '')) ? Math.min(4, GS.max(C.concat(O, H, L).map((v) => { const s = String(Math.round(v * 10000) / 10000).split('.')[1]; return s ? s.length : 0; }))) : GS.clamp(Math.round(B.fn('dec', 2)), 0, 6);
      /* Daten und Kurzform (gleiches Jahr: 02.01. bzw. 1/2) */
      const DT = P.map((p) => datum(p.d)), alleD = DT.every((x) => x), einJahr = alleD && DT.every((x) => x.j === DT[0].j);
      const lang = (i) => P[i].d || B.t('Periode {n}', { n: i + 1 });
      const kurz = (i) => (einJahr ? B.t('{tt}.{mm}.', { tt: zwei(DT[i].t), mm: zwei(DT[i].m + 1), t: DT[i].t, m: DT[i].m + 1 }) : lang(i));
      /* Taktung: Annualisierung und Wörter */
      const takt = ['tage', 'wochen', 'monate'].includes(B.f('takt', 'tage')) ? B.f('takt', 'tage') : 'tage', jahr = { tage: 252, wochen: 52, monate: 12 }[takt];
      const W = {
        tage: { linie: '{n}-Tage-Linie', steigend: 'Steigende Tage', bester: 'Bester Tag', schwaechster: 'Schwächster Tag' },
        wochen: { linie: '{n}-Wochen-Linie', steigend: 'Steigende Wochen', bester: 'Beste Woche', schwaechster: 'Schwächste Woche' },
        monate: { linie: '{n}-Monats-Linie', steigend: 'Steigende Monate', bester: 'Bester Monat', schwaechster: 'Schwächster Monat' }
      }[takt];
      /* Gleitende Durchschnitte */
      let k1 = Math.round(B.fn('schnittKurz', 20)), k2 = Math.round(B.fn('schnittLang', 50));
      k1 = k1 >= 2 ? k1 : 0; k2 = k2 >= 2 ? k2 : 0;
      if (k1 && k2 && k1 > k2) { const x = k1; k1 = k2; k2 = x; }
      if (k1 && k1 === k2) k2 = 0;
      const pruef = (k) => { if (k && k > n) { B.warnung('Der Durchschnitt über {k} Perioden braucht mindestens {k} Werte ({n} vorhanden) und entfällt.', { k, n }); return 0; } return k; };
      k1 = pruef(k1); k2 = pruef(k2);
      if (!k1 && k2) { k1 = k2; k2 = 0; }
      const schnitt = (k) => { if (!k) return null; const o = []; let s = 0; for (let i = 0; i < n; i++) { s += C[i]; if (i >= k) s -= C[i - k]; o.push(i >= k - 1 ? s / k : null); } return o; };
      const M1 = schnitt(k1), M2 = schnitt(k2), nm1 = k1 ? B.t(W.linie, { n: k1 }) : '', nm2 = k2 ? B.t(W.linie, { n: k2 }) : '';
      let band = B.fb('band', false) ? 20 : 0;
      if (band && n < band) { B.warnung('Das Bollinger-Band braucht mindestens 20 Perioden und entfällt.'); band = 0; }
      const BO = band ? C.map((c, i) => { if (i < band - 1) return null; const w = C.slice(i - band + 1, i + 1), m = GS.sum(w) / band, s = Math.sqrt(GS.sum(w.map((x) => (x - m) * (x - m))) / band); return [m - 2 * s, m, m + 2 * s]; }) : null;
      /* Kreuzungen: der kurze Durchschnitt wechselt die Seite des langen */
      const kreuz = [];
      if (M1 && M2) {
        let vz = 0;
        for (let i = k2 - 1; i < n; i++) {
          const d = M1[i] - M2[i], s = Math.abs(d) < 1e-12 ? 0 : Math.sign(d);
          if (s && vz && s !== vz) { const d0 = M1[i - 1] - M2[i - 1], f = d0 / (d0 - d); kreuz.push({ i, auf: s > 0, f, y: M1[i - 1] + (M1[i] - M1[i - 1]) * f }); }
          if (s) vz = s;
        }
      }
      /* Lage zum langen Durchschnitt (ohne langen: zum einzigen) */
      const MR = M2 || M1, kR = k2 || k1, nmR = k2 ? nm2 : nm1;
      let lage = null;
      if (MR) {
        const ueber = C[n - 1] > MR[n - 1]; let j = n - 1;
        while (j - 1 >= kR - 1 && (ueber ? C[j - 1] > MR[j - 1] : C[j - 1] <= MR[j - 1])) j--;
        lage = { ueber, j, immer: j === kR - 1, L: n - j };
      }
      /* Kennzahlen */
      const ch = C[n - 1] / O[0] - 1;
      let iH = 0, iL = 0; for (let i = 1; i < n; i++) { if (H[i] > H[iH]) iH = i; if (L[i] < L[iL]) iL = i; }
      const auf = C.filter((c, i) => c > O[i]).length;
      const lr = []; for (let i = 1; i < n; i++) lr.push(Math.log(C[i] / C[i - 1]));
      const lrM = GS.sum(lr) / lr.length, vola = lr.length > 1 ? Math.sqrt(GS.sum(lr.map((x) => (x - lrM) * (x - lrM))) / (lr.length - 1)) * Math.sqrt(jahr) : null;
      let iB = 1, iS = 1; for (let i = 2; i < n; i++) { if (C[i] / C[i - 1] > C[iB] / C[iB - 1]) iB = i; if (C[i] / C[i - 1] < C[iS] / C[iS - 1]) iS = i; }
      const rB = C[iB] / C[iB - 1] - 1, rS = C[iS] / C[iS - 1] - 1;
      /* Ereignisse */
      const evs = B.liste('ereignisse').map((e, i) => ({ e, i, j: P.findIndex((p) => p.d === String(e.datum == null ? '' : e.datum).trim()) })).filter((x) => {
        if (leer(x.e.datum) && leer(x.e.text)) return false;
        if (x.j < 0) B.warnung('Ereignis „{e}“: Datum „{d}“ kommt in den Daten nicht vor.', { e: x.e.text || '', d: x.e.datum || '' });
        return x.j >= 0;
      });
      /* Schritte */
      let sN = 0; const S = { linie: plan ? ++sN : 0, kerzen: plan ? ++sN : 0 };
      S.schnitt = plan && (M1 || BO) ? ++sN : S.kerzen; S.marken = plan ? ++sN : 0; S.kern = plan ? ++sN : 0;
      if (plan) {
        B.schritt(0, B.t('Zeitraum und Achsen')); B.schritt(S.linie, B.t('Schlusskurse')); B.schritt(S.kerzen, B.t('Kerzen: Eröffnung, Hoch, Tief und Schluss'));
        if (M1 || BO) B.schritt(S.schnitt, M1 && BO ? B.t('Gleitende Durchschnitte und Bollinger-Band') : M1 ? B.t('Gleitende Durchschnitte') : B.t('Bollinger-Band'));
        B.schritt(S.marken, kreuz.length ? B.t('Hoch, Tief und Kreuzungen') : B.t('Hoch, Tief und Kennzahlen')); B.schritt(S.kern, B.t('Veränderung und aktuelle Lage'));
      }
      /* Kernsatz */
      let satz = B.t('Veränderung vom {a} bis {b}.', { a: kurz(0), b: lang(n - 1) });
      if (kreuz.length) { const q = kreuz[kreuz.length - 1]; satz += ' ' + B.t(q.auf ? 'Am {d} kreuzte die {k} die {l} nach oben.' : 'Am {d} kreuzte die {k} die {l} nach unten.', { d: kurz(q.i), k: nm1, l: nm2 }); }
      else if (M1 && M2) satz += ' ' + B.t(M1[n - 1] > M2[n - 1] ? 'Die {k} lag durchgehend über der {l}.' : 'Die {k} lag durchgehend unter der {l}.', { k: nm1, l: nm2 });
      if (lage) satz += ' ' + (lage.immer ? B.t(lage.ueber ? 'Der Kurs lag durchgehend über der {l}.' : 'Der Kurs lag durchgehend unter der {l}.', { l: nmR }) : B.t(lage.ueber ? 'Seit dem {d} liegt der Kurs über der {l}.' : 'Seit dem {d} liegt der Kurs unter der {l}.', { d: kurz(lage.j), l: nmR }));
      else satz += ' ' + B.t('Hoch {h} am {a}, Tief {t} am {b}.', { h: fz(H[iH], dec, ein), a: kurz(iH), t: fz(L[iL], dec, ein), b: kurz(iL) });
      const satzKurz = lage && !lage.immer ? B.t(lage.ueber ? 'Seit dem {d} über der {l}.' : 'Seit dem {d} unter der {l}.', { d: kurz(lage.j), l: nmR }) : B.t('Veränderung vom {a} bis {b}.', { a: kurz(0), b: lang(n - 1) });
      const items = [
        { id: 'hoch', label: B.t('Hoch'), wert: fz(H[iH], dec, ein), zusatz: B.t('am {d}', { d: kurz(iH) }), bind: D.cellBind(P[iH].r, B, 'hoch'), tip: GS.tip(B.t('Höchster Kurs im Zeitraum'), [lang(iH)]) },
        { id: 'tief', label: B.t('Tief'), wert: fz(L[iL], dec, ein), zusatz: B.t('am {d}', { d: kurz(iL) }), bind: D.cellBind(P[iL].r, B, 'tief'), tip: GS.tip(B.t('Tiefster Kurs im Zeitraum'), [lang(iL), B.t('{p} unter dem Hoch', { p: pz(1 - L[iL] / H[iH], 1) })]) },
        { id: 'auf', label: B.t(W.steigend), wert: pz(auf / n, 0), zusatz: B.t('{a} von {n}', { a: GS.fmt(auf), n: GS.fmt(n) }), tip: GS.tip(B.t(W.steigend), [B.t('Schluss über Eröffnung')]) }
      ];
      if (vola != null) items.push({ id: 'vola', label: B.t('Schwankung pro Jahr'), wert: pz(vola, 1), zusatz: B.t('aus {n} Log-Renditen', { n: GS.fmt(lr.length) }), tip: GS.tip(B.t('Annualisierte Schwankung'), [B.t('Standardabweichung der Log-Renditen mal Wurzel aus {j}', { j: jahr })]) });
      if (n > 2 || rB !== 0) {
        items.push({ id: 'best', label: B.t(W.bester), wert: pzS(rB, 1), farbe: rB >= 0 ? 'posText' : 'negText', zusatz: B.t('am {d}', { d: kurz(iB) }), bind: D.cellBind(P[iB].r, B, 'schluss'), tip: GS.tip(lang(iB), [B.t('Schluss {a} nach {b}', { a: fz(C[iB], dec, ein), b: fz(C[iB - 1], dec, ein) })]) });
        items.push({ id: 'schw', label: B.t(W.schwaechster), wert: pzS(rS, 1), farbe: rS >= 0 ? 'posText' : 'negText', zusatz: B.t('am {d}', { d: kurz(iS) }), bind: D.cellBind(P[iS].r, B, 'schluss'), tip: GS.tip(lang(iS), [B.t('Schluss {a} nach {b}', { a: fz(C[iS], dec, ein), b: fz(C[iS - 1], dec, ein) })]) });
      }
      /* ---------------------------------------------------------------- Aufteilung: Kernsatz, Kursbereich, Umsatz, Kennzahlen.
         Auf kleinen Flächen entfallen nacheinander Umsatz, ein Teil der Kennzahlen, der lange Kernsatz und die übrigen Kennzahlen. */
      const box0 = B.box, breit = box0.w >= 1250, big = B.fs(GS.FS.zahl), dateH = sm * 1.7, zeileT = sm * 1.9;
      const spalten = breit ? 1 : (box0.w >= 700 ? 3 : 2);
      const colW = breit ? GS.clamp(Math.max(...items.map((it) => Math.max(GS.textW(it.label, sm, 400, T), GS.textW(it.wert, lab, 700, T) + 10 + GS.textW(it.zusatz || '', sm, 400, T)))) + 12, 270, 360) : 0;
      const kW = breit ? colW : box0.w / spalten - 24;
      items.forEach((it) => { it.mass = kennzahlMass(B, it, kW); });
      const rasterH = (its) => (breit || !its.length ? 0 : GS.sum(GS.range(Math.ceil(its.length / spalten)).map((r) => GS.max(its.slice(r * spalten, r * spalten + spalten).map((it) => it.mass.h)))) + 24);
      const kopfH = (m) => { if (m === 'ohne') return 0; const zw = m === 'voll' && box0.w < 1000 ? 0 : GS.textW(pzS(ch, 1), big, 700, T) + 30, tx = m === 'voll' ? satz : satzKurz, th = Math.ceil(B.mass(tx, lab, 400, box0.w - zw).h) + 6; return (zw ? Math.max(big * 1.22, th) : big * 1.22 + 6 + th) + 36; };
      let zeigeV = mitV, kItems = items, kModus = 'voll';
      const preisH = () => { const rest = box0.h - kopfH(kModus) - zeileT - dateH - rasterH(kItems); return rest - (zeigeV ? GS.clamp(rest * 0.16, 56, 140) + sm * 2 : 0); }, minP = Math.max(190, box0.h * 0.32);
      if (preisH() < minP && zeigeV) zeigeV = false;
      if (preisH() < minP && !breit) kItems = items.filter((it) => ['hoch', 'tief', 'vola'].includes(it.id));
      if (preisH() < minP && box0.w >= 1000) kModus = 'kurz';
      if (preisH() < minP && !breit) kItems = [];
      if (preisH() < minP) kModus = 'kurz';
      if (preisH() < 120) kModus = 'ohne';
      if (kModus !== 'ohne') kopf(B, { st: S.kern, zahlText: pzS(ch, 1), zahl: { wert: ch * 100, dec: 1, vorzeichen: true, suffix: GS.einheitSuffix('%') }, farbe: ch >= 0 ? 'posText' : 'negText', text: kModus === 'voll' ? satz : satzKurz, modus: kModus,
        tip: GS.tip(B.t('Veränderung im Zeitraum'), [B.t('Eröffnung am {d}: {v}', { d: lang(0), v: fz(O[0], dec, ein) }), B.t('Schluss am {d}: {v}', { d: lang(n - 1), v: fz(C[n - 1], dec, ein) })]) });
      const box = B.box, gridH = rasterH(kItems);
      const zeilenH = GS.range(Math.ceil(kItems.length / spalten)).map((r) => GS.max(kItems.slice(r * spalten, r * spalten + spalten).map((it) => it.mass.h)));
      /* Wertebereich mit Platz für die Marken über dem Hoch und unter dem Tief */
      let lo = GS.min(L), hi = GS.max(H);
      if (BO) BO.forEach((b) => { if (b) { lo = Math.min(lo, b[0]); hi = Math.max(hi, b[2]); } });
      if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
      const yt0 = GS.ticks(lo, hi, 6), tickW = GS.max(yt0.map((t) => GS.textW(GS.fmt(t, GS.decFor(yt0)), sm, 400, T))) + 22;
      const endNamen = [nm1, nm2, BO ? B.t('Bollinger-Band') : ''].filter(Boolean), endW = endNamen.length ? GS.clamp(GS.max(endNamen.map((s) => GS.textW(s, sm, 700, T))) + 18, 90, 230) : 14;
      const x0 = box.x + tickW, x1 = box.x + box.w - colW - (breit ? 44 : 0) - endW, step = (x1 - x0) / n, xp = (i) => x0 + (i + 0.5) * step;
      const bw = GS.clamp(step * 0.64, 1.6, 28), wsw = GS.clamp(step * 0.16, 1, 2.2);
      const top = box.y + zeileT, unten = box.y + box.h - gridH - dateH;
      const vH = zeigeV ? GS.clamp((unten - top) * 0.16, 56, 140) : 0, vGap = zeigeV ? sm * 2 : 0;
      const pTop = top, pBot = unten - vH - vGap, vTop = pBot + vGap, vBot = unten;
      const padT = Math.min(sm * 1.22 + 26, (pBot - pTop) * 0.2), padB = padT, winzig = pBot - pTop < 130;
      const ysk = GS.lin(lo, hi, pBot - padB, pTop + padT), yInv = (y) => lo + (y - (pBot - padB)) / ((pTop + padT) - (pBot - padB)) * (hi - lo);
      const yt = GS.ticks(yInv(pBot), yInv(pTop), 6).filter((t) => ysk(t) >= pTop + 2 && ysk(t) <= pBot - 12).reduce((acc, t) => { if (!acc.length || ysk(acc[acc.length - 1]) - ysk(t) >= sm * 1.2) acc.push(t); return acc; }, []), fy = (t) => GS.fmt(t, GS.decFor(yt));
      const base0 = { st: 0, dim: false };
      /* Achsen und Raster */
      GS.achsTitel(B, ein ? B.t('{w} in {e}', { w: spLabel(B, 'schluss', B.t('Kurs')) === B.t('Schluss') ? B.t('Kurs') : spLabel(B, 'schluss', B.t('Kurs')), e: ein }) : B.t('Kurs'), box.x, box.y, { id: 'ytitel' });
      yt.forEach((t, i) => B.line(Object.assign({ id: 'gr:' + i, role: 'achse', x1: x0, y1: ysk(t), x2: x1, y2: ysk(t), stroke: 'line', sw: 1, ef: 'einblenden' }, base0)));
      GS.wertAchse(B, ysk, x0, yt, { fmt: fy, marke: false, id: 'yt' });
      B.line(Object.assign({ id: 'pbasis', role: 'achse', x1: x0, y1: pBot, x2: x1, y2: pBot, stroke: 'achse', sw: 1.5, ef: 'einblenden' }, base0));
      /* Legende der Kerzen rechts in der Titelzeile */
      {
        const lg = [{ t: B.t('Schluss über Eröffnung'), auf: true }, { t: B.t('Schluss unter Eröffnung'), auf: false }];
        if (BO) lg.push({ t: B.t('Bollinger-Band'), band: true });
        const mk = 14, gap = 28, ws = lg.map((x) => mk + 10 + GS.textW(x.t, sm, 400, T)), tot = GS.sum(ws) + gap * (lg.length - 1);
        let lx = x1 + endW - tot; const cy = box.y + sm * 0.62;
        if (lx > box.x + GS.textW(B.t('Kurs in Euro'), sm, 400, T) + 40) lg.forEach((x, i) => {
          const b = Object.assign({ role: 'legende', ef: 'einblenden', ord: 0 }, base0, { st: x.band ? S.schnitt : S.kerzen });
          if (x.band) B.rect(Object.assign({ id: 'leg:' + i + ':m', x: lx, y: cy - 8, w: mk, h: 16, fill: 'primary', op: 0.16 }, b));
          else {
            B.line(Object.assign({ id: 'leg:' + i + ':d', x1: lx + mk / 2, y1: cy - 12, x2: lx + mk / 2, y2: cy + 12, stroke: x.auf ? 'pos' : 'neg', sw: 2 }, b));
            B.rect(Object.assign({ id: 'leg:' + i + ':m', x: lx + 2, y: cy - 7, w: mk - 4, h: 14, fill: x.auf ? GS.mix(T.c.pos, T.c.bg, 0.78) : 'neg', stroke: x.auf ? 'pos' : 'neg', sw: 2 }, b));
          }
          B.text(Object.assign({ id: 'leg:' + i + ':t', x: lx + mk + 10, y: cy, vAnchor: 'middle', text: x.t, size: sm, color: 'muted' }, b));
          lx += ws[i] + gap;
        });
      }
      /* Zeitachse: Monatsanfänge (bei vielen Monaten Quartale oder Jahre), sonst ausgedünnte Beschriftung */
      const yAchse = zeigeV ? vBot : pBot;
      if (alleD) {
        const ms = []; DT.forEach((d, i) => { if (!i || d.m !== DT[i - 1].m || d.j !== DT[i - 1].j) ms.push(i); });
        const mw = GS.textW(B.t('{m} {j}', { m: B.t('Mär'), j: '2026' }), sm, 400, T) + 26, platz = Math.max(2, Math.floor((x1 - x0) / mw));
        const k = [1, 2, 3, 6, 12, 24, 60].find((q) => ms.filter((i) => (DT[i].j * 12 + DT[i].m) % q === 0 || i === 0).length <= platz) || 120;
        let erst = true;
        ms.forEach((i) => {
          if (i !== 0 && (DT[i].j * 12 + DT[i].m) % k) return;
          const xx = i ? x0 + i * step : x0, txt = erst || DT[i].m === 0 ? (k >= 12 ? String(DT[i].j) : B.t('{m} {j}', { m: B.t(MON[DT[i].m]), j: String(DT[i].j) })) : (k >= 12 ? String(DT[i].j) : B.t(MON[DT[i].m]));
          if (i === 0 && ms.length > 1 && x0 + (ms[1]) * step - x0 < GS.textW(txt, sm, 400, T) + 12 && (DT[ms[1]].j * 12 + DT[ms[1]].m) % k === 0) { erst = true; return; }
          B.line(Object.assign({ id: 'xm:' + i, role: 'achse', x1: xx, y1: yAchse, x2: xx, y2: yAchse + 8, stroke: 'achse', sw: 1.5, ef: 'einblenden' }, base0));
          if (xx + GS.textW(txt, sm, 400, T) <= x1 + endW) B.text(Object.assign({ id: 'xl:' + i, role: 'achse', x: xx + 6, y: yAchse + 6, text: txt, size: sm, color: 'muted', ef: 'einblenden', bind: D.cellBind(P[i].r, B, 'datum') }, base0));
          erst = false;
        });
      } else {
        const tx = P.map((p, i) => lang(i)), mw = GS.max(tx.map((s) => GS.textW(s, sm, 400, T))) + 24, jede = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((x1 - x0) / mw))));
        tx.forEach((s, i) => { if (i % jede) return; B.text(Object.assign({ id: 'xl:' + i, role: 'achse', x: xp(i), y: yAchse + 6, anchor: 'middle', text: s, size: sm, color: 'muted', ef: 'einblenden', maxW: mw, maxLines: 1, bind: D.cellBind(P[i].r, B, 'datum') }, base0)); });
      }
      /* Umsatz */
      if (zeigeV) {
        const vMax = GS.max(V.filter((v) => v > 0)), vt = GS.nice(0, vMax, 2), vy = GS.lin(0, vt[1], vBot, vTop + 4);
        const vName = spLabel(B, 'umsatz', B.t('Umsatz'));
        GS.achsTitel(B, vName === B.t('Umsatz (optional)') ? B.t('Umsatz') : vName, box.x, pBot + sm * 0.45, { id: 'vtitel', maxW: x1 - box.x });
        B.line(Object.assign({ id: 'vbasis', role: 'achse', x1: x0, y1: vBot, x2: x1, y2: vBot, stroke: 'achse', sw: 1.5, ef: 'einblenden' }, base0));
        B.line(Object.assign({ id: 'vgr', role: 'achse', x1: x0, y1: vy(vt[1]), x2: x1, y2: vy(vt[1]), stroke: 'line', sw: 1, ef: 'einblenden' }, base0));
        B.text(Object.assign({ id: 'vt:1', role: 'achse', x: x0 - 12, y: vy(vt[1]), vAnchor: 'middle', anchor: 'end', text: GS.fmt(vt[1], GS.decFor([vt[1]])), size: sm, color: 'muted', ef: 'einblenden' }, base0));
        const fA = GS.mix(T.c.pos, T.c.bg, T.dark ? 0.5 : 0.55), fB = GS.mix(T.c.neg, T.c.bg, T.dark ? 0.5 : 0.55);
        V.forEach((v, i) => {
          if (!(v > 0)) return;
          B.rect({ id: 'vu:' + i, x: xp(i) - bw / 2, y: vy(v), w: bw, h: Math.max(1, vBot - vy(v)), fill: C[i] >= O[i] ? fA : fB, st: S.kerzen, ord: 1, dl: plan ? (i / n) * 1.3 : 0, ef: 'wachsen', ori: 'unten', bind: D.cellBind(P[i].r, B, 'umsatz') });
        });
      }
      /* Schritt 1: Schlusskurse als Linie (nur im Aufbau; die Kerzen wachsen danach aus ihr heraus) */
      if (plan) B.poly({ id: 'schlusslinie', pts: C.map((c, i) => [xp(i), ysk(c)]), stroke: 'primary', sw: 3, st: S.linie, ef: 'zeichnen', zv: { [S.kerzen]: { op: 0.3 } }, zvdl: 1.3, aus: S.kerzen + 1 });
      if (plan) B.text({ id: 'schlusslinie:t', x: x1 + 10, y: ysk(C[n - 1]), vAnchor: 'middle', text: B.t('Schluss'), size: sm, weight: 700, color: GS.textFarbe(T.c.primary, T), st: S.linie, dl: 0.8, ef: 'einblenden', aus: S.kerzen, maxW: endW - 10 });
      /* Kerzen: Docht von Tief bis Hoch, Körper von Eröffnung bis Schluss; steigend hell mit Rahmen, fallend gefüllt */
      const fAuf = GS.mix(T.c.pos, T.c.bg, T.dark ? 0.72 : 0.78);
      P.forEach((p, i) => {
        const a = C[i] >= O[i], x = xp(i), yO = ysk(O[i]), yC = ysk(C[i]), y0 = Math.min(yO, yC), hh = Math.max(1.6, Math.abs(yO - yC));
        const ds = { x1: x, y1: ysk(H[i]), x2: x, y2: ysk(L[i]) }, ks = { y: hh === 1.6 ? (yO + yC) / 2 - 0.8 : y0, h: hh };
        const dl = plan ? (i / n) * 1.3 : 0;
        B.line(Object.assign({ id: 'kd:' + i, stroke: a ? 'pos' : 'neg', sw: wsw, st: S.kerzen, ord: 0, dl, ef: 'einblenden', dim: true }, plan ? { x1: x, y1: yC, x2: x, y2: yC + 0.01, zv: { [S.kerzen]: ds }, zvdl: dl } : ds));
        B.rect(Object.assign({ id: 'kk:' + i, x: x - bw / 2, w: bw, fill: a ? fAuf : 'neg', stroke: a ? 'pos' : 'neg', sw: Math.min(2, Math.max(1, bw * 0.18)), st: S.kerzen, ord: 0, dl, ef: 'einblenden', grp: a ? 'auf' : 'ab' }, plan ? { y: yC - 1, h: 2, zv: { [S.kerzen]: ks }, zvdl: dl } : ks));
      });
      /* Hinweisflächen je Periode */
      P.forEach((p, i) => {
        const z = [B.t('Eröffnung: {v}', { v: fz(O[i], dec, ein) }), B.t('Hoch: {v}', { v: fz(H[i], dec, ein) }), B.t('Tief: {v}', { v: fz(L[i], dec, ein) }), B.t('Schluss: {v}', { v: fz(C[i], dec, ein) })];
        if (i) z.push(B.t('Veränderung zum Vortag: {v}', { v: pzS(C[i] / C[i - 1] - 1, 2) }));
        if (mitV && V[i] > 0) z.push(B.t('Umsatz: {v}', { v: GS.fmt(V[i], GS.decFor([V[i]])) }));
        if (M1 && M1[i] != null) z.push(nm1 + ': ' + fz(M1[i], dec, ein));
        if (M2 && M2[i] != null) z.push(nm2 + ': ' + fz(M2[i], dec, ein));
        B.rect({ id: 'hit:' + i, x: x0 + i * step, y: pTop, w: step, h: (zeigeV ? vBot : pBot) - pTop, hit: true, st: S.kerzen, bind: D.cellBind(p.r, B, 'schluss'), tip: GS.tip(lang(i), z) });
      });
      /* Durchschnitte und Band */
      const ends = [];
      if (BO) {
        const i0 = band - 1, ob = BO.slice(i0).map((b, k) => [xp(i0 + k), ysk(b[2])]), un = BO.slice(i0).map((b, k) => [xp(i0 + k), ysk(b[0])]);
        B.path({ id: 'band', segs: ob.concat(un.reverse()).map((q, k) => [k ? 'L' : 'M', q[0], q[1]]).concat([['Z']]), fill: 'primary', op: T.dark ? 0.16 : 0.1, st: S.schnitt, ord: 0, ef: 'einblenden', tip: GS.tip(B.t('Bollinger-Band'), [B.t('20-Perioden-Durchschnitt plus und minus zwei Standardabweichungen')]) });
        B.poly({ id: 'band:o', pts: BO.slice(i0).map((b, k) => [xp(i0 + k), ysk(b[2])]), stroke: 'primary', sw: 1, op: 0.45, st: S.schnitt, ord: 0, ef: 'zeichnen' });
        B.poly({ id: 'band:u', pts: BO.slice(i0).map((b, k) => [xp(i0 + k), ysk(b[0])]), stroke: 'primary', sw: 1, op: 0.45, st: S.schnitt, ord: 0, ef: 'zeichnen' });
        ends.push({ id: 'end:band', text: B.t('Bollinger-Band'), y: ysk(BO[n - 1][2]), color: GS.textFarbe(T.c.primary, T), h: sm * 1.3 });
      }
      const linie = (M, k, id, col, sw, nm) => {
        if (!M) return;
        B.poly({ id, pts: M.map((v, i) => (v == null ? null : [xp(i), ysk(v)])).filter(Boolean), stroke: col, sw, st: S.schnitt, ord: 1 + (id === 'ma2' ? 1 : 0), ef: 'zeichnen', grp: id, tip: GS.tip(nm, [B.t('Durchschnitt der letzten {k} Schlusskurse', { k }), B.t('zuletzt {v}', { v: fz(M[n - 1], dec, ein) })]) });
        ends.push({ id: 'end:' + id, text: nm, y: ysk(M[n - 1]), color: col === 'accent' ? GS.textFarbe(T.c.accent, T) : 'text', h: sm * 1.3 });
      };
      linie(M1, k1, 'ma1', 'accent', 2.5, nm1); linie(M2, k2, 'ma2', 'text', 2.5, nm2);
      if (ends.length) {
        if (winzig && ends.length > 1) ends.splice(0, ends.length - 1);
        GS.entzerren(ends, pTop, pBot);
        ends.forEach((e, k) => B.text({ id: e.id, x: x1 + 10, y: e.y, vAnchor: 'middle', text: e.text, size: sm, weight: 700, color: e.color, st: S.schnitt, ord: 3, dl: 0.6 + k * 0.1, ef: 'einblenden', maxW: endW - 10, maxLines: 1 }));
      }
      /* Marken, Kreuzungen, Ereignisse und Klammer teilen sich den Platz: belegt sammelt die Flächen der Beschriftungen */
      const sM = { st: S.marken, dim: false }, belegt = [];
      const stoesst = (tx, ty, w, h, ohneKerzen) => {
        if (tx < x0 || tx + w > x1 + endW || ty < pTop - 2 || ty + h > pBot - 2) return true;
        if (belegt.some((r) => tx < r.x + r.w + 6 && tx + w + 6 > r.x && ty < r.y + r.h + 2 && ty + h + 2 > r.y)) return true;
        if (ohneKerzen) return false;
        const i0 = Math.max(0, Math.floor((tx - x0) / step) - 1), i1 = Math.min(n - 1, Math.ceil((tx + w - x0) / step));
        for (let i = i0; i <= i1; i++) {
          const ys = [ysk(H[i]), ysk(L[i])].concat([M1, M2].filter((M) => M && M[i] != null).map((M) => ysk(M[i])));
          if (Math.min(...ys) - 4 < ty + h && Math.max(...ys) + 4 > ty) return true;
        }
        return false;
      };
      /* Hoch und Tief: Dreieck an der Dochtspitze, Wert mit Datum im freien Streifen darüber bzw. darunter */
      const marke = (i, oben, id, wert, bind) => {
        const x = xp(i), y = oben ? ysk(H[i]) - 8 : ysk(L[i]) + 8, d = oben ? -1 : 1, t = B.t('{v} am {d}', { v: wert, d: kurz(i) }), tw = GS.textW(t, sm, 700, T);
        B.poly(Object.assign({ id: id + ':m', pts: [[x - 7, y + d * 13], [x + 7, y + d * 13], [x, y]], closed: true, fill: 'text', stroke: null, ord: 0, ef: 'wachsen', ori: 'mitte' }, sM));
        let tx = GS.clamp(x - tw / 2, x0 + 2, x1 + endW - tw); const ty = oben ? y - 17 - sm * 1.22 : y + 17;
        /* nicht auf eine Ereignislinie schreiben */
        evs.forEach((e) => { const ex = xp(e.j); if (ex > tx - 8 && ex < tx + tw + 8) tx = ex >= x ? Math.max(x0 + 2, ex - 10 - tw) : Math.min(x1 + endW - tw, ex + 10); });
        belegt.push({ x: tx, y: ty, w: tw, h: sm * 1.22 }, { x: x - 8, y: Math.min(y, y + d * 13), w: 16, h: 13 });
        B.text(Object.assign({ id: id + ':t', x: tx, y: ty, text: t, size: sm, weight: 700, color: 'text', ord: 1, ef: 'einblenden', maxLines: 1, bind }, sM));
      };
      if (!winzig) { marke(iH, true, 'mhoch', fz(H[iH], dec, ''), D.cellBind(P[iH].r, B, 'hoch')); marke(iL, false, 'mtief', fz(L[iL], dec, ''), D.cellBind(P[iL].r, B, 'tief')); }
      /* Ereignisse: gestrichelte Linie, Beschriftung oben (bei Platzmangel eine Zeile tiefer) */
      evs.forEach((x, k) => {
        const xx = xp(x.j), t = String(x.e.text || ''), tw = Math.min(GS.textW(t, sm, 700, T) + 4, 360), th = Math.min(3, B.mass(t, sm, 700, tw).lines) * sm * 1.22;
        const rechts = xx + 10 + tw <= x1 + endW, tx = rechts ? xx + 10 : xx - 10 - tw;
        let ty = pTop + 2; for (let r = 0; r < 3 && stoesst(tx, ty, tw, th, true); r++) ty += sm * 1.3;
        belegt.push({ x: tx, y: ty, w: tw, h: th }, { x: xx - 1, y: pTop, w: 2, h: pBot - pTop });
        B.line(Object.assign({ id: 'ev:' + k + ':l', x1: xx, y1: pTop + 4, x2: xx, y2: pBot, stroke: 'muted', sw: 1.5, dash: 'fein', ord: 0, ef: 'aufdecken', ori: 'oben' }, sM));
        if (!winzig) B.text(Object.assign({ id: 'ev:' + k, x: tx, y: ty, w: tw, text: t, size: sm, weight: 700, color: 'muted', ord: 1, ef: 'einblenden', maxLines: 3, align: rechts ? 'left' : 'right', bind: 'felder.ereignisse.' + x.i + '.text', tip: GS.tip(t, [lang(x.j)]) }, sM));
      });
      /* Klammer für die Lage zum langen Durchschnitt: Streifen unter den Kerzen (darunter: über den Kerzen) vorab freihalten */
      const klammer = lage && !lage.immer && !winzig ? (() => {
        const xa = x0 + lage.j * step + 2, xb = x0 + n * step - 2, yk = lage.ueber ? Math.min(pBot - padB + 14, pBot - 12 - sm * 1.22) : Math.max(pTop + padT - 14, pTop + 12 + sm * 1.22);
        belegt.push({ x: xa, y: yk - 9, w: xb - xa, h: 18 });
        return { xa, xb, yk };
      })() : null;
      /* Kreuzungen der Durchschnitte: Ring auf dem Schnittpunkt, Beschriftung unter (nach oben) oder über (nach unten) den Kerzen */
      const lh = sm * 1.25, kH2 = lh * 2;
      kreuz.forEach((q, k) => {
        const x = xp(q.i - 1 + q.f), y = ysk(q.y), t = B.t(q.auf ? 'Kreuzung nach oben' : 'Kreuzung nach unten'), td = kurz(q.i), tw = Math.max(GS.textW(t, sm, 700, T), GS.textW(td, sm, 400, T)) + 26;
        const tip = GS.tip(t, [lang(q.i), B.t('{k} wechselt die Seite der {l}', { k: nm1, l: nm2 })]);
        B.circle(Object.assign({ id: 'kr:' + k, cx: x, cy: y, r: 9, fill: 'bg', stroke: 'text', sw: 3, ord: 2, ef: 'wachsen', wvon: 0, tip }, sM));
        if (winzig || k < kreuz.length - 3) return;
        /* Platz suchen: unter (über) dem Schnittpunkt mittig, rechts daneben, links daneben, weiter entfernt */
        const ab = q.auf ? 1 : -1, kand = [[x - tw / 2, q.auf ? y + 30 : y - 30 - kH2, true], [x + 16, q.auf ? y + 12 : y - 12 - kH2, false], [x - 16 - tw, q.auf ? y + 12 : y - 12 - kH2, false]];
        for (let dd = 50; dd <= 170; dd += 30) kand.push([x - tw / 2, q.auf ? y + dd : y - dd - kH2, true]);
        const wahl = kand.find((c) => !stoesst(c[0], c[1], tw, kH2)); if (!wahl) return;
        const tx = wahl[0], ty = wahl[1];
        belegt.push({ x: tx, y: ty, w: tw, h: kH2 });
        const col = q.auf ? 'posText' : 'negText', y2 = q.auf ? ty - 4 : ty + kH2 + 4;
        if (wahl[2]) { B.line(Object.assign({ id: 'kr:' + k + ':l', x1: x, y1: y + ab * 10, x2: x, y2, stroke: 'muted', sw: 1.5, ord: 2, ef: 'zeichnen' }, sM)); belegt.push({ x: x - 1, y: Math.min(y, y2), w: 2, h: Math.abs(y2 - y) }); }
        B.poly(Object.assign({ id: 'kr:' + k + ':p', pts: q.auf ? [[tx, ty + 16], [tx + 16, ty + 16], [tx + 8, ty + 3]] : [[tx, ty + 4], [tx + 16, ty + 4], [tx + 8, ty + 17]], closed: true, fill: q.auf ? 'pos' : 'neg', stroke: null, ord: 3, ef: 'einblenden' }, sM));
        B.text(Object.assign({ id: 'kr:' + k + ':t', x: tx + 24, y: ty, text: t, size: sm, weight: 700, color: col, ord: 3, ef: 'einblenden', maxLines: 1, tip }, sM));
        B.text(Object.assign({ id: 'kr:' + k + ':d', x: tx + 24, y: ty + lh, text: td, size: sm, color: 'muted', ord: 3, ef: 'einblenden', maxLines: 1, bind: D.cellBind(P[q.i].r, B, 'datum') }, sM));
      });
      /* Kennzahlen */
      if (breit && kItems.length) {
        const cx = box.x + box.w - colW;
        B.line(Object.assign({ id: 'kz:trenn', role: 'achse', x1: cx - 22, y1: pTop, x2: cx - 22, y2: yAchse, stroke: 'line', sw: 1, ef: 'einblenden' }, sM));
        const summe = GS.sum(kItems.map((it) => it.mass.h)), extra = GS.clamp((yAchse - pTop - summe) / Math.max(1, kItems.length - 1), 0, sm * 1.6);
        let ky = pTop; kItems.forEach((it, i) => { kennzahl(B, it, cx, ky, colW, sM, i); ky += it.mass.h + extra; });
      } else if (kItems.length) {
        const gw = box.w / spalten, gy = box.y + box.h - gridH + 24;
        kItems.forEach((it, i) => { const r = Math.floor(i / spalten); kennzahl(B, it, box.x + (i % spalten) * gw, gy + GS.sum(zeilenH.slice(0, r)), kW, sM, i); });
      }
      if (plan && (M1 || kreuz.length || lage)) B.hebe(S.kern, ['ma1', 'ma2', 'end:ma1', 'end:ma2', 'kr', 'seit', 'schlusslinie']);
      /* Klammer: vom Wechsel auf die heutige Seite des langen Durchschnitts bis zum Ende; Beschriftung, wo Platz ist (sonst kürzer) */
      if (klammer) {
        const { xa, xb, yk } = klammer, col = lage.ueber ? 'posText' : 'negText', sK = { st: S.kern, dim: false }, th = sm * 1.22;
        const tL = B.t(lage.ueber ? 'seit {d} über der {l}: {n}' : 'seit {d} unter der {l}: {n}', { d: kurz(lage.j), l: nmR, n: B.tn(lage.L, '1 Periode', '{n} Perioden') });
        const tK = B.t(lage.ueber ? 'seit {d} über der {l}' : 'seit {d} unter der {l}', { d: kurz(lage.j), l: nmR });
        belegt.pop();
        const kand = []; [tL, tK].forEach((t) => { const tw = GS.textW(t, sm, 700, T) + 2; [lage.ueber ? yk + 8 : yk - 8 - th, lage.ueber ? yk - 8 - th : yk + 8].forEach((ty, seite) => [xb - tw, xa + 10, x1 + endW - tw].forEach((tx) => kand.push({ t, tw, tx: GS.clamp(tx, x0 + 2, x1 + endW - tw), ty, seite }))); });
        const wahl = kand.find((c) => !stoesst(c.tx, c.ty, c.tw, th, c.seite === 0)) || kand.find((c) => !stoesst(c.tx, c.ty, c.tw, th, true)) || kand.find((c) => c.t === tK && c.seite === 0);
        B.line(Object.assign({ id: 'seit:l', x1: xa, y1: yk, x2: xb, y2: yk, stroke: col, sw: 2.5, ord: 2, ef: 'wachsen', ori: 'links' }, sK));
        [xa, xb].forEach((xx, e) => B.line(Object.assign({ id: 'seit:e' + e, x1: xx, y1: yk - 8, x2: xx, y2: yk + 8, stroke: col, sw: 2.5, ord: 2, ef: 'einblenden', dl: e * 0.5 }, sK)));
        B.text(Object.assign({ id: 'seit:t', x: wahl.tx, y: wahl.ty, w: wahl.tw, text: wahl.t, size: sm, weight: 700, color: col, ord: 3, ef: 'einblenden', maxLines: 1, tip: GS.tip(tL, [B.t('Schluss zuletzt {a}, {l} {b}', { a: fz(C[n - 1], dec, ein), l: nmR, b: fz(MR[n - 1], dec, ein) })]) }, sK));
      }
    }
  });
  /* ================================================================ 238 Abweichung von der Normalverteilung (Q-Q-Diagramm) */
  /* Pseudozufall mit Startwert (mulberry32) */
  const zufall = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /* Umkehrfunktion der Normalverteilung (Acklam) und Dichte */
  const normInv = (p) => {
    p = GS.clamp(p, 1e-15, 1 - 1e-15);
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const rand = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    if (p < 0.02425) return rand(Math.sqrt(-2 * Math.log(p)));
    if (p > 1 - 0.02425) return -rand(Math.sqrt(-2 * Math.log(1 - p)));
    const q = p - 0.5, r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  };
  const dichte = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  /* Anteil jenseits von zwei und drei Standardabweichungen bei Normalverteilung */
  const E2 = 0.0455002638963584, E3 = 0.0026997960632601;
  /* Regularisierte unvollständige Betafunktion (Kettenbruch nach Lentz) und ihr Quantil per Bisektion.
     Der i-te von n geordneten Werten einer Gleichverteilung folgt Beta(i, n − i + 1); über die Umkehrfunktion der
     Normalverteilung ergibt das das punktweise 95-%-Band für den i-ten Punkt. */
  const lnGamma = (x) => {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + 0.5) * Math.log(t);
    c.forEach((v) => { y += 1; s += v / y; });
    return -t + Math.log(2.5066282746310005 * s / x);
  };
  const betaKB = (a, b, x) => {
    const W = 1e-300, qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < W) d = W; d = 1 / d; let h = d;
    for (let m = 1; m <= 400; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < W) d = W; c = 1 + aa / c; if (Math.abs(c) < W) c = W; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < W) d = W; c = 1 + aa / c; if (Math.abs(c) < W) c = W; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-14) break;
    }
    return h;
  };
  const betaI = (a, b, x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betaKB(a, b, x) / a : 1 - bt * betaKB(b, a, 1 - x) / b;
  };
  const betaQ = (q, a, b) => { let lo = 0, hi = 1; for (let k = 0; k < 52; k++) { const m = (lo + hi) / 2; if (betaI(a, b, m) < q) lo = m; else hi = m; } return (lo + hi) / 2; };
  /* Band per Simulation: R Stichproben aus n Standardnormalwerten, je Rang das 2,5- und das 97,5-%-Quantil */
  const simBand = (n, seed, R) => {
    const r = zufall(seed), nv = () => { const u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const M = GS.range(n).map(() => new Float64Array(R));
    for (let k = 0; k < R; k++) { const s = new Float64Array(n); for (let i = 0; i < n; i++) s[i] = nv(); s.sort(); for (let i = 0; i < n; i++) M[i][k] = s[i]; }
    const q = (a, p) => { const h = (R - 1) * p, f = Math.floor(h); return a[f] + (h - f) * (a[Math.min(R - 1, f + 1)] - a[f]); };
    return M.map((a) => { a.sort(); return [q(a, 0.025), q(a, 0.975)]; });
  };
  const raute = (cx, cy, d) => [[cx, cy - d], [cx + d, cy], [cx, cy + d], [cx - d, cy]];

  const QQ = [
    ['02.01.2025', -0.71], ['03.01.2025', -0.25], ['06.01.2025', -0.23], ['07.01.2025', 0.12], ['08.01.2025', 0.46], ['09.01.2025', -0.18],
    ['10.01.2025', 0.24], ['13.01.2025', -4.22], ['14.01.2025', -0.58], ['15.01.2025', 0.27], ['16.01.2025', 1], ['17.01.2025', -0.65],
    ['20.01.2025', 0.49], ['21.01.2025', 0.11], ['22.01.2025', 0.62], ['23.01.2025', -0.36], ['24.01.2025', 0.33], ['27.01.2025', 2.03],
    ['28.01.2025', 0.33], ['29.01.2025', -0.08], ['30.01.2025', 0.78], ['31.01.2025', -0.72], ['03.02.2025', -0.24], ['04.02.2025', -1.76],
    ['05.02.2025', -0.43], ['06.02.2025', -1.28], ['07.02.2025', 0.94], ['10.02.2025', 1.91], ['11.02.2025', 0.2], ['12.02.2025', 1.89],
    ['13.02.2025', -1.48], ['14.02.2025', 0.95], ['17.02.2025', 0.51], ['18.02.2025', 1.23], ['19.02.2025', -0.24], ['20.02.2025', 0.04],
    ['21.02.2025', -0.35], ['24.02.2025', -0.31], ['25.02.2025', -2.1], ['26.02.2025', 0.11], ['27.02.2025', 1.95], ['28.02.2025', -0.06],
    ['03.03.2025', -1.14], ['04.03.2025', -1.04], ['05.03.2025', 0.24], ['06.03.2025', -1.14], ['07.03.2025', -0.08], ['10.03.2025', 0.2],
    ['11.03.2025', -1.3], ['12.03.2025', 0.41], ['13.03.2025', -0.42], ['14.03.2025', 0.49], ['17.03.2025', -0.55], ['18.03.2025', 0.15],
    ['19.03.2025', -1.13], ['20.03.2025', 0.12], ['21.03.2025', 4.71], ['24.03.2025', -0.27], ['25.03.2025', -0.37], ['26.03.2025', 0.05],
    ['27.03.2025', 0.74], ['28.03.2025', -5.65], ['31.03.2025', -0.2], ['01.04.2025', -1.21], ['02.04.2025', 0.7], ['03.04.2025', -0.53],
    ['04.04.2025', -0.8], ['07.04.2025', -0.68], ['08.04.2025', 1.16], ['09.04.2025', 0.39], ['10.04.2025', 0.36], ['11.04.2025', 1.36],
    ['14.04.2025', -0.1], ['15.04.2025', -0.6], ['16.04.2025', -0.97], ['17.04.2025', -3.11], ['22.04.2025', -0.4], ['23.04.2025', 0.42],
    ['24.04.2025', 0.55], ['25.04.2025', -1.83], ['28.04.2025', -1.52], ['29.04.2025', 0.81], ['30.04.2025', 0.05], ['02.05.2025', -1.03],
    ['05.05.2025', -0.11], ['06.05.2025', -0.21], ['07.05.2025', -0.47], ['08.05.2025', 0.82], ['09.05.2025', 1.08], ['12.05.2025', 1.11],
    ['13.05.2025', -1.61], ['14.05.2025', -0.1], ['15.05.2025', 0.18], ['16.05.2025', 1.07], ['19.05.2025', 0.37], ['20.05.2025', 0.21],
    ['21.05.2025', -0.93], ['22.05.2025', -0.78], ['23.05.2025', 0.96], ['26.05.2025', 0.67], ['27.05.2025', -0.67], ['28.05.2025', 0.35],
    ['29.05.2025', 0.13], ['30.05.2025', 0.03], ['02.06.2025', -0.31], ['03.06.2025', -0.08], ['04.06.2025', -0.05], ['05.06.2025', 0.13],
    ['06.06.2025', -0.2], ['09.06.2025', 0.27], ['10.06.2025', 0.83], ['11.06.2025', -0.74], ['12.06.2025', -0.91], ['13.06.2025', 0.66],
    ['16.06.2025', -0.17], ['17.06.2025', 1.65], ['18.06.2025', 1], ['19.06.2025', -0.79], ['20.06.2025', -0.49], ['23.06.2025', -0.26],
    ['24.06.2025', -1.73], ['25.06.2025', -0.91], ['26.06.2025', 0.78], ['27.06.2025', 0.61], ['30.06.2025', 0.56], ['01.07.2025', 0.06],
    ['02.07.2025', -0.08], ['03.07.2025', 0.17], ['04.07.2025', -0.54], ['07.07.2025', 0.5], ['08.07.2025', 0.81], ['09.07.2025', 0.35],
    ['10.07.2025', -1.89], ['11.07.2025', 0.42], ['14.07.2025', 2.03], ['15.07.2025', 0.83], ['16.07.2025', -0.41], ['17.07.2025', 0.46],
    ['18.07.2025', -0.54], ['21.07.2025', -0.19], ['22.07.2025', 2.2], ['23.07.2025', -0.77], ['24.07.2025', 0.1], ['25.07.2025', -0.85],
    ['28.07.2025', -2.46], ['29.07.2025', 0.7], ['30.07.2025', 0.66], ['31.07.2025', 0.04], ['01.08.2025', -0.42], ['04.08.2025', 0.34],
    ['05.08.2025', 0.48], ['06.08.2025', -5.22], ['07.08.2025', 0.34], ['08.08.2025', 0.53], ['11.08.2025', -1.08], ['12.08.2025', 0.61],
    ['13.08.2025', 1.25], ['14.08.2025', 0.32], ['15.08.2025', 1], ['18.08.2025', -1.02], ['19.08.2025', 0.51], ['20.08.2025', 0.85],
    ['21.08.2025', 0.23], ['22.08.2025', 3.3], ['25.08.2025', 0.21], ['26.08.2025', 1.1], ['27.08.2025', 0.79], ['28.08.2025', -0.62],
    ['29.08.2025', 0.61], ['01.09.2025', 0.15], ['02.09.2025', 1.89], ['03.09.2025', 1.21], ['04.09.2025', 1], ['05.09.2025', -0.51],
    ['08.09.2025', 2.76], ['09.09.2025', 1.94], ['10.09.2025', 0.28], ['11.09.2025', 0.65], ['12.09.2025', 0.61], ['15.09.2025', 0.81],
    ['16.09.2025', 1.66], ['17.09.2025', 2.18], ['18.09.2025', -0.6], ['19.09.2025', -1.89], ['22.09.2025', 1.52], ['23.09.2025', 0.36],
    ['24.09.2025', 0.1], ['25.09.2025', 0.15], ['26.09.2025', 0.39], ['29.09.2025', -0.18], ['30.09.2025', -0.31], ['01.10.2025', -0.89],
    ['02.10.2025', -1.06], ['03.10.2025', -1.21], ['06.10.2025', 0.86], ['07.10.2025', -0.93], ['08.10.2025', 0.45], ['09.10.2025', 0.51],
    ['10.10.2025', -0.96], ['13.10.2025', 0.64], ['14.10.2025', -0.57], ['15.10.2025', 0.14], ['16.10.2025', 0], ['17.10.2025', -0.16],
    ['20.10.2025', 0.23], ['21.10.2025', 1.03], ['22.10.2025', 0.63], ['23.10.2025', 0.33], ['24.10.2025', 0.38], ['27.10.2025', -1.68],
    ['28.10.2025', -1.01], ['29.10.2025', -0.19], ['30.10.2025', 0.08], ['31.10.2025', 0.17], ['03.11.2025', -1.51], ['04.11.2025', -1.05],
    ['05.11.2025', 1.08], ['06.11.2025', -0.89], ['07.11.2025', 0.91], ['10.11.2025', 0.56], ['11.11.2025', -1.16], ['12.11.2025', 0.19],
    ['13.11.2025', -0.68], ['14.11.2025', -0.2], ['17.11.2025', 1.66], ['18.11.2025', 1.07], ['19.11.2025', -0.48], ['20.11.2025', 0.04],
    ['21.11.2025', 0.12], ['24.11.2025', -0.71], ['25.11.2025', -0.21], ['26.11.2025', 0.5], ['27.11.2025', -1.54], ['28.11.2025', 0.61],
    ['01.12.2025', 0.73], ['02.12.2025', 0.08], ['03.12.2025', -1.92], ['04.12.2025', -0.9], ['05.12.2025', 0.61], ['08.12.2025', 1.01],
    ['09.12.2025', -0.19], ['10.12.2025', 0.71], ['11.12.2025', -0.41], ['12.12.2025', -0.18], ['15.12.2025', 0.91], ['16.12.2025', -0.63],
    ['17.12.2025', 0.19], ['18.12.2025', -0.11], ['19.12.2025', 3.12], ['22.12.2025', 0.81]
  ];

  GS.modul({
    key: 'qqplot', gruppe: 'verteilung', name: 'Abweichung von der Normalverteilung (Q-Q-Diagramm)', symbol: 'kennzahl', schraegErlaubt: true,
    kurz: 'Jeder Messwert als Punkt gegen den Wert, den eine Normalverteilung an seinem Rang erwarten lässt: Auf der Linie wäre alles normal, Abweichungen an den Enden zeigen dicke oder dünne Ränder und Schiefe. Mit punktweisem 95-%-Band, Schiefe, Wölbung, Jarque-Bera-Test, Anteil jenseits von zwei und drei Standardabweichungen und einem kleinen Histogramm zum Vergleich.',
    daten: { spalten: [{ k: 'datum', label: 'Datum (optional)', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }, { k: 'name', label: 'Name (optional)', typ: 'text' }] },
    felder: [
      { k: 'band', typ: 'bool', label: '95-%-Band der Normalverteilung', std: true },
      { k: 'verfahren', typ: 'auswahl', label: 'Band berechnen', std: 'exakt', opt: [['exakt', 'Exakt aus Ordnungsstatistiken'], ['simulation', 'Simulation mit Startwert']] },
      { k: 'startwert', typ: 'zahl', label: 'Startwert des Zufalls', std: 1, hilfe: 'nur für die Simulation' },
      { k: 'extreme', typ: 'zahl', label: 'Beschriftete Extremwerte', std: 4, hilfe: '0 bis 10' },
      F.einheit('zum Beispiel %, Euro'), F.dec],
    plaene: [['std', 'Bezugslinie, Werte auf der Linie, gemessene Lage, Band, Ränder'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Extreme Tagesrenditen kamen fast sechsmal so oft vor wie bei einer Normalverteilung',
      untertitel: 'Tägliche Rendite eines Aktienfonds in Prozent an 250 Handelstagen 2025, als extrem gelten Ausschläge über drei Standardabweichungen', quelle: 'Fondsdaten, Beispieldaten',
      felder: { band: true, verfahren: 'exakt', startwert: 1, extreme: 4, einheit: '%' },
      daten: { spalten: [{ k: 'datum', label: 'Handelstag', typ: 'text' }, { k: 'wert', label: 'Tagesrendite in %', typ: 'zahl' }], zeilen: QQ }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      const sp = B.spalten(), hat = (k) => sp.some((s) => s.k === k);
      if (!hat('wert')) return B.warnung('Spalte „{s}“ fehlt: Ohne Messwerte gibt es nichts zu vergleichen.', { s: 'wert' });
      const alle = B.zeilen(), roh = alle.filter((r) => !GS.fehlt(r.wert)); B.luecke(alle.length - roh.length);
      const unz = roh.filter((r) => !GS.isNum(r.wert)).length;
      if (unz) warnN(B, unz, 'Ein Wert ist keine Zahl und bleibt unberücksichtigt.', '{n} Werte sind keine Zahlen und bleiben unberücksichtigt.');
      let P = roh.filter((r) => GS.isNum(r.wert)).map((r) => ({ r, v: GS.num(r.wert) }));
      if (P.length < 5) return B.warnung('Mindestens fünf Werte nötig, vorhanden: {n}.', { n: P.length });
      const MAXN = 2000; if (P.length > MAXN) { B.warnung('Ausgewertet werden die letzten {m} von {n} Werten.', { m: MAXN, n: P.length }); P = P.slice(-MAXN); }
      /* Momente, Quartile, Blom-Quantile */
      P.sort((a, b) => a.v - b.v);
      const n = P.length, x = P.map((p) => p.v), mean = GS.sum(x) / n, dv = x.map((v) => v - mean), m2 = GS.sum(dv.map((d) => d * d)) / n;
      if (!(m2 > 1e-18 * Math.max(1, mean * mean))) return B.warnung('Alle Werte sind gleich: Ohne Streuung lässt sich nichts vergleichen.');
      const m3 = GS.sum(dv.map((d) => d * d * d)) / n, m4 = GS.sum(dv.map((d) => d * d * d * d)) / n;
      const sd = Math.sqrt(m2 * n / (n - 1)), g1 = m3 / Math.pow(m2, 1.5), g2 = m4 / (m2 * m2) - 3, JB = n / 6 * (g1 * g1 + g2 * g2 / 4), pJB = Math.exp(-JB / 2);
      if (n < 20) B.warnung('Mit {n} Werten sind Schiefe, Wölbung und der Jarque-Bera-Test nur grobe Anhaltspunkte.', { n });
      const qu = (p) => { const h = (n - 1) * p, f = Math.floor(h); return x[f] + (h - f) * (x[Math.min(n - 1, f + 1)] - x[f]); };
      const Q1 = qu(0.25), Q3 = qu(0.75), zq = normInv(0.75);
      let s = (Q3 - Q1) / (2 * zq), m = (Q1 + Q3) / 2, robust = true;
      if (!(s > 1e-9 * sd)) { s = sd; m = mean; robust = false; B.warnung('Erstes und drittes Quartil sind gleich: Die Bezugslinie folgt Mittelwert und Standardabweichung.'); }
      const z = x.map((_, i) => normInv((i + 1 - 0.375) / (n + 0.25))), lin = (zz) => m + s * zz;
      const k2 = dv.filter((d) => Math.abs(d) > 2 * sd).length, k3 = dv.filter((d) => Math.abs(d) > 3 * sd).length, kO = dv.filter((d) => d > 3 * sd).length, kU = k3 - kO;
      const a2 = k2 / n, a3 = k3 / n, f2 = a2 / E2, f3 = a3 / E3;
      /* Band: exakt aus Ordnungsstatistiken oder per Simulation */
      const sim = B.f('verfahren', 'exakt') === 'simulation', seed = Math.round(B.fn('startwert', 1)) || 1;
      let ZB = null, R = 0;
      if (B.fb('band', true)) {
        if (sim) { R = GS.clamp(Math.round(400000 / n), 200, 2000); ZB = simBand(n, seed, R); }
        else ZB = z.map((_, i) => [normInv(betaQ(0.025, i + 1, n - i)), normInv(betaQ(0.975, i + 1, n - i))]);
      }
      /* auffällig: außerhalb des Bandes (ohne Band: mehr als drei Standardabweichungen vom Mittelwert) */
      const lage = x.map((v, i) => (ZB ? (v < lin(ZB[i][0]) ? -1 : v > lin(ZB[i][1]) ? 1 : 0) : Math.abs(dv[i]) > 3 * sd ? Math.sign(dv[i]) : 0));
      const nAus = lage.filter(Boolean).length, eAus = 0.05 * n;
      /* Formate */
      const dec = leer(B.f('dec', '')) ? Math.min(4, GS.max(x.map((v) => { const t = String(Math.round(v * 10000) / 10000).split('.')[1]; return t ? t.length : 0; }))) : GS.clamp(Math.round(B.fn('dec', 2)), 0, 6);
      const beide = x[0] < 0 && x[n - 1] > 0, fw = (v, d) => GS.mitEinheit((beide ? GS.fmtS : GS.fmt)(v, d == null ? dec : d), ein), dM = Math.min(6, dec + 1);
      const DT = P.map((p) => datum(p.r.datum)), einJahr = DT.every((d) => d) && DT.every((d) => d.j === DT[0].j);
      const tag = (i) => {
        const r = P[i].r; if (hat('name') && !leer(r.name)) return { t: String(r.name), name: true };
        if (leer(r.datum)) return null;
        return { t: einJahr ? B.t('{tt}.{mm}.', { tt: zwei(DT[i].t), mm: zwei(DT[i].m + 1), t: DT[i].t, m: DT[i].m + 1 }) : String(r.datum) };
      };
      const pText = pJB < 0.001 ? B.t('p\u00a0<\u00a0{g}', { g: GS.fmt(0.001, 3) }) : B.t('p\u00a0=\u00a0{p}', { p: GS.fmt(pJB, pJB < 0.01 ? 3 : 2) });
      /* Schritte */
      let sN = 0; const S = { linie: plan ? ++sN : 0, gem: plan ? ++sN : 0 };
      S.band = plan && ZB ? ++sN : 0; S.kern = plan ? ++sN : 0; S.raute = ZB ? S.band : S.kern;
      if (plan) {
        B.schritt(0, B.t('Bezugslinie: so lägen normalverteilte Werte')); B.schritt(S.linie, B.t('Werte der Größe nach, von der Mitte nach außen'));
        B.schritt(S.gem, B.t('Gemessene Lage der Werte')); if (ZB) B.schritt(S.band, B.t('95-%-Band der Normalverteilung')); B.schritt(S.kern, B.t('Ränder und Kennzahlen'));
      }
      /* Kernsatz: dicke Ränder (drei Standardabweichungen) oder Anteil jenseits von zwei Standardabweichungen, dazu Form und Test */
      /* Urteil mit Signifikanz: Zahl jenseits von zwei und drei Standardabweichungen gegen Poisson (zweiseitig 5 %),
         Schiefe und Wölbung gegen ihren Standardfehler (doppelter Standardfehler und eine Mindestgröße) */
      const poisLe = (k, l) => { let su = 0; for (let j = 0; j <= k; j++) su += Math.exp(-l + j * Math.log(l) - lnGamma(j + 1)); return Math.min(1, su); };
      const poisGe = (k, l) => (k <= 0 ? 1 : 1 - poisLe(k - 1, l));
      const r2 = poisGe(k2, n * E2) < 0.025 ? 1 : poisLe(k2, n * E2) < 0.025 ? -1 : 0, r3 = poisGe(k3, n * E3) < 0.025 ? 1 : poisLe(k3, n * E3) < 0.025 ? -1 : 0;
      const se1 = Math.sqrt(6 * n * (n - 1) / ((n - 2) * (n + 1) * (n + 3))), se2 = 2 * se1 * Math.sqrt((n * n - 1) / ((n - 3) * (n + 5)));
      const randArt = g2 >= 0.5 && g2 > 2 * se2 ? 1 : g2 <= -0.5 && g2 < -2 * se2 ? -1 : 0, schiefArt = Math.abs(g1) >= 0.2 && Math.abs(g1) > 2 * se1 ? Math.sign(g1) : 0;
      const dick = r3 > 0 && k3 >= 2;
      const rand = randArt > 0 ? B.t('Die Ränder sind dicker als bei einer Normalverteilung') : randArt < 0 ? B.t('Die Ränder sind dünner als bei einer Normalverteilung') : B.t('Die Ränder entsprechen etwa einer Normalverteilung');
      const schief = !schiefArt ? B.t('nahezu symmetrisch') : g1 <= -0.5 ? B.t('linksschief') : g1 >= 0.5 ? B.t('rechtsschief') : g1 < 0 ? B.t('leicht linksschief') : B.t('leicht rechtsschief');
      const tForm = B.t('{r} (Wölbung {k}), die Verteilung ist {s} (Schiefe {g}).', { r: rand, k: GS.fmtS(g2, 1), s: schief, g: GS.fmtS(g1, 2) });
      const tTest = B.t(pJB < 0.05 ? 'Der Jarque-Bera-Test verwirft die Normalverteilung ({p}).' : 'Der Jarque-Bera-Test spricht nicht gegen eine Normalverteilung ({p}).', { p: pText });
      const t3 = B.tn(k3, 'Jenseits von drei Standardabweichungen liegt ein Wert von {m} ({a} statt {b}).', 'Jenseits von drei Standardabweichungen liegen {n} von {m} Werten ({a} statt {b}).', { m: GS.fmt(n), a: pz(a3), b: pz(E3, 2) });
      const t1 = dick ? B.t('so viele Werte wie bei einer Normalverteilung liegen mehr als drei Standardabweichungen vom Mittelwert entfernt: {k} von {n} ({a} statt {b}).', { k: GS.fmt(k3), n: GS.fmt(n), a: pz(a3), b: pz(E3, 2) })
        : B.t('der Werte liegen mehr als zwei Standardabweichungen vom Mittelwert entfernt, bei einer Normalverteilung wären es {b}.', { b: pz(E2, 2) });
      const texte = (dick ? [[t1, tTest, tForm], [t1, tTest], [t1]] : [[t1, tForm, tTest, t3], [t1, tForm, tTest], [t1, tForm], [t1]]).map((a) => a.join(' '));
      const kTip = GS.tip(B.t('Ränder im Vergleich zur Normalverteilung'), [B.t('Jenseits von ±2 σ: {a} statt {b}', { a: pz(a2), b: pz(E2, 2) }), B.t('Jenseits von ±3 σ: {a} statt {b}', { a: pz(a3), b: pz(E3, 2) }), B.t('Jarque-Bera {j}, {p}', { j: GS.fmt(JB, 1), p: pText })]);
      const box0 = B.box;
      const kopfMoeglich = box0.h >= 300;
      if (kopfMoeglich) kopf(B, { st: S.kern, zahlText: dick ? B.t('{f}-mal', { f: GS.fmt(f3, 1) }) : pz(a2), zahl: dick ? { wert: f3, dec: 1, suffix: B.t('-mal') } : { wert: a2 * 100, dec: 1, suffix: GS.einheitSuffix('%') },
        farbe: dick ? GS.textFarbe(T.c.accent, T) : 'title', texte, modus: box0.h < 520 && box0.w >= 1000 ? 'kurz' : 'voll', ml: box0.w < 1000 ? (box0.h < 760 ? 4 : 6) : undefined, tip: kTip });
      const box = B.box, breit = box.w >= 1250;
      /* Kennzahlen: gemessen und erwartet */
      const mk = (a, b) => GS.tip(a, b);
      const ROWS = [
        { id: 'schiefe', l: B.t('Schiefe'), v: GS.fmtS(g1, 2), e: GS.fmt(0, 0), p: schiefArt, prio: 4,
          tip: mk(B.t('Schiefe'), [B.t('drittes standardisiertes Moment'), B.t('negativ: längerer Rand nach unten, positiv: nach oben')]) },
        { id: 'woelbung', l: B.t('Wölbung'), v: GS.fmtS(g2, 2), e: GS.fmt(0, 0), p: randArt, prio: 3,
          tip: mk(B.t('Wölbung (Exzess-Kurtosis)'), [B.t('viertes standardisiertes Moment minus 3'), B.t('positiv: dicke Ränder, negativ: dünne Ränder')]) },
        { id: 'r2', l: B.t('Jenseits von ±2 σ'), v: pz(a2), e: pz(E2, 2), p: r2, prio: 2, hl: !dick,
          tip: mk(B.t('Mehr als zwei Standardabweichungen vom Mittelwert'), [B.t('{k} von {n} Werten', { k: GS.fmt(k2), n: GS.fmt(n) }), B.t('{f}-mal so viele wie bei Normalverteilung', { f: GS.fmt(f2, 1) })]) },
        { id: 'r3', l: B.t('Jenseits von ±3 σ'), v: pz(a3), e: pz(E3, 2), p: r3, prio: 1, hl: dick,
          tip: mk(B.t('Mehr als drei Standardabweichungen vom Mittelwert'), [B.t('{k} von {n} Werten', { k: GS.fmt(k3), n: GS.fmt(n) }), B.t('{f}-mal so viele wie bei Normalverteilung', { f: GS.fmt(f3, 1) })]) },
        ZB ? { id: 'band', l: B.t('Außerhalb des Bandes'), v: GS.fmt(nAus), e: B.t('etwa {e}', { e: GS.fmt(eAus, 0) }), p: nAus >= 2 * eAus && nAus >= 5 ? 1 : 0, prio: 5,
          tip: mk(B.t('Punkte außerhalb des 95-%-Bandes'), [B.t('{a} unter, {b} über dem Band', { a: GS.fmt(lage.filter((q) => q < 0).length), b: GS.fmt(lage.filter((q) => q > 0).length) }), B.t('bei Normalverteilung im Mittel 5 % der Punkte')]) } : null,
        { id: 'jb', l: B.t('Jarque-Bera-Test'), v: pText, e: B.t('über {p}', { p: GS.fmt(0.05, 2) }), p: 0, prio: 6,
          tip: mk(B.t('Jarque-Bera-Test auf Normalverteilung'), [B.t('Prüfgröße {j} aus Schiefe und Wölbung', { j: GS.fmt(JB, 1) }), B.t('p aus der Chi-Quadrat-Verteilung mit zwei Freiheitsgraden')]) }
      ].filter(Boolean);
      const rowH = Math.round(lab * 1.55), headH = Math.round(sm * 1.6), hv = B.t('Gemessen'), he = B.t('Erwartet');
      const tabMass = (rs, tw) => {
        const iw = tw - 24, vW = Math.max(GS.textW(hv, sm, 400, T), GS.max(rs.map((r) => GS.textW(r.v, lab, 700, T) + (r.p ? 22 : 0)))) + 16;
        const eW = Math.max(GS.textW(he, sm, 400, T), GS.max(rs.map((r) => GS.textW(r.e, sm, 400, T)))) + 4, lW = iw - vW - eW;
        const hs = rs.map((r) => Math.max(rowH, Math.min(2, B.mass(r.l, sm, 400, lW - 8).lines) * sm * 1.2 + 12));
        return { iw, vW, eW, lW, hs, h: headH + GS.sum(hs) };
      };
      const waehle = (k) => ROWS.filter((r) => ROWS.slice().sort((p, q) => p.prio - q.prio).slice(0, k).includes(r));
      /* Histogramm: Höhe der Begleittexte */
      const capT = B.t('Mittelwert {m}, Standardabweichung {s}', { m: fw(mean, dM), s: GS.mitEinheit(GS.fmt(sd, dM), ein) });
      const histRest = (w) => sm * 1.5 + sm * 1.7 + Math.min(3, B.mass(capT, sm, 400, w).lines) * sm * 1.25 + 4;
      /* Aufteilung: breit rechts eine Spalte, sonst ein Streifen unter dem Diagramm */
      const eng = box.h < 280, achsH = sm * 1.3 + 14 + sm * 1.3 + 8, kopfZ = eng ? sm * 1.4 : sm * 1.9, minP = Math.max(220, box.h * 0.45);
      let colW = 0, rows = ROWS, histH = 0, stripH = 0, histW = 0;
      if (breit) {
        colW = GS.clamp(Math.round(box.w * 0.29), 360, 460);
        while (rows.length > 2 && tabMass(rows, colW).h > box.h) rows = waehle(rows.length - 1);
        const rest = box.h - tabMass(rows, colW).h - 34 - histRest(colW);
        histH = rest >= 90 ? Math.min(230, rest) : 0; histW = colW;
      } else {
        const frei = box.h - minP - achsH - kopfZ;
        const twS = box.w >= 640 ? box.w - Math.round(box.w * 0.42) - 36 : box.w;
        let k = rows.length; while (k > 2 && tabMass(waehle(k), twS).h + 24 > frei) k--;
        if (tabMass(waehle(k), twS).h + 24 <= frei) {
          rows = waehle(k); stripH = tabMass(rows, twS).h + 24;
          histW = box.w >= 640 ? Math.round(box.w * 0.42) : 0;
          if (histW) { histH = stripH - 24 - histRest(histW); if (histH < 70) { histH = 0; histW = 0; stripH = tabMass(rows, box.w).h + 24; } }
        } else rows = [];
      }
      /* Maßstäbe */
      const xd = Math.max(2.3, Math.abs(z[0]) + 0.25);
      let lo = Math.min(x[0], lin(-xd), mean - 3.2 * sd), hi = Math.max(x[n - 1], lin(xd), mean + 3.2 * sd);
      if (ZB) { lo = Math.min(lo, lin(ZB[0][0])); hi = Math.max(hi, lin(ZB[n - 1][1])); }
      const yt0 = GS.ticks(lo, hi, 6), fy = (t) => GS.fmt(t, GS.decFor(yt0)), tickW = GS.max(yt0.map((t) => GS.textW(fy(t), sm, 400, T))) + 22;
      const x0 = box.x + tickW, x1 = box.x + box.w - (breit ? colW + 56 : 0) - 8;
      const xTit = B.t('Erwartet bei Normalverteilung (Standardabweichungen)'), xTitL = eng ? 0 : Math.min(2, B.mass(xTit, sm, 400, x1 - x0).lines);
      const pTop = box.y + kopfZ, pBot = box.y + box.h - stripH - (sm * 1.3 + 14) - xTitL * sm * 1.25 - 6;
      const padPx = sm * 1.1, pad = (hi - lo) * padPx / Math.max(40, pBot - pTop - 2 * padPx), yD0 = lo - pad, yD1 = hi + pad, ysk = GS.lin(yD0, yD1, pBot, pTop), xs = GS.lin(-xd, xd, x0, x1);
      const yt = GS.ticks(yD0, yD1, Math.max(3, Math.round((pBot - pTop) / 70))), fyt = (t) => GS.fmt(t, GS.decFor(yt));
      const b0 = { st: 0, dim: false };
      /* Achsen und Raster */
      GS.achsTitel(B, ein ? B.t('{w} in {e}', { w: B.t('Gemessen'), e: ein }) : B.t('Gemessen'), box.x, box.y, { id: 'ytitel' });
      yt.forEach((t, i) => B.line(Object.assign({ id: 'gr:' + i, role: 'achse', x1: x0, y1: ysk(t), x2: x1, y2: ysk(t), stroke: 'line', sw: 1, ef: 'einblenden' }, b0)));
      GS.wertAchse(B, ysk, x0, yt, { fmt: fyt, marke: false, id: 'yt' });
      const zt = GS.range(2 * Math.floor(xd) + 1).map((k) => k - Math.floor(xd));
      zt.forEach((t, i) => {
        B.line(Object.assign({ id: 'gz:' + i, role: 'achse', x1: xs(t), y1: pTop, x2: xs(t), y2: pBot, stroke: 'line', sw: t === 0 ? 1.5 : 1, ef: 'einblenden' }, b0));
        B.text(Object.assign({ id: 'xt:' + i, role: 'achse', x: xs(t), y: pBot + 10, anchor: 'middle', text: t === 0 ? GS.fmt(0, 0) : GS.fmtS(t, 0), size: sm, color: 'muted', ef: 'einblenden' }, b0));
      });
      B.line(Object.assign({ id: 'xbasis', role: 'achse', x1: x0, y1: pBot, x2: x1, y2: pBot, stroke: 'achse', sw: 1.5, ef: 'einblenden' }, b0));
      if (!eng) B.text(Object.assign({ id: 'xtitel', role: 'achse', x: (x0 + x1) / 2, y: pBot + sm * 1.3 + 14, anchor: 'middle', text: xTit, size: sm, color: 'muted', maxW: x1 - x0, maxLines: 2, ef: 'einblenden' }, b0));
      /* Belegte Flächen für Beschriftungen: Punkte, Linie, andere Beschriftungen */
      const rp = GS.clamp(6.5 - n / 150, 2.5, 6), rd = rp + 2.5, PK = x.map((v, i) => [xs(z[i]), ysk(v)]), belegt = [], linien = [];
      const kreuzt = (l, r) => { for (let q = 0; q <= 20; q++) { const t = q / 20, X = l[0] + (l[2] - l[0]) * t, Y = l[1] + (l[3] - l[1]) * t; if (X > r.x - 3 && X < r.x + r.w + 3 && Y > r.y - 3 && Y < r.y + r.h + 3) return true; } return false; };
      const lSeite = (X, Y) => Math.sign(Y - ysk(lin(xs.inv(X))));
      const frei = (tx, ty, w, h, o) => {
        o = o || {};
        if (tx < x0 + 4 || tx + w > x1 - 2 || ty < pTop || ty + h > pBot - 4) return false;
        if (belegt.some((r) => !(o.ohneStreifen && r.streifen) && tx < r.x + r.w + 8 && tx + w + 8 > r.x && ty < r.y + r.h + 4 && ty + h + 4 > r.y)) return false;
        if (linien.some((l) => kreuzt(l, { x: tx, y: ty, w, h }))) return false;
        if (!o.ohneLinie) { const ya = ysk(lin(xs.inv(tx))), yb = ysk(lin(xs.inv(tx + w))); if (Math.min(ya, yb) - 6 < ty + h && Math.max(ya, yb) + 6 > ty) return false; }
        const rr = rd + 3;
        return !PK.some(([px, py], i) => (o.ausser !== i) && px > tx - rr && px < tx + w + rr && py > ty - rr && py < ty + h + rr);
      };
      /* Band */
      const bandAn = (zz, k) => { let i = 0; while (i < n - 1 && z[i + 1] < zz) i++; const j = Math.min(n - 1, i + 1), f = z[j] > z[i] ? GS.clamp((zz - z[i]) / (z[j] - z[i]), 0, 1) : 0; return lin(ZB[i][k] + (ZB[j][k] - ZB[i][k]) * f); };
      if (ZB) {
        const cy = (v) => ysk(GS.clamp(v, yD0, yD1)), up = z.map((zz, i) => [xs(zz), cy(lin(ZB[i][1]))]), dn = z.map((zz, i) => [xs(zz), cy(lin(ZB[i][0]))]);
        const bTip = GS.tip(B.t('95-%-Band der Normalverteilung'), [B.t('punktweise: Jeder Punkt läge bei Normalverteilung mit 95 % Wahrscheinlichkeit darin'), sim ? B.t('aus {r} simulierten Stichproben, Startwert {s}', { r: GS.fmt(R), s: seed }) : B.t('exakt aus der Verteilung der Ordnungsstatistiken')]);
        const bS = { st: S.band, dim: false };
        B.poly(Object.assign({ id: 'band', pts: up.concat(dn.slice().reverse()), closed: true, fill: GS.mix(T.c.primary, T.c.bg, 0.84), stroke: null, ord: 0, ef: 'einblenden', tip: bTip }, bS));
        B.poly(Object.assign({ id: 'band:o', pts: up, stroke: GS.mix(T.c.primary, T.c.bg, 0.45), sw: 1.2, ord: 0, ef: 'zeichnen' }, bS));
        B.poly(Object.assign({ id: 'band:u', pts: dn, stroke: GS.mix(T.c.primary, T.c.bg, 0.45), sw: 1.2, ord: 0, ef: 'zeichnen' }, bS));
      }
      /* Bezugslinie durch die Quartile */
      const zLo = Math.max(-xd, (yD0 - m) / s), zHi = Math.min(xd, (yD1 - m) / s);
      const refTip = GS.tip(B.t('Bezugslinie'), [robust ? B.t('durch erstes und drittes Quartil ({a} und {b})', { a: fw(Q1), b: fw(Q3) }) : B.t('aus Mittelwert und Standardabweichung'), B.t('eine Standardabweichung entspricht {s}', { s: GS.mitEinheit(GS.fmt(s, dM), ein) })]);
      B.line({ id: 'ref', x1: xs(zLo), y1: ysk(lin(zLo)), x2: xs(zHi), y2: ysk(lin(zHi)), stroke: 'text', sw: 2.5, st: 0, ord: 1, ef: 'zeichnen', tip: refTip });
      /* Punkte: zuerst auf der Linie (so lägen sie bei Normalverteilung), dann an ihrer gemessenen Lage; auffällige als Raute */
      const mid = (n - 1) / 2;
      P.forEach((p, i) => {
        const cx = PK[i][0], cy = PK[i][1], cyL = ysk(lin(z[i])), d = mid ? Math.abs(i - mid) / mid : 0, auff = lage[i] !== 0, tg = tag(i);
        const zl = [B.t('Gemessen: {v}', { v: fw(x[i]) }), B.t('Erwartet bei Normalverteilung: {v}', { v: fw(lin(z[i])) }), B.t('Rang {r} von {n}, {z} Standardabweichungen', { r: GS.fmt(i + 1), n: GS.fmt(n), z: GS.fmtS(z[i], 2) })];
        if (ZB) zl.push(B.t('95-%-Band: {a} bis {b}', { a: fw(lin(ZB[i][0])), b: fw(lin(ZB[i][1])) }));
        const tip = GS.tip(tg ? tg.t : B.t('Wert {r} von {n}', { r: GS.fmt(i + 1), n: GS.fmt(n) }), zl), bind = D.cellBind(p.r, B, 'wert');
        if (!(auff && !plan)) B.circle({ id: 'p:' + i, cx, cy: plan ? cyL : cy, r: rp, fill: 'primary', stroke: 'bg', sw: 1, st: S.linie, ord: 2, dl: plan ? d * 1.1 : 0, ef: 'einblenden',
          zv: plan ? { [S.gem]: { cy } } : undefined, zvdl: plan ? d * 0.6 : undefined, aus: auff && plan ? S.raute : undefined, tip, bind });
        if (auff) B.poly({ id: 'pd:' + i, pts: raute(cx, cy, rd), closed: true, fill: 'accent', stroke: 'bg', sw: 1, st: S.raute, ord: 3, ef: 'wachsen', ori: 'mitte', dl: plan ? 0.2 + d * 0.4 : 0, tip, bind });
      });
      /* Beschriftung der Bezugslinie: oberhalb links der Linie, sonst unterhalb rechts */
      {
        const t = B.t('So lägen normalverteilte Werte'), tw = GS.textW(t, sm, 700, T) + 4, th = sm * 1.25; let gesetzt = null;
        for (const zz of [-0.4, 0, -0.9, 0.5, -1.4, 1]) {
          const ex = xs(zz), ey = ysk(lin(zz));
          if (frei(ex - 12 - tw, ey - 16 - th, tw, th)) { gesetzt = [ex - 12 - tw, ey - 16 - th]; break; }
          if (frei(ex + 12, ey + 16, tw, th)) { gesetzt = [ex + 12, ey + 16]; break; }
        }
        if (gesetzt) { belegt.push({ x: gesetzt[0], y: gesetzt[1], w: tw, h: th }); B.text(Object.assign({ id: 'ref:t', x: gesetzt[0], y: gesetzt[1], w: tw, text: t, size: sm, weight: 700, color: 'text', ord: 2, ef: 'einblenden', dl: 0.6, maxLines: 1, tip: refTip }, b0)); }
      }
      /* Beschriftung des Bandes: unter dem unteren Rand rechts */
      if (ZB) {
        const t = B.t('95-%-Band der Normalverteilung'), tw = GS.textW(t, sm, 400, T) + 4, th = sm * 1.25;
        for (const zz of [1, 0.5, 1.5, 0, 2]) {
          const tx = xs(zz) + 8, ty = ysk(bandAn(zz, 0)) + 12;
          if (frei(tx, ty, tw, th)) { belegt.push({ x: tx, y: ty, w: tw, h: th }); B.text({ id: 'band:t', x: tx, y: ty, w: tw, text: t, size: sm, color: 'muted', st: S.band, ord: 1, ef: 'einblenden', dl: 0.4, maxLines: 1, dim: false }); break; }
        }
      }
      /* Mittelwert ± drei Standardabweichungen: gestrichelt, mit Zahl der Werte jenseits */
      const sK = { st: S.kern, dim: false };
      [[1, kO, 'o'], [-1, kU, 'u']].forEach(([vz, kk, id]) => {
        const v = mean + vz * 3 * sd; if (v < yD0 || v > yD1) return;
        const y = ysk(v), t = vz > 0 ? B.t('+3 Standardabweichungen: {w}', { w: B.tn(kk, '1 Wert darüber', '{n} Werte darüber') }) : B.t('−3 Standardabweichungen: {w}', { w: B.tn(kk, '1 Wert darunter', '{n} Werte darunter') });
        const tw = GS.textW(t, sm, 400, T) + 4, th = sm * 1.25;
        B.line(Object.assign({ id: 'sg:' + id, x1: x0, y1: y, x2: x1, y2: y, stroke: 'muted', sw: 1.5, dash: 'fein', ord: 0, ef: 'aufdecken', ori: vz > 0 ? 'links' : 'rechts' }, sK));
        const kand = vz > 0 ? [[x0 + 8, y - 6 - th], [x0 + 8, y + 6]] : [[x1 - 8 - tw, y + 6], [x1 - 8 - tw, y - 6 - th]];
        const wahl = kand.find((c) => frei(c[0], c[1], tw, th));
        if (wahl) { belegt.push({ x: wahl[0], y: wahl[1], w: tw, h: th }); B.text(Object.assign({ id: 'sg:' + id + ':t', x: wahl[0], y: wahl[1], w: tw, text: t, size: sm, color: 'muted', ord: 1, ef: 'einblenden', maxLines: 1 }, sK)); }
        belegt.push({ x: x0, y: y - 2, w: x1 - x0, h: 4, streifen: true });
      });
      /* Extremwerte beschriften (größter Abstand zum Mittelwert) */
      const nEx = GS.clamp(Math.round(B.fn('extreme', 4)), 0, 10);
      /* je Seite eine Spalte neben dem äußersten Punkt der Gruppe, entzerrt, mit Verbindungslinie, wo das Etikett nicht direkt am Punkt steht */
      const exIdx = GS.range(n).sort((a, b) => Math.abs(dv[b]) - Math.abs(dv[a])).slice(0, nEx), th = sm * 1.25;
      [-1, 1].forEach((seite) => {
        const grp = exIdx.filter((i) => (dv[i] > 0 ? 1 : -1) === seite);
        if (!grp.length) return;
        const items = grp.map((i) => { const tg = tag(i), t = tg ? B.t(tg.name ? '{v}, {d}' : '{v} am {d}', { v: fw(x[i]), d: tg.t }) : fw(x[i]); const tw = Math.min(GS.textW(t, sm, 700, T) + 4, 320), hh = Math.min(2, B.mass(t, sm, 700, tw).lines) * th; return { i, t, tw, th: hh, y: PK[i][1], h: hh + 2 }; });
        GS.entzerren(items, pTop + th / 2, pBot - 4 - th / 2);
        const xa = seite < 0 ? GS.max(grp.map((i) => PK[i][0])) : GS.min(grp.map((i) => PK[i][0]));
        items.forEach((it) => {
          const [px, py] = PK[it.i], k = exIdx.indexOf(it.i), links = seite > 0, kand = [];
          [[px, py], [xa, it.y]].forEach(([ax, ay]) => [16, 50, 90, 140].forEach((dx) => kand.push({ tx: links ? ax - rd - dx - it.tw : ax + rd + dx, ty: ay - it.th / 2 })));
          const fuehr = (c) => { const lx = links ? c.tx + it.tw + 4 : c.tx - 4, ly = c.ty + it.th / 2; return Math.abs(ly - py) > 3 || Math.abs(lx - px) > rd + 20 ? [links ? px - rd - 2 : px + rd + 2, py, lx, ly] : null; };
          const passt = (c, ohneS) => {
            if (!frei(c.tx, c.ty, it.tw, it.th, { ausser: it.i, ohneStreifen: ohneS })) return false;
            const l = fuehr(c); return !l || (lSeite(l[0], l[1]) === lSeite(l[2], l[3]) && !belegt.some((r) => !r.streifen && kreuzt(l, r)));
          };
          let wahl = null;
          for (const ohneS of [false, true]) { wahl = kand.find((c) => passt(c, ohneS)); if (wahl) break; }
          if (!wahl) return;
          belegt.push({ x: wahl.tx, y: wahl.ty, w: it.tw, h: it.th });
          const lx = links ? wahl.tx + it.tw + 4 : wahl.tx - 4, ly = wahl.ty + it.th / 2, fl = fuehr(wahl);
          if (fl) linien.push(fl);
          if (fl) B.line(Object.assign({ id: 'ex:' + k + ':l', x1: links ? px - rd - 2 : px + rd + 2, y1: py, x2: lx, y2: ly, stroke: 'muted', sw: 1.2, ord: 4, ef: 'zeichnen' }, sK));
          B.text(Object.assign({ id: 'ex:' + k, x: wahl.tx, y: wahl.ty, w: it.tw, text: it.t, size: sm, weight: 700, color: 'text', align: links ? 'right' : 'left', ord: 5, ef: 'einblenden', dl: k * 0.12, maxLines: 2, bind: D.cellBind(P[it.i].r, B, 'wert') }, sK));
        });
      });
      /* Legende rechts in der Titelzeile */
      {
        const lg = ZB ? [{ t: B.t('innerhalb des Bandes'), r: false }, { t: B.t('außerhalb des Bandes'), r: true }] : [{ t: B.t('mehr als drei Standardabweichungen vom Mittelwert'), r: true }];
        const gap = 28, ws = lg.map((q) => 16 + 10 + GS.textW(q.t, sm, 400, T)), tot = GS.sum(ws) + gap * (lg.length - 1);
        let lx = x1 - tot; const cy = box.y + sm * 0.62;
        if (!eng && lx > box.x + GS.textW(ein ? B.t('{w} in {e}', { w: B.t('Gemessen'), e: ein }) : B.t('Gemessen'), sm, 400, T) + 40) lg.forEach((q, i) => {
          const b = { role: 'legende', ef: 'einblenden', ord: 0, st: S.raute, dim: false };
          if (q.r) B.poly(Object.assign({ id: 'leg:' + i + ':m', pts: raute(lx + 8, cy, 8), closed: true, fill: 'accent', stroke: null }, b));
          else B.circle(Object.assign({ id: 'leg:' + i + ':m', cx: lx + 8, cy, r: 6, fill: 'primary', stroke: null }, b));
          B.text(Object.assign({ id: 'leg:' + i + ':t', x: lx + 26, y: cy, vAnchor: 'middle', text: q.t, size: sm, color: 'muted' }, b));
          lx += ws[i] + gap;
        });
      }
      /* Histogramm mit Normalkurve */
      const histo = (hx, hy, hw, hh, st) => {
        const b = { st, dim: false }, top = hy + sm * 1.5, bot = top + hh;
        B.text(Object.assign({ id: 'hi:titel', x: hx, y: hy, w: hw, text: B.t('Histogramm mit Normalkurve'), size: sm, color: 'muted', maxLines: 1, ef: 'einblenden' }, b));
        let bw = sd / 2, e0 = mean + Math.floor((x[0] - mean) / bw) * bw, nb = Math.max(1, Math.ceil((x[n - 1] - e0) / bw - 1e-9));
        if (nb > 48) { nb = 40; bw = (x[n - 1] - x[0]) / nb * 1.0000001; e0 = x[0]; }
        const cnt = GS.range(nb).map(() => 0); x.forEach((v) => { cnt[GS.clamp(Math.floor((v - e0) / bw), 0, nb - 1)]++; });
        const peak = n * bw * dichte(0) / sd, cMax = Math.max(GS.max(cnt), peak) * 1.05;
        const hxs = GS.lin(e0, e0 + nb * bw, hx, hx + hw), hys = GS.lin(0, cMax, bot, top);
        cnt.forEach((c, k) => {
          if (!c) return;
          const a = e0 + k * bw, yy = Math.min(hys(c), bot - 3);
          B.rect(Object.assign({ id: 'hi:' + k, x: hxs(a) + 0.5, y: yy, w: Math.max(1, hxs(a + bw) - hxs(a) - 1), h: bot - yy, fill: GS.mix(T.c.primary, T.c.bg, 0.4), ord: 0, ef: 'wachsen', ori: 'unten', dl: Math.abs(k - nb / 2) / nb * 0.6,
            tip: GS.tip(B.t('{a} bis {b}', { a: fw(a), b: fw(a + bw) }), [B.tn(c, '1 Wert', '{n} Werte')]) }, b));
        });
        const kp = GS.range(81).map((j) => { const v = e0 + nb * bw * j / 80; return [hxs(v), hys(n * bw * dichte((v - mean) / sd) / sd)]; });
        B.poly(Object.assign({ id: 'hi:kurve', pts: kp, stroke: 'text', sw: 2.5, ord: 1, ef: 'zeichnen', dl: 0.3, tip: GS.tip(B.t('Normalkurve'), [capT]) }, b));
        B.line(Object.assign({ id: 'hi:basis', role: 'achse', x1: hx, y1: bot, x2: hx + hw, y2: bot, stroke: 'achse', sw: 1.5, ef: 'einblenden' }, b));
        const ly = bot + sm * 0.9; let lx = hx;
        B.rect(Object.assign({ id: 'hi:l1:m', role: 'legende', x: lx, y: ly + 2, w: 14, h: 14, fill: GS.mix(T.c.primary, T.c.bg, 0.4), ord: 2, ef: 'einblenden' }, b));
        const t1 = B.t('Häufigkeit'); B.text(Object.assign({ id: 'hi:l1', role: 'legende', x: lx + 22, y: ly + 9, vAnchor: 'middle', text: t1, size: sm, color: 'muted', ord: 2, ef: 'einblenden' }, b));
        lx += 22 + GS.textW(t1, sm, 400, T) + 24;
        B.line(Object.assign({ id: 'hi:l2:m', role: 'legende', x1: lx, y1: ly + 9, x2: lx + 22, y2: ly + 9, stroke: 'text', sw: 2.5, ord: 2, ef: 'einblenden' }, b));
        B.text(Object.assign({ id: 'hi:l2', role: 'legende', x: lx + 30, y: ly + 9, vAnchor: 'middle', text: B.t('Normalkurve'), size: sm, color: 'muted', ord: 2, ef: 'einblenden', maxW: hx + hw - lx - 30, maxLines: 1 }, b));
        B.text(Object.assign({ id: 'hi:cap', x: hx, y: ly + sm * 1.7, w: hw, text: capT, size: sm, color: 'muted', maxLines: 3, ord: 3, ef: 'einblenden' }, b));
      };
      /* Tabelle: Kennzahl, gemessen, erwartet; Abweichungen mit Pfeil, die Aussage des Kernsatzes mit Rahmen */
      const tabelle = (rs, tx, ty, tw, st) => {
        const b = { st, dim: false }, ix = tx + 12, { iw, vW, lW, hs } = tabMass(rs, tw);
        B.text(Object.assign({ id: 'tab:hv', x: ix + lW + vW - 12, y: ty, anchor: 'end', text: hv, size: sm, color: 'muted', ord: 0, ef: 'einblenden' }, b));
        B.text(Object.assign({ id: 'tab:he', x: ix + iw, y: ty, anchor: 'end', text: he, size: sm, color: 'muted', ord: 0, ef: 'einblenden' }, b));
        B.line(Object.assign({ id: 'tab:hl', role: 'achse', x1: ix, y1: ty + headH - 6, x2: ix + iw, y2: ty + headH - 6, stroke: 'line', sw: 1, ef: 'einblenden' }, b));
        const ak = GS.textFarbe(T.c.accent, T);
        let ry = ty + headH;
        rs.forEach((r, k) => {
          const rh = hs[k], cy = ry + rh / 2, o = Object.assign({ ord: 1 + k * 0.15, ef: 'einblenden' }, b);
          if (r.hl) B.rect(Object.assign({ id: 'tab:' + r.id + ':rahmen', x: tx, y: ry + 2, w: tw, h: rh - 4, rx: 8, fill: null, stroke: 'accent', sw: 2 }, o));
          B.text(Object.assign({ id: 'tab:' + r.id + ':l', x: ix, y: cy, vAnchor: 'middle', w: lW - 8, text: r.l, size: sm, color: 'text', maxLines: 2, tip: r.tip }, o));
          B.text(Object.assign({ id: 'tab:' + r.id, x: ix + lW + vW - 12, y: cy, vAnchor: 'middle', anchor: 'end', text: r.v, size: lab, weight: 700, color: r.p ? ak : 'text', maxLines: 1, tip: r.tip }, o));
          if (r.p) {
            const ax = ix + lW + vW - 12 - GS.textW(r.v, lab, 700, T) - 18, d = r.p > 0 ? -1 : 1;
            B.poly(Object.assign({ id: 'tab:' + r.id + ':p', pts: [[ax - 6, cy - d * 5], [ax + 6, cy - d * 5], [ax, cy + d * 6]], closed: true, fill: 'accent', stroke: null }, o));
          }
          B.text(Object.assign({ id: 'tab:' + r.id + ':e', x: ix + iw, y: cy, vAnchor: 'middle', anchor: 'end', text: r.e, size: sm, color: 'muted', maxLines: 1 }, o));
          ry += rh;
        });
      };
      if (breit) {
        const cx = box.x + box.w - colW;
        B.line(Object.assign({ id: 'trenn', role: 'achse', x1: cx - 28, y1: pTop, x2: cx - 28, y2: box.y + box.h - stripH, stroke: 'line', sw: 1, ef: 'einblenden' }, b0));
        let cy = box.y;
        if (histH) { histo(cx, cy, histW, histH, S.gem); cy += histH + histRest(histW) + 34; }
        if (rows.length) tabelle(rows, cx, cy, colW, S.kern);
      } else if (stripH) {
        const sy = box.y + box.h - stripH + 24;
        if (histW) { histo(box.x, sy, histW, histH, S.gem); tabelle(rows, box.x + histW + 36, sy, box.w - histW - 36, S.kern); }
        else tabelle(rows, box.x, sy, box.w, S.kern);
      }
      if (plan) B.hebe(S.kern, ['pd', 'ex', 'sg', 'ref', 'band']);
    }
  });
})();
