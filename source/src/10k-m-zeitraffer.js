/* vizfoo · Module: Zeitraffer (2)
   Rangfolge im Zeitraffer (Bar Chart Race): je Zeitpunkt ein Schritt, Balken wachsen, überholen sich und tauschen die Plätze;
   ausgewertet werden Führungswechsel, Auf- und Absteiger, Neueinsteiger, Anteil der ersten drei und das Wachstum des Spitzenreiters.
   Durchläufe durch Stationen über die Zeit (Marey-Diagramm): jeder Durchlauf ein Linienzug, berechnet werden Durchlaufzeiten,
   Liegezeiten je Station mit Engpass, Streuung je Teilstrecke, Überholungen mit Ort, Takt der Starts und Anteil im Soll.
   Übergänge laufen über Zustände je Schritt (zv); was die gezeigten Plätze verlässt, endet mit „aus“ und kommt als neues Element
   wieder herein. So stimmen Studio, Schrittbilder und Klickfolge im PowerPoint-Export überein. */
'use strict';

(() => {
  const D = GS.D;
  const leer = (v) => v === '' || v == null;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel Mio., %, Tsd. Euro' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  const pz = (f, d) => GS.mitEinheit(GS.fmt(f * 100, d != null ? d : 0), '%');
  const pzS = (f, d) => GS.mitEinheit(GS.fmtS(f * 100, d != null ? d : 0), '%');
  const median = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mittel = (a) => (a.length ? GS.sum(a) / a.length : 0);
  const sdev = (a) => { if (a.length < 2) return 0; const m = mittel(a); return Math.sqrt(GS.sum(a.map((x) => (x - m) * (x - m))) / (a.length - 1)); };
  /* Text auf eine Zeile kürzen (Auslassungszeichen am Ende), damit nichts überläuft */
  const kuerzen = (T, s, size, weight, w) => {
    s = String(s == null ? '' : s); if (GS.textW(s, size, weight, T) <= w) return s;
    let t = s; while (t.length > 1 && GS.textW(t + '…', size, weight, T) > w) t = t.slice(0, -1);
    return t.replace(/\s+$/, '') + '…';
  };
  /* Teile mit „ · “ verbinden, solange sie in höchstens maxL Zeilen passen */
  const reihe = (B, teile, size, weight, w, maxL) => {
    const t = teile.filter(Boolean); let out = '';
    for (const x of t) { const neu = out ? out + '  ·  ' + x : x; if (B.mass(neu, size, weight, w).lines <= maxL) out = neu; else break; }
    return out || (t.length ? kuerzen(B.T, t[0], size, weight, w) : '');
  };
  const gross = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);

  /* Rahmen für Meldezeile und Kernsatz (Rahmen ringsum, kein Balken am linken Rand) */
  const rahmen = (B, id, x, y, w, h, base, stroke) => B.rect(Object.assign({}, base, { id, x, y, w, h, rx: 4, fill: 'panel2', stroke: stroke || 'primary', sw: 2, ef: 'einblenden', dim: false }));
  /* Kernsatz im Rahmen: große Zahl links, rechts daneben der fette Satz und darunter ein Zusatz; kernMass liefert die Höhe */
  const kernMass = (B, w, o) => {
    const big = B.fs(GS.FS.zahl), lab = B.fs('label'), sm = B.fs('klein'), zw = GS.textW(o.zahlText, big, 700, B.T) + 28, tw = w - 48 - zw;
    const tH = B.mass(o.text, lab, 700, tw).h, sH = o.sub ? B.mass(o.sub, sm, 400, tw).h : 0, inh = tH + (o.sub ? sH + 6 : 0);
    return { zw, tw, tH, sH, inh, h: Math.ceil(Math.max(big * 1.18, inh) + 36) };
  };
  const kernZeichnen = (B, x, y, w, h, o, base) => {
    const big = B.fs(GS.FS.zahl), lab = B.fs('label'), sm = B.fs('klein'), m = kernMass(B, w, o), ty = y + (h - m.inh) / 2;
    B.text(Object.assign({}, base, { id: 'ks:z', x: x + 24, y: y + (h - big * 1.18) / 2, text: o.zahlText, size: big, weight: 700, color: o.farbe || 'title', ef: 'einblenden', zahl: o.zahl, maxLines: 1, ord: (base.ord || 0) + 1, tip: o.tip }));
    B.text(Object.assign({}, base, { id: 'ks:t', x: x + 24 + m.zw, y: ty, w: m.tw, text: o.text, size: lab, weight: 700, color: 'text', ef: 'einblenden', ord: (base.ord || 0) + 2 }));
    if (o.sub) B.text(Object.assign({}, base, { id: 'ks:s', x: x + 24 + m.zw, y: ty + m.tH + 6, w: m.tw, text: o.sub, size: sm, color: 'muted', ef: 'einblenden', ord: (base.ord || 0) + 3, maxLines: 2 }));
  };

  /* ================================================================ 239 Rangfolge im Zeitraffer (Bar Chart Race) */
  const RR = {
    j: ['2015', '2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025'],
    w: [['Kontor', [12.0, 12.8, 13.4, 13.9, 14.2, 14.4, 14.5, 14.6, 14.6, 14.5, 14.4]], ['Fjord', [8.5, 10.2, 12.0, 14.1, 16.0, 17.5, 18.6, 19.4, 20.0, 20.4, 20.7]],
      ['Lumen', [6.0, 6.6, 7.1, 7.5, 7.8, 8.0, 8.3, 8.5, 8.6, 8.8, 9.0]], ['Orbit', [5.2, 5.5, 5.9, 6.4, 7.0, 7.9, 8.8, 9.6, 10.3, 11.0, 11.6]],
      ['Talo', [4.8, 4.9, 4.7, 4.4, 4.0, 3.5, 3.0, 2.6, 2.2, 1.9, 1.6]], ['Wega', [4.1, 4.4, 4.6, 4.8, 4.9, 5.0, 5.0, 4.9, 4.8, 4.7, 4.6]],
      ['Nordlicht', [3.5, 3.8, 4.2, 4.6, 5.1, 5.6, 6.2, 6.7, 7.1, 7.4, 7.6]], ['Kairo', [2.9, 3.2, 3.4, 3.6, 3.7, 3.9, 4.0, 4.1, 4.2, 4.2, 4.3]],
      ['Mosaik', [2.2, 2.5, 2.7, 2.9, 3.0, 3.1, 3.2, 3.2, 3.3, 3.3, 3.3]], ['Quanta', [1.8, 1.9, 2.0, 2.0, 2.1, 2.1, 2.2, 2.2, 2.2, 2.3, 2.3]],
      ['Brisa', [0.9, 1.2, 1.6, 2.1, 2.8, 3.6, 4.5, 5.4, 6.3, 7.0, 7.8]], ['Pixa', [0.6, 1.1, 2.0, 3.4, 5.5, 8.3, 11.6, 15.2, 21.3, 25.0, 29.4]]]
  };
  const MAXS = 13;
  GS.modul({
    key: 'rangrennen', gruppe: 'vergleich', name: 'Rangfolge im Zeitraffer (Bar Chart Race)', symbol: 'kennzahl',
    kurz: 'Waagerechte Balken, die von Zeitpunkt zu Zeitpunkt wachsen, sich überholen und die Plätze tauschen: je Zeitpunkt ein Schritt, eine Meldezeile nennt die Überholungen, am Ende steht die Platzveränderung je Name. Ausgewertet werden Führungswechsel, größter Auf- und Absteiger, Neueinsteiger, der Anteil der ersten drei und das jährliche Wachstum des Spitzenreiters. Dieselbe Tabelle wie beim Rangverlauf: Name und eine Zahlenspalte je Zeitpunkt.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'plaetze', typ: 'zahl', label: 'Gezeigte Plätze', std: 10, hilfe: '3 bis 15' }, { k: 'hebe', typ: 'text', label: 'Name hervorheben', std: '' },
      { k: 'kumulieren', typ: 'bool', label: 'Werte über die Zeitpunkte aufsummieren', std: false },
      { k: 'achse', typ: 'auswahl', label: 'Wertachse', std: 'mit', opt: [['mit', 'wächst mit dem Spitzenreiter'], ['fest', 'fest über alle Zeitpunkte']], hilfe: 'mitwachsend bleiben Abstände in jedem Schritt lesbar, fest zeigt das Wachstum über die Zeit' },
      F.einheit, F.dec],
    plaene: [['std', 'Zeitpunkt für Zeitpunkt, dann Kernsatz'], ['wechsel', 'Nur Start, Führungswechsel und Ende'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Pixa ist in zehn Jahren vom letzten auf den ersten Platz der Bezahl-Apps gestiegen', untertitel: 'Aktive Nutzer der zwölf größten Bezahl-Apps in Mio., 2015 bis 2025, gezeigt die ersten zehn', quelle: 'Nutzerbefragung, Beispieldaten',
      felder: { plaetze: 10, einheit: 'Mio.', hebe: 'Pixa' },
      daten: { spalten: [{ k: 'name', label: 'App', typ: 'text' }].concat(RR.j.map((j) => ({ k: 'j' + j, label: j, typ: 'zahl' }))), zeilen: RR.w.map(([n, v]) => [n].concat(v)) }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan, alles = plan === 'alles';
      const rows = B.zeilen().filter((r) => !leer(r.name) && String(r.name).trim()), P = B.reihen().filter((p) => !rows.length || rows.some((r) => GS.isNum(r[p.k]))); /* Zeitpunkte ganz ohne Werte entfallen */
      if (P.length < 2) return B.warnung('Mindestens zwei Zeitpunkte nötig: je Zeitpunkt eine Zahlenspalte.');
      if (!rows.length) return B.warnung('Keine Daten.');
      /* Namen zusammenführen, Werte lesen (leer = zu diesem Zeitpunkt nicht dabei) */
      const n = P.length, Lz = n - 1, zp = P.map((p) => String(p.label || p.k)), map = new Map();
      let L = [], doppelt = '', negativ = 0, keineZahl = 0;
      rows.forEach((r) => {
        const nm = String(r.name).trim(); let x = map.get(nm);
        if (!x) { x = { nm, r, raw: P.map(() => null) }; map.set(nm, x); L.push(x); } else if (!doppelt) doppelt = nm;
        P.forEach((p, j) => { if (GS.fehlt(r[p.k])) return; if (!GS.isNum(r[p.k])) { keineZahl++; return; } let v = GS.num(r[p.k]); if (v < 0) { negativ++; v = 0; } x.raw[j] = (x.raw[j] || 0) + v; });
      });
      if (keineZahl) B.warnung(keineZahl === 1 ? 'Ein Wert ist keine Zahl und bleibt leer.' : '{n} Werte sind keine Zahlen und bleiben leer.', { n: keineZahl });
      if (doppelt) B.warnung('Name „{n}“ kommt mehrfach vor; die Werte werden zusammengezählt.', { n: doppelt });
      if (negativ) B.warnung(negativ === 1 ? 'Ein negativer Wert wird als null gezeigt.' : '{n} negative Werte werden als null gezeigt.', { n: negativ });
      if (L.length > 300) { B.warnung('Mehr als 300 Namen: berücksichtigt werden die 300 mit dem größten Wert.'); L = L.slice().sort((a, b) => GS.max(b.raw.map((v) => v || 0)) - GS.max(a.raw.map((v) => v || 0))).slice(0, 300); }
      const kum = B.fb('kumulieren', false);
      L.forEach((x, i) => { x.i = i; let s = null; x.v = x.raw.map((v) => { if (!kum) return v; if (v != null) s = (s || 0) + v; return s; }); });
      /* Rang je Zeitpunkt: absteigend, bei Gleichstand gilt der vorige Rang, dann die Reihenfolge der Tabelle */
      const rang = L.map(() => P.map(() => null)), ord = [];
      for (let j = 0; j < n; j++) {
        const da = L.filter((x) => x.v[j] != null).sort((a, b) => b.v[j] - a.v[j] || (j ? (rang[a.i][j - 1] || 1e9) - (rang[b.i][j - 1] || 1e9) : 0) || a.i - b.i);
        da.forEach((x, q) => { rang[x.i][j] = q + 1; }); ord.push(da);
      }
      const maxDa = GS.max(ord.map((o) => o.length));
      if (maxDa < 2) return B.warnung('Mindestens zwei Namen mit Werten nötig.');
      const roh = B.fn('plaetze', 10); let N = GS.clamp(Math.round(roh || 10), 3, 15);
      N = Math.min(N, maxDa);
      if (roh && (roh < 3 || roh > 15)) B.warnung('Gezeigte Plätze: 3 bis 15; verwendet werden {n}.', { n: N });
      const imFeld = (i, j) => rang[i][j] != null && rang[i][j] <= N;
      const nm = (i) => L[i].nm, val = (i, j) => L[i].v[j];
      let hebe = String(B.f('hebe', '') || '').trim();
      if (hebe && !map.has(hebe)) { B.warnung('Name „{n}“ kommt in den Daten nicht vor.', { n: hebe }); hebe = ''; }
      const dec = D.dec(B, [].concat(...L.map((x) => x.v.filter((v) => v != null))));

      /* ---------- Auswertung */
      const lead = ord.map((o) => (o.length ? o[0].i : null));
      const wechsel = []; for (let j = 1; j < n; j++) if (lead[j] != null && lead[j - 1] != null && lead[j] !== lead[j - 1]) wechsel.push({ j, neu: lead[j], alt: lead[j - 1] });
      let auf = null, ab = null;
      L.forEach((x) => { const a = rang[x.i][0], e = rang[x.i][Lz]; if (a == null || e == null) return; const d = a - e;
        if (d > 0 && (!auf || d > auf.d || (d === auf.d && e < auf.e))) auf = { i: x.i, d, a, e };
        if (d < 0 && (!ab || d < ab.d || (d === ab.d && e < ab.e))) ab = { i: x.i, d, a, e }; });
      const neuDabei = ord[Lz].filter((x) => imFeld(x.i, Lz) && !imFeld(x.i, 0)).map((x) => x.i);
      const anteil3 = (j) => { const s = GS.sum(ord[j].map((x) => x.v[j])); return s > 0 ? GS.sum(ord[j].slice(0, 3).map((x) => x.v[j])) / s : null; };
      const a3 = [anteil3(0), anteil3(Lz)];
      /* Wachstum des Spitzenreiters am Ende: vom ersten Wert über null bis zum letzten; Jahreszahlen ergeben die Zahl der Jahre */
      const le = lead[Lz], j0 = L[le].v.findIndex((v) => v != null && v > 0), jahr = (s) => (/^\s*(19|20|21)\d\d\s*$/.test(s) ? +s : null);
      const jahre = j0 >= 0 && jahr(zp[j0]) != null && jahr(zp[Lz]) != null && jahr(zp[Lz]) > jahr(zp[j0]) ? jahr(zp[Lz]) - jahr(zp[j0]) : null;
      const perioden = jahre || (j0 >= 0 ? Lz - j0 : 0), cagr = j0 >= 0 && perioden > 0 && val(le, Lz) > 0 ? Math.pow(val(le, Lz) / val(le, j0), 1 / perioden) - 1 : null;

      /* ---------- Schritte: Zeitpunkte des Aufbaus */
      let idx;
      if (alles) idx = [Lz];
      else if (plan === 'wechsel') { idx = Array.from(new Set([0].concat(wechsel.map((w) => w.j), [Lz]))).sort((a, b) => a - b); if (idx.length < 3 && n >= 3) idx = [0, Math.round(Lz / 2), Lz]; }
      else idx = GS.range(n);
      if (idx.length > MAXS) {
        /* ausdünnen: Start, Ende und Führungswechsel zuerst; danach jeweils der Zeitpunkt mit dem größten Abstand zu den gewählten */
        const alle = idx.slice(), pf = Array.from(new Set([0, Lz].concat(wechsel.map((w) => w.j)))).filter((j) => alle.includes(j)).sort((a, b) => a - b);
        let wahl = pf.length > MAXS ? Array.from(new Set(GS.range(MAXS).map((q) => pf[Math.round(q * (pf.length - 1) / (MAXS - 1))]))) : pf.slice();
        while (wahl.length < MAXS) {
          let best = null, bd = -1;
          alle.forEach((j) => { if (wahl.includes(j)) return; const d = GS.min(wahl.map((w) => Math.abs(w - j))); if (d > bd) { bd = d; best = j; } });
          if (best == null) break; wahl.push(best);
        }
        idx = wahl.sort((a, b) => a - b);
        B.warnung('{n} Zeitpunkte: Der Aufbau zeigt {k} davon, die Auswertung nutzt alle.', { n, k: idx.length });
      }
      const S = idx.length, stK = alles ? 0 : S;
      /* Zustände: je Zeitpunkt des Aufbaus einer, dazu der Endstand mit Spalte für die Platzveränderung */
      const zust = alles ? [{ j: Lz, fin: true }] : idx.map((j) => ({ j, fin: false })).concat([{ j: Lz, fin: true }]), Z = zust.length;

      /* ---------- Meldezeile je Schritt */
      const meld = idx.map((j, s) => {
        if (s === 0) {
          const o = ord[j];
          return { m: B.t('{a} führt mit {v}', { a: nm(lead[j]), v: fz(val(lead[j], j), dec, ein) }), u: o.length > 2 ? B.t('Dahinter {b} und {c}', { b: o[1].nm, c: o[2].nm }) : o.length > 1 ? B.t('Dahinter {b}', { b: o[1].nm }) : '' };
        }
        const p = idx[s - 1], teile = [];
        const neuF = lead[j] !== lead[p] ? lead[j] : null;
        if (neuF != null) teile.push(B.t('{a} übernimmt die Spitze von {b}', { a: nm(neuF), b: nm(lead[p]) }));
        let best = null;
        ord[j].forEach((x) => { if (!imFeld(x.i, j) || rang[x.i][p] == null) return; const d = rang[x.i][p] - rang[x.i][j]; if (d > 0 && (!best || d > best.d)) best = { i: x.i, d }; });
        if (best && best.i !== neuF) {
          const q = rang[best.i][j], vor = L.find((x) => rang[x.i][p] === q);
          teile.push(best.d >= 2 || !vor ? B.t('{a} springt von Platz {p} auf Platz {q}', { a: nm(best.i), p: rang[best.i][p], q }) : B.t('{a} überholt {b}', { a: nm(best.i), b: vor.nm }));
        }
        ord[j].forEach((x) => { if (imFeld(x.i, j) && !imFeld(x.i, p) && (!best || best.i !== x.i)) teile.push(B.t('{a} neu unter den ersten {n}', { a: x.nm, n: N })); });
        ord[p].forEach((x) => { if (imFeld(x.i, p) && !imFeld(x.i, j)) teile.push(B.t('{a} fällt aus den ersten {n}', { a: x.nm, n: N })); });
        if (!teile.length) {
          const o = ord[j];
          return { m: B.t('Keine Platzwechsel unter den ersten {n}', { n: N }), u: o.length > 1 ? B.t('{a} liegt {d} vor {b}', { a: o[0].nm, d: fz(o[0].v[j] - o[1].v[j], dec, ein), b: o[1].nm }) : '' };
        }
        const o = ord[j], vorsprung = o.length > 1 ? B.t('{a} liegt {d} vor {b}', { a: o[0].nm, d: fz(o[0].v[j] - o[1].v[j], dec, ein), b: o[1].nm }) : '';
        return { m: teile[0], u: teile.length > 1 ? teile.slice(1, 3).join('  ·  ') : vorsprung };
      });
      if (!alles) { idx.forEach((j, s) => B.schritt(s, B.t('{z}: {m}', { z: zp[j], m: meld[s].m }))); B.schritt(S, B.t('Platzveränderung seit {z} und Kernsatz', { z: zp[0] })); }

      /* ---------- Kernsatz */
      const lw = wechsel.length ? wechsel[wechsel.length - 1] : null, r0 = rang[le][0];
      let satz;
      if (!wechsel.length) satz = B.t('{a} führt zu allen {n} Zeitpunkten.', { a: nm(le), n });
      else if (lw && lw.neu === le && r0 != null && r0 > 1) satz = B.t('{a} stieg von Platz {p} an die Spitze und löste {z} {b} ab.', { a: nm(le), p: r0, z: zp[lw.j], b: nm(lw.alt) });
      else if (lw && lw.neu === le && r0 == null) satz = B.t('{a} kam später dazu und löste {z} {b} an der Spitze ab.', { a: nm(le), z: zp[lw.j], b: nm(lw.alt) });
      else satz = B.t('{a} liegt am Ende vorn, nach {c} Führungswechseln.', { a: nm(le), c: wechsel.length });
      const kz = cagr != null
        ? { zahlText: pzS(cagr, Math.abs(cagr) < 0.1 ? 1 : 0), zahl: { wert: cagr * 100, dec: Math.abs(cagr) < 0.1 ? 1 : 0, vorzeichen: true, suffix: GS.einheitSuffix('%') },
          text: (jahre ? B.t('Wachstum pro Jahr bei {a} seit {z}.', { a: nm(le), z: zp[j0] }) : B.t('Wachstum je Zeitschritt bei {a} seit {z}.', { a: nm(le), z: zp[j0] })) + ' ' + satz }
        : { zahlText: a3[1] != null ? pz(a3[1]) : '–', zahl: a3[1] != null ? { wert: a3[1] * 100, dec: 0, suffix: GS.einheitSuffix('%') } : undefined, text: B.t('der Summe entfallen {z} auf die ersten drei.', { z: zp[Lz] }) + ' ' + satz };
      kz.tip = GS.tip(nm(le), [zp[j0 >= 0 ? j0 : 0] + ': ' + fz(val(le, j0 >= 0 ? j0 : 0) || 0, dec, ein), zp[Lz] + ': ' + fz(val(le, Lz), dec, ein), jahre ? B.t('{n} Jahre', { n: jahre }) : B.t('{n} Zeitschritte', { n: perioden })]);
      const aufIstStory = auf && auf.i === le && lw && lw.neu === le && r0 != null && r0 > 1;
      const subTeile = [
        wechsel.length ? (wechsel.length <= 4 ? B.t('Führungswechsel: {l}', { l: wechsel.map((w) => zp[w.j] + ' ' + nm(w.neu)).join(', ') }) : B.t('{c} Führungswechsel', { c: wechsel.length })) : '',
        a3[0] != null && a3[1] != null && ord[0].length > 3 ? B.t('Die ersten drei halten {p} der Summe ({z}: {q})', { p: pz(a3[1]), z: zp[0], q: pz(a3[0]) }) : '',
        auf && !aufIstStory ? B.t('Größter Aufsteiger: {a} ({d} Plätze)', { a: nm(auf.i), d: '+' + auf.d }) : '',
        ab ? B.t('Größter Absteiger: {a} ({d} Plätze)', { a: nm(ab.i), d: GS.fmtS(ab.d, 0) }) : '',
        neuDabei.length ? B.t('Neu unter den ersten {n}: {l}', { n: N, l: neuDabei.map(nm).join(', ') }) : ''];

      /* ---------- Maße */
      const box = B.box, kw = box.w;
      kz.sub = reihe(B, subTeile, sm, 400, kernMass(B, kw, kz).tw, kw < 1300 ? 2 : 1);
      const mFS = B.fs('untertitel'), km = kernMass(B, kw, kz), tickH = Math.ceil(mFS * T.font.lh + 8 + lab * T.font.lh + 36), hK = Math.max(km.h, tickH);
      const rkW = GS.textW(String(N), lab, 700, T) + 22;
      const nameMax = Math.min(box.w * 0.22, Math.max(120, GS.max(L.map((x) => GS.textW(x.nm, lab, 700, T))) + 20));
      const alleV = [].concat(...zust.map((z) => ord[z.j].filter((x) => imFeld(x.i, z.j)).map((x) => x.v[z.j])));
      const valW = GS.max(alleV.map((v) => GS.textW(fz(v, dec, ein), lab, 700, T))) + 18;
      const chT = (i) => { const a = rang[i][0], e = rang[i][Lz]; if (a == null) return { t: B.t('neu'), c: 'muted' }; const d = a - e; return d > 0 ? { t: '▲ ' + d, c: 'posText' } : d < 0 ? { t: '▼ ' + (-d), c: 'negText' } : { t: '■ 0', c: 'muted' }; };
      const chHead = B.t('Plätze seit {z}', { z: zp[0] }), chW = Math.max(GS.textW(chHead, sm, 700, T), GS.max(ord[Lz].filter((x) => imFeld(x.i, Lz)).map((x) => GS.textW(chT(x.i).t, lab, 700, T)))) + 12;
      const R = box.x + box.w, x0 = box.x + rkW + nameMax, x1 = R - valW, chX = R - chW, x1F = chX - 20 - valW;
      const yA = box.y + hK + 22 + sm * 1.5, yB = box.y + box.h, rowH = (yB - yA) / N, barH = Math.min(rowH * 0.74, 64), cy = (r) => yA + (r - 0.5) * rowH;
      if (x1F - x0 < 160) B.warnung('Wenig Platz für die Balken: Namen kürzen oder größeres Format wählen.');
      const nameW = nameMax - 16, nameFS = GS.clamp(Math.floor(rowH * 0.88 / (lab * T.font.lh)), 1, 3);
      const nameTxt = (s) => (nameFS > 1 && B.mass(s, lab, 700, nameW).lines <= nameFS ? s : kuerzen(T, s, lab, 700, nameW));
      if (L.some((x) => imFeld(x.i, Lz) && nameTxt(x.nm) !== x.nm)) B.warnung('Lange Namen werden gekürzt; die Tabelle behält den vollen Namen.');

      /* Skala je Zustand: mitwachsend reicht der Spitzenreiter bis zum rechten Rand; fest gilt das Maximum aller Zeitpunkte */
      const fest = B.f('achse', 'mit') === 'fest';
      const vMax = GS.max(zust.map((z) => (ord[z.j].length ? ord[z.j][0].v[z.j] : 0))) || 1, festHi = GS.nice(0, vMax, 5)[1];
      const sk = zust.map((z) => { const hi = fest ? festHi : ((ord[z.j].length ? ord[z.j][0].v[z.j] : 0) || 1), xr = z.fin ? x1F : x1; return { hi, xr, x: (v) => x0 + Math.max(0, v) / hi * (xr - x0) }; });
      /* Rasterwerte je Zustand, ausgedünnt nach Platz für die Beschriftung */
      const fT = (t) => GS.fmt(t, GS.decFor([t]));
      const tk = sk.map((s) => { for (const m of [6, 4, 3, 2]) { const t = GS.ticks(0, s.hi, m).filter((v) => v <= s.hi * 1.0001), w = GS.max(t.map((v) => GS.textW(fT(v), sm, 400, T))) + 22; if (t.length < 2 || (s.x(t[1]) - s.x(t[0])) >= w) return t; } return [0]; });

      /* ---------- Hilfen für Zustände über Schritte */
      const stZ = (s) => (alles ? 0 : s);   /* Zustand s erscheint im Schritt s */
      /* Abschnitte, in denen eine Bedingung gilt: [[a, b], …] über die Zustände */
      const abschnitte = (f) => { const o = []; let a = null; for (let s = 0; s < Z; s++) { if (f(s)) { if (a == null) a = s; } else if (a != null) { o.push([a, s - 1]); a = null; } } if (a != null) o.push([a, Z - 1]); return o; };
      /* Element mit Zuständen: base = Zustand a, zv für a+1 … b, beim Verlassen ein letzter Zustand und „aus“ */
      const mitZustaenden = (e, a, b, zf, rausF) => {
        const zv = {};
        for (let s = a + 1; s <= b; s++) zv[stZ(s)] = zf(s);
        if (b < Z - 1) { zv[stZ(b + 1)] = rausF ? rausF(b + 1) : zf(b); e.aus = stZ(b + 1); }
        if (Object.keys(zv).length && !alles) e.zv = zv;
        return e;
      };

      /* ---------- Meldezeile und Kernsatz im Rahmen oben */
      const fr = rahmen(B, 'mz:f', box.x, box.y, kw, hK, { st: 0, ord: 0 }, alles ? 'primary' : 'line');
      if (!alles) fr.zv = { [S]: { stroke: T.c.primary } };
      if (!alles) {
        const mH = mFS * T.font.lh, uH = lab * T.font.lh, my = box.y + (hK - mH - uH - 8) / 2, mw = kw - 48;
        const mt = (s) => kuerzen(T, meld[s].m, mFS, 700, mw), ut = (s) => kuerzen(T, meld[s].u || ' ', lab, 400, mw);
        const t1 = B.text({ id: 'mz:t', x: box.x + 24, y: my, w: mw, text: mt(0), size: mFS, weight: 700, color: 'text', st: 0, ord: 1, dim: false, ef: 'einblenden', maxLines: 1, aus: S });
        const t2 = B.text({ id: 'mz:u', x: box.x + 24, y: my + mH + 8, w: mw, text: ut(0), size: lab, color: 'muted', st: 0, ord: 1, dim: false, ef: 'einblenden', maxLines: 1, aus: S });
        t1.zv = {}; t2.zv = {};
        for (let s = 1; s < S; s++) { const a = mt(s), b = ut(s); t1.zv[s] = { text: a, lines: [a] }; t2.zv[s] = { text: b, lines: [b] }; }
      }
      kernZeichnen(B, box.x, box.y, kw, hK, kz, { st: stK, ord: 2, dim: false });

      /* ---------- Zeitpunkt groß im Hintergrund */
      const zs = Math.round(Math.min(rowH * 2.4, (yB - yA) * 0.34, 230)), zw = GS.max(zust.map((z) => GS.textW(zp[z.j], zs, 700, T))) + 8, zr = Math.min(x1, chX - 16);
      const zt = B.text({ id: 'zeit', x: zr - zw, y: yB - zs * 1.05, w: zw, text: zp[zust[0].j], size: zs, weight: 700, align: 'right', color: GS.mix(T.c.text, T.c.bg, T.dark ? 0.8 : 0.88), st: 0, dim: false, ef: 'einblenden', role: 'referenz', maxLines: 1 });
      if (!alles) { zt.zv = {}; for (let s = 1; s < Z; s++) if (zust[s].j !== zust[s - 1].j) zt.zv[s] = { text: zp[zust[s].j], lines: [zp[zust[s].j]] }; }

      /* ---------- Raster mit Werten (wandert mit, wenn die Achse mitwächst) */
      const tKey = (t) => String(GS.round(t, 6)), tVals = new Map();
      tk.forEach((ts) => ts.forEach((t) => tVals.set(tKey(t), t)));
      tVals.forEach((t, key) => {
        abschnitte((s) => tk[s].some((v) => tKey(v) === key)).forEach(([a, b]) => {
          const xs = (s) => Math.min(sk[s].x(t), sk[s].xr);
          const ln = t > 0 ? B.line({ id: 'gx:' + key + ':' + a, role: 'achse', x1: xs(a), y1: yA - 6, x2: xs(a), y2: yB, stroke: 'line', sw: 1, st: stZ(a), dim: false, ef: 'einblenden' }) : null;
          const lb = B.text({ id: 'gl:' + key + ':' + a, role: 'achse', x: xs(a) - 60, y: yA - 8 - sm * T.font.lh, w: 120, text: fT(t), size: sm, color: 'muted', align: 'center', st: stZ(a), dim: false, ef: 'einblenden', maxLines: 1 });
          if (ln) mitZustaenden(ln, a, b, (s) => ({ x1: xs(s), x2: xs(s) }));
          mitZustaenden(lb, a, b, (s) => ({ x: xs(s) - 60 }));
        });
      });
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: yA - 6, x2: x0, y2: yB, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      for (let r = 1; r <= N; r++) B.text({ id: 'rk:' + r, role: 'achse', x: box.x, y: cy(r), vAnchor: 'middle', text: String(r), size: sm, weight: 700, color: 'muted', st: 0, dim: false, ef: 'einblenden' });

      /* ---------- Balken, Namen und Werte je Abschnitt in den gezeigten Plätzen */
      /* Farbe je Name fest über alle Schritte: nach Endstand, dann bestem Rang; ab der siebten Farbe aufgehellt */
      const best = (i) => Math.min(...rang[i].map((r) => (r == null ? 1e9 : r)));
      const fOrd = L.map((x) => x.i).sort((a, b) => (rang[a][Lz] || 1e9) - (rang[b][Lz] || 1e9) || best(a) - best(b) || a - b), fI = new Map(fOrd.map((i, k) => [i, k]));
      const farbe = (i) => { const k = fI.get(i), c0 = B.ser(k % 6), c = Math.floor(k / 6) % 2 ? GS.mix(c0, T.c.bg, 0.42) : c0; return hebe ? (L[i].nm === hebe ? c0 : GS.mix(c, T.c.bg, 0.55)) : c; };
      const hTxt = lab * T.font.lh;
      /* hervorgehobener Name zuletzt, damit er beim Überholen oben liegt */
      L.slice().sort((a, b) => (a.nm === hebe) - (b.nm === hebe)).forEach((x) => {
        const i = x.i, col = farbe(i), hl = hebe && x.nm === hebe, nt = nameTxt(x.nm);
        abschnitte((s) => imFeld(i, zust[s].j)).forEach(([a, b]) => {
          const geo = (s, raus) => { const j = zust[s].j, r = raus ? N + 0.85 : rang[i][j], v = val(i, j) || 0; return { y: cy(r) - barH / 2, w: Math.max(0, sk[s].x(v) - x0), v, j, r }; };
          const tipp = (s) => { const g0 = geo(s), d = rang[i][0] != null ? rang[i][0] - g0.r : null; return GS.tip(x.nm, [B.t('{z}: {v}', { z: zp[g0.j], v: fz(g0.v, dec, ein) }), B.t('Platz {r} von {n}', { r: g0.r, n: ord[g0.j].length }), d != null && g0.j > 0 ? B.t('seit {z}: {d} Plätze', { z: zp[0], d: GS.fmtS(d, 0) }) : null]); };
          const g0 = geo(a), ein0 = a === 0 || alles, base = { st: stZ(a), ord: ein0 ? g0.r : 0, dl: ein0 ? 0 : 0.45, grp: x.nm, kat: x.nm };
          const bar = B.rect(Object.assign({ id: 'b:' + i + ':' + a, x: x0, y: g0.y, w: g0.w, h: barH, fill: col, rx: 2, ef: ein0 ? 'wachsen' : 'gleiten', ori: ein0 ? 'links' : 'unten', tip: tipp(a), bind: D.cellBind(x.r, B, P[g0.j].k) }, base));
          mitZustaenden(bar, a, b, (s) => { const q = geo(s); return { y: q.y, w: q.w, tip: tipp(s), bind: D.cellBind(x.r, B, P[q.j].k) }; }, (s) => { const q = geo(s, true); return { y: q.y, w: q.w }; });
          const nl = B.text(Object.assign({ id: 'n:' + i + ':' + a, x: box.x + rkW, y: cy(g0.r) - Math.min(nameFS, B.mass(nt, lab, 700, nameW).lines) * hTxt / 2, w: nameW, text: nt, size: lab, weight: hl ? 700 : 400, color: hebe && !hl ? 'muted' : 'text', align: 'right', maxLines: nameFS, ef: ein0 ? 'einblenden' : 'gleiten', ori: 'unten', tip: tipp(a), bind: D.cellBind(x.r, B, 'name') }, base));
          const nh = nl.h;
          mitZustaenden(nl, a, b, (s) => ({ y: cy(geo(s).r) - nh / 2 }), (s) => ({ y: cy(N + 0.85) - nh / 2 }));
          const vt = (s) => fz(geo(s).v, dec, ein);
          const vl = B.text(Object.assign({ id: 'w:' + i + ':' + a, x: x0 + g0.w + 10, y: cy(g0.r) - hTxt / 2, w: valW, text: vt(a), size: lab, weight: hl ? 700 : 400, color: hebe && !hl ? 'muted' : 'text', maxLines: 1, ef: 'einblenden', zahl: D.zahl(g0.v, dec, ein), bind: D.cellBind(x.r, B, P[g0.j].k) }, base));
          mitZustaenden(vl, a, b, (s) => { const q = geo(s), t = vt(s); return { x: x0 + q.w + 10, y: cy(q.r) - hTxt / 2, text: t, lines: [t], zahl: D.zahl(q.v, dec, ein), bind: D.cellBind(x.r, B, P[q.j].k) }; }, (s) => { const q = geo(s, true); return { x: x0 + q.w + 10, y: cy(q.r) - hTxt / 2 }; });
        });
      });

      /* ---------- Platzveränderung seit dem ersten Zeitpunkt (Endstand) */
      B.text({ id: 'ch:h', x: chX, y: yA - 8 - sm * T.font.lh, w: chW, text: chHead, size: sm, weight: 700, color: 'muted', st: stK, ord: 1, dim: false, ef: 'einblenden', maxLines: 1 });
      ord[Lz].filter((x) => imFeld(x.i, Lz)).forEach((x) => {
        const c = chT(x.i), r = rang[x.i][Lz];
        B.text({ id: 'ch:' + x.i, x: chX, y: cy(r), vAnchor: 'middle', w: chW, text: c.t, size: lab, weight: 700, color: c.c, st: stK, ord: 2 + r * 0.01, dim: false, ef: 'einblenden', grp: x.nm,
          tip: GS.tip(x.nm, [rang[x.i][0] != null ? B.t('{z}: Platz {r}', { z: zp[0], r: rang[x.i][0] }) : B.t('{z}: nicht dabei', { z: zp[0] }), B.t('{z}: Platz {r}', { z: zp[Lz], r })]) });
      });
    }
  });

  /* ================================================================ 240 Durchläufe durch Stationen über die Zeit (Marey-Diagramm) */
  /* Beispiel: zwölf Kreditanträge, Zeiten in Arbeitstagen; Eingang 0,5, Vorprüfung 1, Freigabe 0,5 Tage, Übergaben 0,5 Tage.
     Je Antrag: Start, Abgang aus der Fachprüfung, Abgang aus der Risikoprüfung. */
  const MY = (() => {
    const ST = ['Eingang', 'Vorprüfung', 'Fachprüfung', 'Risikoprüfung', 'Freigabe', 'Auszahlung'];
    const L = [['A-01', 0, 4, 6], ['A-02', 0.5, 5, 8], ['A-03', 1.5, 6, 10], ['A-04', 2, 7.5, 12], ['A-05', 3, 6.5, 11], ['A-06', 3.5, 8, 13.5],
      ['A-07', 4.5, 8.5, 15], ['A-08', 5, 9, 10.5], ['A-09', 6, 10.5, 16], ['A-10', 7, 11, 17], ['A-11', 8, 12.5, 18.5], ['A-12', 9, 13, 20.5]];
    /* Zeiten als Text (Spaltentyp text, damit auch Uhrzeit und Datum gehen); deutsches Format, im Englischen wandelt GS.I18N.zahlText um */
    const z = [], tx = (v) => (v === '' ? '' : String(v).replace('.', ','));
    L.forEach(([n, s, fAb, rAb]) => {
      const fr = rAb + 0.5;
      z.push([n, ST[0], s, s + 0.5], [n, ST[1], s + 1, s + 2], [n, ST[2], s + 2.5, fAb], [n, ST[3], fAb + 0.5, rAb], [n, ST[4], fr, fr + 0.5], [n, ST[5], fr + 1, '']);
    });
    z.forEach((r) => { r[2] = tx(r[2]); r[3] = tx(r[3]); });
    return { ST, z };
  })();
  /* Zeitangabe lesen: Zahl, Uhrzeit (08:15, 8:15 pm), Datum mit oder ohne Uhrzeit (2026-03-02 08:15, 02.03.2026 08:15, 3/2/2026 8:15 am).
     Ergebnis { m: Art, v: Wert }: Zahl unverändert, Uhrzeit in Minuten des Tages, Datum in Minuten seit 1970 */
  const zeitLesen = (v) => {
    if (typeof v === 'number') return isFinite(v) ? { m: 'zahl', v } : null;
    const s = String(v == null ? '' : v).trim(); if (!s) return null;
    const hm = (h, mi, se, ap) => {
      h = +h; mi = +mi;
      if (ap) { if (h < 1 || h > 12) return null; h = h % 12 + (/p/i.test(ap) ? 12 : 0); }
      if (h > 24 || mi > 59 || (se != null && +se > 59)) return null;
      return h * 60 + mi + (se != null ? +se / 60 : 0);
    };
    const tag = (y, mo, d) => { y = +y; if (y < 100) y += 2000; mo = +mo; d = +d; if (mo < 1 || mo > 12 || d < 1 || d > 31) return null; return Date.UTC(y, mo - 1, d) / 6e4; };
    const dt = (d, t) => (d == null || t == null ? null : { m: 'datum', v: d + t });
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
    if (m) return dt(tag(m[1], m[2], m[3]), m[4] != null ? hm(m[4], m[5], m[6]) : 0);
    m = /^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})(?:,?\s+(\d{1,2})[:.](\d{2})(?::(\d{2}))?(?:\s*Uhr)?)?$/i.exec(s);
    if (m) return dt(tag(m[3], m[2], m[1]), m[4] != null ? hm(m[4], m[5], m[6]) : 0);
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?[Mm]\.?)?)?$/.exec(s);
    if (m) return dt(tag(m[3], m[1], m[2]), m[4] != null ? hm(m[4], m[5], m[6], m[7]) : 0);
    m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?[Mm]\.?|Uhr)?$/i.exec(s);
    if (m) { const t = hm(m[1], m[2], m[3], m[4] && !/uhr/i.test(m[4]) ? m[4] : null); return t == null ? null : { m: 'uhr', v: t }; }
    return GS.isNum(s) ? { m: 'zahl', v: GS.num(s) } : null;
  };
  const p2 = (n) => String(n).padStart(2, '0');
  const MAXST = 15, MAXL = 80, MAXSP = 30, MAXR = 12;
  GS.modul({
    key: 'marey', gruppe: 'ablauf', name: 'Durchläufe durch Stationen über die Zeit (Marey-Diagramm)', symbol: 'prozess', schraegErlaubt: true,
    kurz: 'Jeder Durchlauf ist ein Linienzug durch die Stationen: waagerecht liegt er an einer Station, schräg ist er auf dem Weg zur nächsten. So sieht man Staus, Überholungen und den Takt der Starts auf einen Blick. Ausgewertet werden Durchlaufzeiten (Median, schnellster, langsamster, Anteil im Soll), Liegezeiten je Station mit Engpass, die Teilstrecke mit der größten Streuung, Überholungen mit Ort und der Takt der Starts. Daten im Langformat: Durchlauf, Station, Ankunft und optional Abfahrt als Zahl, Uhrzeit oder Datum.',
    daten: { spalten: [{ k: 'lauf', label: 'Durchlauf', typ: 'text' }, { k: 'station', label: 'Station', typ: 'text' }, { k: 'ankunft', label: 'Ankunft', typ: 'text' }, { k: 'abfahrt', label: 'Abfahrt (optional)', typ: 'text' }], min: 2 },
    felder: [{ k: 'stationen', typ: 'liste', label: 'Stationen in Reihenfolge (leer = aus den Daten)', sub: [{ k: 'name', typ: 'text', label: 'Station' }, { k: 'abstand', typ: 'zahl', label: 'Abstand zur vorigen Station (optional)' }] },
      { k: 'einheit', typ: 'text', label: 'Zeiteinheit', std: '', hilfe: 'bei Zahlen zum Beispiel Tage, Stunden, Minuten; bei Uhrzeit und Datum automatisch' },
      { k: 'soll', typ: 'zahl', label: 'Soll-Durchlaufzeit (optional)', std: '', hilfe: 'in der angezeigten Zeiteinheit der Durchlaufzeit' },
      { k: 'mehrzahl', typ: 'text', label: 'Bezeichnung der Durchläufe (Mehrzahl)', std: 'Durchläufe', hilfe: 'zum Beispiel Anträge, Aufträge, Züge' },
      { k: 'hebe', typ: 'text', label: 'Durchlauf hervorheben', std: '' },
      { k: 'spalte', typ: 'bool', label: 'Durchlaufzeit je Durchlauf rechts zeigen', std: true }, F.dec],
    plaene: [['std', 'Stationen, Durchläufe, gemeinsamer Start, Engpass, Überholungen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Risikoprüfung bindet 40 % der Durchlaufzeit, mehr als alle anderen Stationen zusammen', untertitel: 'Zwölf Kreditanträge auf dem Weg durch sechs Stationen, Zeit in Arbeitstagen, Soll zehn Arbeitstage', quelle: 'Antragssystem, Beispieldaten',
      felder: { einheit: 'Arbeitstage', soll: 10, mehrzahl: 'Anträge', hebe: '', spalte: true },
      daten: { spalten: [{ k: 'lauf', label: 'Antrag', typ: 'text' }, { k: 'station', label: 'Station', typ: 'text' }, { k: 'ankunft', label: 'Ankunft', typ: 'text' }, { k: 'abfahrt', label: 'Abfahrt', typ: 'text' }], zeilen: MY.z }
    },
    build(g, B) {
      const T = B.T, lab = B.fs('label'), sm = B.fs('klein'), lh = T.font.lh, alles = B.plan === 'alles', box = B.box;
      const tr = (v) => String(v == null ? '' : v).trim();
      const sp = B.spalten().map((s) => s.k);
      if (!['lauf', 'station', 'ankunft'].every((k) => sp.includes(k))) return B.warnung('Spalten Durchlauf, Station und Ankunft nötig.');
      /* ---------- Zeiten lesen; die häufigste Art (Zahl, Uhrzeit, Datum) gilt, abweichende bleiben außen vor */
      let unlesbar = 0;
      const ev = [];
      B.zeilen().forEach((r) => {
        const nm = tr(r.lauf), st = tr(r.station); if (!nm || !st) return;
        const a = zeitLesen(r.ankunft), b = leer(r.abfahrt) || !tr(r.abfahrt) ? null : zeitLesen(r.abfahrt);
        if (!a && !leer(r.ankunft) && tr(r.ankunft)) unlesbar++;
        if (!b && !leer(r.abfahrt) && tr(r.abfahrt)) unlesbar++;
        ev.push({ nm, st, a, b, r });
      });
      if (!ev.length) return B.warnung('Keine Daten: je Zeile Durchlauf, Station und Ankunft eintragen.');
      const art = { zahl: 0, uhr: 0, datum: 0 }; ev.forEach((x) => { if (x.a) art[x.a.m]++; if (x.b) art[x.b.m]++; });
      const modus = ['zahl', 'uhr', 'datum'].sort((p, q) => art[q] - art[p])[0];
      if (!art[modus]) return B.warnung('Keine lesbaren Zeiten: Ankunft als Zahl, als Uhrzeit (08:15) oder als Datum mit Uhrzeit (02.03.2026 08:15) eintragen.');
      let fremd = 0; ev.forEach((x) => { if (x.a && x.a.m !== modus) { x.a = null; fremd++; } if (x.b && x.b.m !== modus) { x.b = null; fremd++; } });
      if (unlesbar) B.warnung(unlesbar === 1 ? 'Eine Zeitangabe ist nicht lesbar und bleibt unberücksichtigt.' : '{n} Zeitangaben sind nicht lesbar und bleiben unberücksichtigt.', { n: unlesbar });
      if (fremd) B.warnung(fremd === 1 ? 'Eine Zeitangabe hat ein anderes Format als die übrigen und bleibt unberücksichtigt.' : '{n} Zeitangaben haben ein anderes Format als die übrigen und bleiben unberücksichtigt.', { n: fremd });

      /* ---------- Durchläufe sammeln: je Station Ankunft und Abfahrt; mehrfache Besuche werden zusammengefasst */
      const lm = new Map(); let runs = [], mehrfach = 0;
      ev.forEach((x) => {
        const an = x.a ? x.a.v : (x.b ? x.b.v : null); if (an == null) return;
        let R = lm.get(x.nm); if (!R) { R = { nm: x.nm, r: x.r, v: new Map() }; lm.set(x.nm, R); runs.push(R); }
        const ab = x.b ? x.b.v : null, alt = R.v.get(x.st);
        if (alt) { mehrfach++; alt.an = Math.min(alt.an, an); if (ab != null) alt.ab = alt.ab == null ? ab : Math.max(alt.ab, ab); }
        else R.v.set(x.st, { an, ab, r: x.r });
      });
      if (!runs.length) return B.warnung('Keine lesbaren Zeiten: Ankunft als Zahl, als Uhrzeit (08:15) oder als Datum mit Uhrzeit (02.03.2026 08:15) eintragen.');
      if (mehrfach) B.warnung(mehrfach === 1 ? 'Eine Station wird von einem Durchlauf mehrfach besucht; gezeigt wird die erste Ankunft und die letzte Abfahrt.' : '{n} Stationen werden von einem Durchlauf mehrfach besucht; gezeigt wird je Station die erste Ankunft und die letzte Abfahrt.', { n: mehrfach });
      /* ---------- Reihenfolge der Stationen: aus der Liste, sonst nach dem Median der Zeit ab Start */
      let liste = B.liste('stationen').map((x, i) => ({ nm: tr(x.name), abstand: x.abstand, i })).filter((x) => x.nm);
      const inDaten = new Set(); runs.forEach((R) => R.v.forEach((_, st) => inDaten.add(st)));
      if (liste.length && liste.filter((x) => inDaten.has(x.nm)).length < 2) { B.warnung('Die Stationsliste passt nicht zu den Daten; die Reihenfolge kommt aus den Daten.'); liste = []; }
      let stat;
      if (liste.length) {
        const seen = new Set(); stat = liste.filter((x) => (seen.has(x.nm) ? false : seen.add(x.nm))).map((x) => ({ nm: x.nm, abstand: x.abstand, bind: 'felder.stationen.' + x.i + '.name' }));
        const fehlt = []; runs.forEach((R) => R.v.forEach((_, s) => { if (!seen.has(s) && !fehlt.includes(s)) fehlt.push(s); }));
        if (fehlt.length) B.warnung('Station „{s}“ steht nicht in der Stationsliste und wird nicht gezeigt.', { s: fehlt[0] });
      } else {
        const rel = new Map(), erst = new Map();
        ev.forEach((x, i) => { if (!erst.has(x.st)) erst.set(x.st, { i, r: x.r }); });
        runs.forEach((R) => { const t0 = GS.min(Array.from(R.v.values()).map((p) => p.an)); R.v.forEach((p, s) => { if (!rel.has(s)) rel.set(s, []); rel.get(s).push(p.an - t0); }); });
        stat = Array.from(rel.keys()).sort((a, b) => median(rel.get(a)) - median(rel.get(b)) || erst.get(a).i - erst.get(b).i).map((s) => ({ nm: s, abstand: '', bind: D.cellBind(erst.get(s).r, B, 'station') }));
      }
      if (stat.length > MAXST) { B.warnung('{n} Stationen: gezeigt werden die ersten {k}.', { n: stat.length, k: MAXST }); stat = stat.slice(0, MAXST); }
      const S = stat.length;
      if (S < 2) return B.warnung('Mindestens zwei Stationen nötig: je Durchlauf eine Zeile pro Station.');
      /* je Durchlauf die Halte in Stationsreihenfolge; Uhrzeiten über Mitternacht laufen weiter */
      let rueck = 0, abVor = 0;
      runs.forEach((R) => {
        R.p = stat.map((s) => { const p = R.v.get(s.nm); return p ? { an: p.an, ab: p.ab, r: p.r } : null; });
        let prev = null, off = 0;
        R.p.forEach((p) => {
          if (!p) return;
          ['an', 'ab'].forEach((k) => {
            if (p[k] == null) return;
            let w = p[k] + off;
            if (prev != null && w < prev - 1e-9) {
              if (modus === 'uhr') { const n = Math.ceil((prev - w) / 1440 - 1e-9); off += n * 1440; w += n * 1440; }
              else if (k === 'ab') { abVor++; w = prev; } else rueck++;
            }
            p[k] = w; prev = Math.max(prev == null ? w : prev, w);
          });
        });
        R.halte = R.p.filter(Boolean).length;
      });
      if (abVor) B.warnung(abVor === 1 ? 'Eine Abfahrt liegt vor der Ankunft und wird auf die Ankunft gesetzt.' : '{n} Abfahrten liegen vor der Ankunft und werden auf die Ankunft gesetzt.', { n: abVor });
      if (rueck) B.warnung(rueck === 1 ? 'Eine Ankunft liegt vor dem vorigen Halt; prüfen Sie die Reihenfolge der Stationen.' : '{n} Ankünfte liegen vor dem vorigen Halt; prüfen Sie die Reihenfolge der Stationen.', { n: rueck });
      runs = runs.filter((R) => R.halte > 0);
      runs.forEach((R) => { const q = R.p.filter(Boolean); R.start = q[0].an; R.ende = q[q.length - 1].ab != null ? q[q.length - 1].ab : q[q.length - 1].an; R.voll = !!(R.p[0] && R.p[S - 1]); });
      if (runs.length > MAXL) { B.warnung('{n} Durchläufe: gezeigt werden die {k} mit dem frühesten Start.', { n: runs.length, k: MAXL }); runs = runs.slice().sort((a, b) => a.start - b.start).slice(0, MAXL); }
      runs.sort((a, b) => a.start - b.start || a.r._i - b.r._i);
      runs.forEach((R, k) => { R.k = k; });
      const nR = runs.length;
      const einzeln = runs.filter((R) => R.halte < 2).length;
      if (einzeln) B.warnung(einzeln === 1 ? 'Ein Durchlauf hat nur einen Halt und zählt nicht zur Durchlaufzeit.' : '{n} Durchläufe haben nur einen Halt und zählen nicht zur Durchlaufzeit.', { n: einzeln });
      let V = runs.filter((R) => R.voll && R.ende > R.start - 1e-9);
      if (!V.length) { V = runs.filter((R) => R.halte >= 2); if (V.length) B.warnung('Kein Durchlauf erreicht die erste und die letzte Station; die Durchlaufzeit gilt vom ersten bis zum letzten Halt.'); }
      if (!V.length) return B.warnung('Mindestens ein Durchlauf mit zwei Halten nötig.');

      /* ---------- Einheit: Zahlen wie eingetragen; Uhrzeit und Datum in Minuten, Stunden oder Tagen je nach Länge */
      const roh = V.map((R) => R.ende - R.start), medRoh = median(roh);
      const fak = modus === 'zahl' ? 1 : (modus === 'datum' && medRoh >= 2880 ? 1440 : medRoh >= 120 ? 60 : 1);
      const einT = modus === 'zahl' ? tr(B.f('einheit', '')) : fak === 1440 ? B.t('Tage') : fak === 60 ? B.t('Std.') : B.t('Min.');
      runs.forEach((R) => { R.p.forEach((p) => { if (!p) return; p.an /= fak; if (p.ab != null) p.ab /= fak; }); R.start /= fak; R.ende /= fak; R.dlz = R.ende - R.start; });
      const M = tr(B.f('mehrzahl', '')) || B.t('Durchläufe');

      /* ---------- Auswertung */
      const dl = V.map((R) => R.dlz), med = median(dl), sumDl = GS.sum(dl);
      const schnell = V.reduce((a, R) => (R.dlz < a.dlz ? R : a), V[0]), langsam = V.reduce((a, R) => (R.dlz > a.dlz ? R : a), V[0]);
      const liege = stat.map((s, k) => { const v = V.filter((R) => R.p[k] && R.p[k].ab != null).map((R) => R.p[k].ab - R.p[k].an); return { sum: GS.sum(v), med: median(v), n: v.length }; });
      const weg = stat.slice(0, -1).map((s, k) => { const v = V.filter((R) => R.p[k] && R.p[k + 1]).map((R) => R.p[k + 1].an - (R.p[k].ab != null ? R.p[k].ab : R.p[k].an)); return { sum: GS.sum(v), med: median(v), n: v.length }; });
      const hatLiege = liege.some((l) => l.sum > 1e-9);
      let eng;
      if (hatLiege) { const k = liege.reduce((b, l, i) => (l.sum > liege[b].sum ? i : b), 0); eng = { art: 'station', k, sum: liege[k].sum, med: liege[k].med, andere: GS.sum(liege.map((l) => l.sum)) - liege[k].sum }; }
      else { const k = weg.reduce((b, l, i) => (l.sum > weg[b].sum ? i : b), 0); eng = { art: 'strecke', k, sum: weg[k].sum, med: weg[k].med, andere: GS.sum(weg.map((l) => l.sum)) - weg[k].sum }; }
      eng.anteil = sumDl > 0 ? eng.sum / sumDl : 0;
      /* deutlicher Engpass: mindestens ein Fünftel der Durchlaufzeit und anderthalbmal so viel wie die zweitgrößte Station oder Teilstrecke */
      const zweit = GS.max((eng.art === 'station' ? liege : weg).filter((l, i) => i !== eng.k).map((l) => l.sum).concat([0]));
      const kandidaten = eng.art === 'station' ? liege.filter((l) => l.n > 0).length : weg.filter((l) => l.n > 0).length;
      eng.stark = kandidaten >= 2 && eng.anteil >= 0.2 && eng.sum >= 1.5 * zweit - 1e-9;
      const engName = eng.art === 'station' ? (eng.stark ? B.t('Engpass {s}', { s: stat[eng.k].nm }) : B.t('Längste Liegezeit an der Station {s}', { s: stat[eng.k].nm }))
        : (eng.stark ? B.t('Engpass zwischen {a} und {b}', { a: stat[eng.k].nm, b: stat[eng.k + 1].nm }) : B.t('Längste Teilstrecke von {a} nach {b}', { a: stat[eng.k].nm, b: stat[eng.k + 1].nm }));
      /* Streuung je Teilstrecke: Standardabweichung der Zeit von Ankunft zu Ankunft */
      let streu = null;
      stat.slice(0, -1).forEach((s, k) => { const v = V.filter((R) => R.p[k] && R.p[k + 1]).map((R) => R.p[k + 1].an - R.p[k].an); if (v.length < 3) return; const sd = sdev(v); if (sd > 1e-9 && (!streu || sd > streu.sd)) streu = { k, sd, min: GS.min(v), max: GS.max(v) }; });
      /* Überholungen: Reihenfolge zweier Durchläufe an aufeinanderfolgenden gemeinsamen Zeitpunkten (Ankunft, Abfahrt je Station) kehrt sich um */
      const ueb = [];
      for (let i = 0; i < nR; i++) for (let j = i + 1; j < nR; j++) {
        const A = runs[i], Bq = runs[j]; let last = 0, lk = null, la = null, lb = null;
        for (let k = 0; k < S; k++) for (const a of ['an', 'ab']) {
          if (!A.p[k] || !Bq.p[k]) continue; const ta = A.p[k][a], tb = Bq.p[k][a]; if (ta == null || tb == null) continue;
          const sg = Math.sign(ta - tb); if (!sg) continue;
          if (last && sg !== last) {
            const wer = sg < 0 ? A : Bq, wen = sg < 0 ? Bq : A, st = lk === k;
            let t, f;
            if (st) { t = wer.p[k].ab; f = 0; }
            else { const tw0 = sg < 0 ? la : lb, tw1 = sg < 0 ? ta : tb, tn0 = sg < 0 ? lb : la, tn1 = sg < 0 ? tb : ta, den = (tw1 - tw0) - (tn1 - tn0); f = Math.abs(den) > 1e-12 ? GS.clamp((tn0 - tw0) / den, 0, 1) : 0.5; t = tw0 + f * (tw1 - tw0); }
            ueb.push({ wer, wen, st, k0: lk, k1: k, t, f, ort: st ? 'st:' + k : 'sg:' + lk + ':' + k });
          }
          last = sg; lk = k; la = ta; lb = tb;
        }
      }
      const orte = new Map(); ueb.forEach((u) => orte.set(u.ort, (orte.get(u.ort) || 0) + 1));
      const topOrt = Array.from(orte.entries()).sort((a, b) => b[1] - a[1])[0];
      const ortText = (o) => { const q = o.split(':'); return q[0] === 'st' ? B.t('an der Station {s}', { s: stat[+q[1]].nm }) : B.t('zwischen {a} und {b}', { a: stat[+q[1]].nm, b: stat[+q[2]].nm }); };
      /* Takt der Starts */
      const starts = runs.map((R) => R.start), gaps = starts.slice(1).map((v, i) => v - starts[i]);
      const gm = mittel(gaps), cv = gaps.length > 1 && gm > 0 ? sdev(gaps) / gm : null;
      const takt = cv == null ? null : cv < 0.25 ? B.t('regelmäßig') : cv < 0.6 ? B.t('schwankend') : B.t('unregelmäßig');
      /* Soll */
      const sollRoh = B.f('soll', ''), soll = !leer(sollRoh) && GS.isNum(sollRoh) && GS.num(sollRoh) > 0 ? GS.num(sollRoh) : null;
      const imSoll = soll != null ? V.filter((R) => R.dlz <= soll + 1e-9).length : null;
      let hebe = tr(B.f('hebe', ''));
      if (hebe && !runs.some((R) => R.nm === hebe)) { B.warnung('Durchlauf „{n}“ kommt in den Daten nicht vor.', { n: hebe }); hebe = ''; }
      const dec = D.dec(B, dl.concat(liege.map((l) => l.sum)).concat(soll != null ? [soll] : []));
      const fd = (v, d) => GS.mitEinheit(GS.fmt(v, d != null ? d : Math.abs(v - Math.round(v)) < 1e-9 ? 0 : dec), einT);

      /* ---------- Zeitachse: Werte je Art lesbar beschriften */
      const tAll = [].concat(...runs.map((R) => [].concat(...R.p.filter(Boolean).map((p) => (p.ab != null ? [p.an, p.ab] : [p.an])))));
      const tMin = GS.min(tAll), tMax = Math.max(GS.max(tAll), tMin + 1e-6);
      const en = GS.inhalt === 'en';
      const uhrText = (min) => { const d = Math.floor((min + 1e-6) / 1440), r = Math.round(((min % 1440) + 1440) % 1440) % 1440; return p2(Math.floor(r / 60)) + ':' + p2(r % 60) + (d > 0 ? ' (+' + d + ')' : ''); };
      const datText = (min) => { const x = new Date(Math.round(min) * 6e4); return en ? (x.getUTCMonth() + 1) + '/' + x.getUTCDate() : p2(x.getUTCDate()) + '.' + p2(x.getUTCMonth() + 1) + '.'; };
      const decT = GS.decFor(tAll);
      const zeitText = (t) => { const min = t * fak; if (modus === 'zahl') return GS.fmt(t, decT); if (modus === 'uhr') return uhrText(min); const r = ((Math.round(min) % 1440) + 1440) % 1440; return datText(min) + (r ? ' ' + p2(Math.floor(r / 60)) + ':' + p2(r % 60) : ''); };

      /* ---------- Schritte und Meldungen */
      const SK = 4, stK = alles ? 0 : SK;
      const meld = [
        { m: B.t('{s} Stationen von {a} bis {b}', { s: S, a: stat[0].nm, b: stat[S - 1].nm }), u: B.t('Jede Linie ist ein Durchlauf: waagerecht liegt er an einer Station, schräg ist er auf dem Weg zur nächsten.') },
        { m: B.t('{n} {m}, Durchlaufzeit im Median {d}', { n: nR, m: M, d: fd(med) }), u: gm > 0 ? B.t('Im Mittel alle {d} ein neuer Start, Takt {r}', { d: fd(gm, Math.abs(gm - Math.round(gm)) < 1e-9 ? 0 : Math.max(dec, 1)), r: takt || B.t('regelmäßig') }) : '' },
        { m: soll != null ? B.t('Ab gemeinsamem Start: {a} von {n} im Soll von {s}', { a: imSoll, n: V.length, s: fd(soll) }) : B.t('Ab gemeinsamem Start: {a} bis {b}', { a: fd(schnell.dlz), b: fd(langsam.dlz) }),
          u: B.t('Schnellster: {a} ({x}) · Langsamster: {b} ({y})', { a: schnell.nm, x: fd(schnell.dlz), b: langsam.nm, y: fd(langsam.dlz) }) },
        eng.art === 'station'
          ? { m: B.t('{e}: {p} der Durchlaufzeit sind Liegezeit dort', { e: engName, p: pz(eng.anteil) }), u: B.t('Liegezeit dort zusammen {a}, an allen übrigen Stationen zusammen {b}', { a: fd(eng.sum), b: fd(eng.andere) }) }
          : { m: B.t('{e}: {p} der Durchlaufzeit', { e: engName, p: pz(eng.anteil) }), u: B.t('Auf dieser Teilstrecke zusammen {a}, auf allen übrigen zusammen {b}', { a: fd(eng.sum), b: fd(eng.andere) }) }
      ];
      if (!alles) {
        B.schritt(0, B.t('Stationen und Zeitachse'));
        B.schritt(1, B.t('{n} {m} nach ihrem Start', { n: nR, m: M }));
        B.schritt(2, B.t('Vergleich ab gemeinsamem Start'));
        B.schritt(3, engName);
        B.schritt(4, B.t('Überholungen und Kernsatz'));
      }

      /* ---------- Kernsatz */
      let kz;
      if (eng.stark) {
        kz = { zahlText: pz(eng.anteil), zahl: { wert: eng.anteil * 100, dec: 0, suffix: GS.einheitSuffix('%') } };
        if (eng.art === 'station') kz.text = eng.sum > eng.andere ? B.t('der Durchlaufzeit liegen die {m} an der Station {s}, mehr als an allen anderen Stationen zusammen.', { m: M, s: stat[eng.k].nm })
          : B.t('der Durchlaufzeit liegen die {m} an der Station {s}, länger als an jeder anderen Station.', { m: M, s: stat[eng.k].nm });
        else kz.text = B.t('der Durchlaufzeit entfallen auf den Weg von {a} nach {b}, mehr als auf jede andere Teilstrecke.', { a: stat[eng.k].nm, b: stat[eng.k + 1].nm });
        kz.tip = GS.tip(engName, [B.t('Zeit dort zusammen: {v}', { v: fd(eng.sum) }), B.t('Im Median je Durchlauf: {v}', { v: fd(eng.med) }), B.t('Summe aller Durchlaufzeiten: {v}', { v: fd(sumDl) }), B.t('Anteil: {p}', { p: pz(eng.anteil, 1) })]);
      } else {
        /* ohne deutlichen Engpass trägt die Durchlaufzeit den Kernsatz */
        const dM = Math.abs(med - Math.round(med)) < 1e-9 ? 0 : dec;
        kz = { zahlText: fd(med), zahl: { wert: med, dec: dM, suffix: einT ? GS.einheitSuffix(einT) : '' } };
        kz.text = soll != null ? B.t('Durchlaufzeit im Median; {a} von {n} {m} bleiben im Soll von {s}.', { a: imSoll, n: V.length, m: M, s: fd(soll) })
          : B.t('Durchlaufzeit im Median; {a} ist mit {x} am schnellsten, {b} braucht {y}.', { a: schnell.nm, x: fd(schnell.dlz), b: langsam.nm, y: fd(langsam.dlz) });
        kz.tip = GS.tip(B.t('Durchlaufzeit'), [B.t('Median: {v}', { v: fd(med) }), B.t('Schnellster: {a} ({d})', { a: schnell.nm, d: fd(schnell.dlz) }), B.t('Langsamster: {a} ({d})', { a: langsam.nm, d: fd(langsam.dlz) }), soll != null ? B.t('im Soll: {a} von {n}', { a: imSoll, n: V.length }) : null]);
      }
      kz.text = kz.text.replace(/\.\.$/, '.');
      const subTeile = [
        !eng.stark ? B.t('{e} ({p} der Durchlaufzeit)', { e: engName, p: pz(eng.anteil) })
          : soll != null ? B.t('Durchlaufzeit im Median {d}, {a} von {n} im Soll von {s}', { d: fd(med), a: imSoll, n: V.length, s: fd(soll) }) : B.t('Durchlaufzeit im Median {d}, von {a} bis {b}', { d: fd(med), a: fd(schnell.dlz), b: fd(langsam.dlz) }),
        !ueb.length ? B.t('Keine Überholungen') : ueb.length === 1 ? B.t('Eine Überholung: {a} überholt {b} {o}', { a: ueb[0].wer.nm, b: ueb[0].wen.nm, o: ortText(ueb[0].ort) })
          : topOrt[1] > 1 ? B.t('{n} Überholungen, {k} davon {o}', { n: ueb.length, k: topOrt[1], o: ortText(topOrt[0]) }) : B.t('{n} Überholungen an verschiedenen Orten', { n: ueb.length }),
        gm > 0 && takt ? B.t('Im Mittel alle {d} ein neuer Start, Takt {r}', { d: fd(gm, Math.abs(gm - Math.round(gm)) < 1e-9 ? 0 : Math.max(dec, 1)), r: takt }) : '',
        streu ? B.t('Größte Streuung zwischen {a} und {b}', { a: stat[streu.k].nm, b: stat[streu.k + 1].nm }) : ''];

      /* ---------- Maße: Rahmen oben, Achse, Stationen, Endmarken unten, rechts die Spalte */
      const kw = box.w;
      kz.sub = reihe(B, subTeile, sm, 400, kernMass(B, kw, kz).tw, 2);
      const mFS = B.fs('untertitel'), km = kernMass(B, kw, kz), mw = kw - 48;
      const zeilen2 = (s, size, weight, w, maxL) => { let ls = GS.wrap(s || ' ', size, weight, w, T); if (ls.length > maxL) ls = ls.slice(0, maxL - 1).concat([kuerzen(T, ls.slice(maxL - 1).join(' '), size, weight, w)]); return ls; };
      const uL = Math.min(2, GS.max(meld.map((x) => zeilen2(x.u, lab, 400, mw, 2).length)));
      const hK = alles ? km.h : Math.max(km.h, Math.ceil(mFS * lh + 8 + uL * lab * lh + 36));
      const spalte = B.fb('spalte', true) && nR <= MAXSP && box.w >= 1150;   /* in schmalen Formaten hat die Zeitachse Vorrang */
      if (B.fb('spalte', true) && nR > MAXSP) B.warnung('Mehr als {n} Durchläufe: Die Spalte mit den Durchlaufzeiten entfällt.', { n: MAXSP });
      const engWort = eng.stark ? B.t('Engpass') : eng.art === 'station' ? B.t('längste Liegezeit') : B.t('längste Teilstrecke');
      const nameMax = Math.min(box.w * (spalte ? 0.2 : 0.25), Math.max(110, GS.max(stat.map((s) => GS.textW(s.nm, lab, 400, T))) + 20, GS.textW(engWort, sm, 700, T) + 20));
      const colW = spalte ? GS.clamp(box.w * 0.2, 240, 380) : 0;
      const xL = box.x + nameMax + 12, xR = box.x + box.w - (spalte ? colW + 40 : 12);
      const axE = modus === 'zahl' ? (einT || B.t('Zeit')) : modus === 'uhr' ? B.t('Uhrzeit') : B.t('Datum'), axG = B.t('{e} ab Start', { e: einT || B.t('Zeit') });
      const axL = Math.max(B.mass(gross(axE), sm, 700, nameMax - 8).lines, alles ? 1 : B.mass(gross(axG), sm, 700, nameMax - 8).lines) > 1 ? 2 : 1;
      const yAx = box.y + hK + 20 + (axL - 1) * sm * lh, yT = yAx + sm * lh + 10, endH = 2 * sm * lh + 18, yB = box.y + box.h - endH;
      if (xR - xL < 260) B.warnung('Wenig Platz für die Zeitachse: größeres Format wählen oder die Spalte ausblenden.');
      /* Lage der Stationen: gleich verteilt oder nach Abstand */
      const abst = stat.map((s, k) => (k && GS.isNum(s.abstand) && GS.num(s.abstand) > 0 ? GS.num(s.abstand) : null)), gegeben = abst.filter((v) => v != null);
      const dSt = stat.map((s, k) => (k === 0 ? 0 : abst[k] != null ? abst[k] : gegeben.length ? median(gegeben) : 1)), cum = []; dSt.reduce((a, d, k) => { cum[k] = a + d; return a + d; }, 0);
      const tot = cum[S - 1] || 1, minAnt = GS.min(dSt.slice(1)) / tot;
      const delta = Math.min(4, (yB - yT) * minAnt * 0.4 / nR), bandH = nR * delta + 10, pad = bandH / 2 + 2;
      const ys = cum.map((c) => yT + pad + c / tot * (yB - yT - 2 * pad));
      const sw = GS.clamp(delta * 0.75, 1.2, 3), off = (k) => (k - (nR - 1) / 2) * delta;
      const X = (t) => xL + 12 + (t - tMin) / (tMax - tMin) * (xR - xL - 24);
      const gem = (R, t) => t - R.start + tMin;   /* Zeit ab gemeinsamem Start */

      /* ---------- Rahmen oben: Meldung je Schritt, am Ende der Kernsatz */
      const fr = rahmen(B, 'mz:f', box.x, box.y, kw, hK, { st: 0, ord: 0 }, alles ? 'primary' : 'line');
      if (!alles) {
        fr.zv = { [SK]: { stroke: T.c.primary } };
        const mH = mFS * lh, my = box.y + (hK - mH - 8 - uL * lab * lh) / 2;
        const mt = (s) => kuerzen(T, meld[s].m, mFS, 700, mw), ut = (s) => zeilen2(meld[s].u, lab, 400, mw, uL);
        const t1 = B.text({ id: 'mz:t', x: box.x + 24, y: my, w: mw, text: mt(0), size: mFS, weight: 700, color: 'text', st: 0, ord: 1, dim: false, ef: 'einblenden', maxLines: 1, aus: SK });
        const u0 = ut(0), t2 = B.text({ id: 'mz:u', x: box.x + 24, y: my + mH + 8, w: mw, h: uL * lab * lh, text: u0.join(' '), size: lab, color: 'muted', st: 0, ord: 1, dim: false, ef: 'einblenden', maxLines: uL, aus: SK });
        t1.zv = {}; t2.zv = {};
        for (let s = 1; s < SK; s++) { const a = mt(s), b = ut(s); t1.zv[s] = { text: a, lines: [a] }; t2.zv[s] = { text: b.join(' '), lines: b }; }
      }
      kernZeichnen(B, box.x, box.y, kw, hK, kz, { st: stK, ord: 2, dim: false });

      /* ---------- Zeitachse oben mit Rasterlinien: echte Zeit, im Vergleichsschritt Zeit ab Start */
      const tickW = (labs) => GS.max(labs.map((s) => GS.textW(s, sm, 400, T))) + 28;
      const echteTicks = (() => {
        const lo = tMin * fak, hi = tMax * fak, maxN = (n0) => Math.max(2, Math.floor((xR - xL) / n0));
        if (modus === 'zahl') { for (const m of [10, 8, 6, 5, 4, 3, 2]) { const t = GS.ticks(tMin, tMax, m).filter((v) => v >= tMin - 1e-9 && v <= tMax + 1e-9), dT = GS.decFor(t), l = t.map((v) => GS.fmt(v, dT)); if (t.length < 2 || (X(t[1]) - X(t[0])) >= tickW(l)) return t.map((v, i) => ({ t: v, l: l[i] })); } return [{ t: tMin, l: zeitText(tMin) }]; }
        const tage = modus === 'datum' && hi - lo >= 2880;
        const stufen = tage ? [1, 2, 3, 7, 14, 28, 56, 91, 182, 364].map((d) => d * 1440) : [1, 2, 5, 10, 15, 20, 30, 60, 120, 180, 240, 360, 720, 1440, 2880];
        const fmtT = (m) => (tage ? datText(m) : modus === 'datum' && ((m % 1440) + 1440) % 1440 === 0 ? datText(m) : uhrText(modus === 'datum' ? ((m % 1440) + 1440) % 1440 : m));
        const n0 = tickW([fmtT(lo)]);
        for (const st of stufen) { if ((hi - lo) / st > maxN(n0)) continue; const o = []; for (let m = Math.ceil(lo / st - 1e-9) * st; m <= hi + 1e-6; m += st) o.push({ t: m / fak, l: fmtT(m) }); if (o.length) return o; }
        return [{ t: tMin, l: fmtT(lo) }];
      })();
      const spanMax = GS.max(runs.map((R) => R.ende - R.start)) || 1;
      const gemTicks = (() => { for (const m of [10, 8, 6, 5, 4, 3, 2]) { const t = GS.ticks(0, spanMax, m).filter((v) => v <= spanMax + 1e-9), dT = GS.decFor(t); if (t.length < 2 || (X(tMin + t[1]) - X(tMin + t[0])) >= tickW(t.map((v) => GS.fmt(v, dT)))) return t.map((v) => ({ t: tMin + v, l: GS.fmt(v, dT) })); } return [{ t: tMin, l: '0' }]; })();
      const achse = (pref, ticks, st, aus) => ticks.forEach((q, i) => {
        const x = X(q.t), lw2 = GS.textW(q.l, sm, 400, T) / 2 + 2, lx = GS.clamp(x, xL - 8 + lw2, xR + 8 - lw2);
        B.line({ id: 'gx:' + pref + ':' + i, role: 'achse', x1: x, y1: yT - 4, x2: x, y2: yB, stroke: 'line', sw: 1, st, aus, dim: false, ef: 'einblenden' });
        B.text({ id: 'gl:' + pref + ':' + i, role: 'achse', x: lx - 80, y: yAx, w: 160, text: q.l, size: sm, color: 'muted', align: 'center', st, aus, dim: false, ef: 'einblenden', maxLines: 1 });
      });
      if (alles) achse('e', echteTicks, 0);
      else { achse('e', echteTicks, 0, 2); achse('g', gemTicks, 2, 3); achse('e2', echteTicks, 3); }
      const axZ = (s) => zeilen2(gross(s), sm, 700, nameMax - 8, axL), axH = axL * sm * lh, a0 = axZ(axE);
      const ax = B.text({ id: 'ax:e', role: 'achse', x: box.x, y: yAx + sm * lh - axH, w: nameMax - 8, h: axH, text: a0.join(' '), size: sm, weight: 700, color: 'muted', align: 'right', va: 'bottom', st: 0, dim: false, ef: 'einblenden', maxLines: axL });
      if (!alles) { const a1 = axZ(axG); ax.zv = { 2: { text: a1.join(' '), lines: a1 }, 3: { text: a0.join(' '), lines: a0 } }; }

      /* ---------- Stationen als Bänder mit Namen links */
      const nameW = nameMax - 14, gapMin = GS.min(ys.slice(1).map((y, k) => y - ys[k])), nameL = gapMin - bandH >= lab * lh * 1.2 ? 2 : 1;
      const nmTxt = (s) => (nameL === 2 && B.mass(s, lab, 400, nameW).lines <= 2 ? s : kuerzen(T, s, lab, 400, nameW));
      if (stat.some((s) => nmTxt(s.nm) !== s.nm)) B.warnung('Lange Stationsnamen werden gekürzt; die Tabelle behält den vollen Namen.');
      stat.forEach((s, k) => {
        const l = liege[k], tip = GS.tip(s.nm, [l.n ? B.t('Liegezeit zusammen: {v}', { v: fd(l.sum) }) : null, l.n ? B.t('Liegezeit im Median: {v}', { v: fd(l.med) }) : null, B.t('Halte: {n}', { n: runs.filter((R) => R.p[k]).length })]);
        B.rect({ id: 'sb:' + k, x: xL, y: ys[k] - bandH / 2, w: xR - xL, h: bandH, rx: 3, fill: 'panel2', st: 0, ord: 1 + k * 0.1, ef: 'einblenden', tip });
        B.text({ id: 'sn:' + k, x: box.x, y: ys[k], vAnchor: 'middle', w: nameW, text: nmTxt(s.nm), size: lab, color: 'text', align: 'right', maxLines: nameL, st: 0, ord: 1 + k * 0.1, ef: 'einblenden', tip, bind: s.bind });
      });
      /* Engpass: Band mit Rahmen ringsum und Wort unter dem Namen (Schritt 3) */
      const stE = alles ? 0 : 3, engFill = GS.mix(T.c.accent, T.c.bg, T.dark ? 0.72 : 0.8);
      if (eng.art === 'station') B.rect({ id: 'eng', x: xL, y: ys[eng.k] - bandH / 2, w: xR - xL, h: bandH, rx: 3, fill: engFill, stroke: 'accent', sw: 2, st: stE, ord: 0, ef: 'einblenden', tip: kz.tip });
      else B.rect({ id: 'eng', x: xL, y: ys[eng.k] + bandH / 2 + 2, w: xR - xL, h: Math.max(4, ys[eng.k + 1] - ys[eng.k] - bandH - 4), rx: 3, fill: engFill, stroke: 'accent', sw: 2, st: stE, ord: 0, ef: 'einblenden', tip: kz.tip });
      /* Wort unter dem Stationsnamen; ist dort kein Platz bis zur nächsten Station, steht es rechts über dem Band */
      const hN = (k) => B.mass(nmTxt(stat[k].nm), lab, 400, nameW).h, engC = GS.kontrast(T.c.accent, T.c.bg) >= 4.5 ? T.c.accent : 'accentText';
      let engY = eng.art === 'station' ? ys[eng.k] + hN(eng.k) / 2 + 2 : (ys[eng.k] + ys[eng.k + 1]) / 2 - sm * lh / 2;
      const engPlatz = eng.art !== 'station' || eng.k === S - 1 || engY + sm * lh <= ys[eng.k + 1] - hN(eng.k + 1) / 2 - 2;
      if (engPlatz) B.text({ id: 'engw', x: box.x, y: engY, w: nameW, text: kuerzen(T, engWort, sm, 700, nameW), size: sm, weight: 700, color: engC, align: 'right', maxLines: 1, st: stE, ord: 1, ef: 'einblenden', dim: false, tip: kz.tip });
      else { const w0 = Math.min(GS.textW(engWort, sm, 700, T) + 14, xR - xL); B.text({ id: 'engw', x: xR - w0, y: ys[eng.k] - bandH / 2 - sm * lh - 6, w: w0, h: sm * lh + 4, text: kuerzen(T, engWort, sm, 700, w0 - 8), size: sm, weight: 700, color: engC, fill: T.c.bg, align: 'center', va: 'middle', maxLines: 1, st: stE, ord: 1, ef: 'einblenden', dim: false, tip: kz.tip }); }

      /* ---------- Durchläufe als Linienzüge; im Vergleichsschritt alle ab demselben Start */
      const hebeR = hebe ? runs.find((R) => R.nm === hebe) : null;
      const fLinie = (R) => (hebeR ? (R === hebeR ? T.c.title : GS.mix(T.c.primary, T.c.bg, 0.45)) : T.c.primary);
      const punkte = (R, gemein) => { const o = []; R.p.forEach((p, k) => { if (!p) return; const y = ys[k] + off(R.k), tx = (t) => X(gemein ? gem(R, t) : t); o.push([tx(p.an), y]); if (p.ab != null && p.ab > p.an + 1e-9) o.push([tx(p.ab), y]); }); return o; };
      const lauftip = (R) => GS.tip(R.nm, [B.t('Start: {t}', { t: zeitText(R.start) }), B.t('Ende: {t}', { t: zeitText(R.ende) }), R.halte >= 2 ? B.t('Durchlaufzeit: {d}', { d: fd(R.dlz) }) : null,
        eng.art === 'station' && R.p[eng.k] && R.p[eng.k].ab != null ? B.t('Liegezeit an der Station {s}: {d}', { s: stat[eng.k].nm, d: fd(R.p[eng.k].ab - R.p[eng.k].an) }) : null]);
      const zeichnung = runs.slice().sort((a, b) => (a === hebeR) - (b === hebeR));
      zeichnung.forEach((R) => {
        const pts = punkte(R, false); if (pts.length < 1) return;
        if (pts.length === 1) pts.push([pts[0][0] + 0.5, pts[0][1]]);
        const e = B.poly({ id: 'r:' + R.k, pts, stroke: fLinie(R), sw: R === hebeR ? sw * 1.8 : sw, st: alles ? 0 : 1, ord: alles ? 0 : 1 + R.k * Math.min(0.25, 3 / nR), ef: 'zeichnen', tip: lauftip(R), bind: D.cellBind(R.r, B, 'lauf'), grp: R.nm });
        if (!alles) { const g2 = GS.cleanPts(punkte(R, true)), g1 = GS.cleanPts(pts); if (g2.length === g1.length) e.zv = { 2: { pts: g2 }, 3: { pts: g1 } }; }
      });
      /* Liegezeit am Engpass hervorgehoben (Schritt 3) */
      runs.forEach((R) => {
        const k = eng.k, p = R.p[k], q = R.p[k + 1], y = ys[k] + off(R.k);
        let x1, y1, x2, y2;
        if (eng.art === 'station') { if (!p || p.ab == null || p.ab <= p.an + 1e-9) return; x1 = X(p.an); x2 = X(p.ab); y1 = y2 = y; }
        else { if (!p || !q) return; x1 = X(p.ab != null ? p.ab : p.an); y1 = y; x2 = X(q.an); y2 = ys[k + 1] + off(R.k); }
        B.line({ id: 'ld:' + R.k, x1, y1, x2, y2, stroke: 'accent', sw: sw + 0.4, st: stE, ord: 1 + R.k * Math.min(0.2, 2.4 / nR), ef: 'zeichnen', tip: lauftip(R), grp: R.nm });
      });
      if (!alles) B.hebe(stE, ['eng', 'engw', 'ld', 'sn:' + eng.k].concat(eng.art === 'strecke' ? ['sn:' + (eng.k + 1)] : []));

      /* ---------- Endmarken: schnellster, langsamster und hervorgehobener Durchlauf an der letzten Station */
      const marken = [];
      if (schnell.voll) marken.push({ R: schnell, t: B.t('Schnellster: {a} ({d})', { a: schnell.nm, d: fd(schnell.dlz) }) });
      if (langsam.voll && langsam !== schnell) marken.push({ R: langsam, t: B.t('Langsamster: {a} ({d})', { a: langsam.nm, d: fd(langsam.dlz) }) });
      if (hebeR && hebeR.voll && hebeR !== schnell && hebeR !== langsam) marken.push({ R: hebeR, t: B.t('{a} ({d})', { a: hebeR.nm, d: fd(hebeR.dlz) }) });
      const yE = ys[S - 1] + bandH / 2 + 6, zH = sm * lh + 2;
      const legeMarken = (gemein) => {
        const belegt = [[], []];
        return marken.map((mk) => {
          const ex = X(gemein ? gem(mk.R, mk.R.ende) : mk.R.ende), w = Math.min(GS.textW(mk.t, sm, 700, T) + 4, xR - xL);
          let x = GS.clamp(ex - w / 2, xL, xR - w), row = 0;
          while (row < 2 && belegt[row].some(([a, b]) => x < b + 16 && x + w > a - 16)) row++;
          if (row > 1) row = 1;
          belegt[row].push([x, x + w]);
          return { ex, x, w, y: yE + row * zH };
        });
      };
      const mE = legeMarken(false), mG = alles ? null : legeMarken(true), stM = alles ? 0 : 2;
      marken.forEach((mk, i) => {
        const a = alles ? mE[i] : mG[i], ey = ys[S - 1] + off(mk.R.k);
        const d = B.circle({ id: 'ep:' + i, cx: a.ex, cy: ey, r: sw + 3, fill: 'title', st: stM, ord: 2, ef: 'einblenden', grp: mk.R.nm, tip: lauftip(mk.R) });
        const t = B.text({ id: 'el:' + i, x: a.x, y: a.y, w: a.w, text: mk.t, size: sm, weight: 700, color: 'text', align: 'center', maxLines: 1, st: stM, ord: 2, ef: 'einblenden', grp: mk.R.nm, tip: lauftip(mk.R), bind: D.cellBind(mk.R.r, B, 'lauf') });
        if (!alles) { d.zv = { 3: { cx: mE[i].ex } }; t.zv = { 3: { x: mE[i].x } }; if (Math.abs(mE[i].y - a.y) > 0.5) t.zv[3].y = mE[i].y; }
      });

      /* ---------- Soll im Vergleichsschritt als senkrechte Linie */
      if (!alles && soll != null && tMin + soll <= tMax + spanMax) {
        const sx = X(tMin + soll);
        if (sx <= xR) {
          B.line({ id: 'soll', role: 'referenz', x1: sx, y1: yT - 4, x2: sx, y2: yB, stroke: 'text', sw: 2, dash: true, st: 2, aus: 3, dim: false, ef: 'einblenden' });
          const st0 = B.t('Soll {s}', { s: fd(soll) }), w0 = GS.textW(st0, sm, 700, T) + 12;
          B.text({ id: 'soll:t', x: GS.clamp(sx + 8, xL, xR - w0), y: ys[0], vAnchor: 'middle', w: w0, text: st0, size: sm, weight: 700, color: 'text', maxLines: 1, st: 2, aus: 3, dim: false, ef: 'einblenden', bind: 'felder.soll' });
        }
      }

      /* ---------- Überholungen: Ring am Ort, bis zu vier Orte mit Satz (Schritt 4) */
      const stU = alles ? 0 : SK, gruppen = new Map();
      ueb.forEach((u) => { const key = u.ort + '|' + u.wer.k; if (!gruppen.has(key)) gruppen.set(key, { wer: u.wer, ort: u.ort, st: u.st, k0: u.k0, k1: u.k1, L: [] }); gruppen.get(key).L.push(u); });
      let G = Array.from(gruppen.values()).sort((a, b) => b.L.length - a.L.length || a.wer.k - b.wer.k);
      if (G.length > MAXR) { B.warnung('{n} Orte mit Überholungen: markiert werden die {k} mit den meisten.', { n: G.length, k: MAXR }); G = G.slice(0, MAXR); }
      const rr = GS.clamp(bandH * 0.42, 11, 22), belegtU = [];
      G.forEach((q, i) => {
        const u0 = q.L[0];
        const cx = X(mittel(q.L.map((u) => u.t))), cy = q.st ? ys[q.k1] + off(q.wer.k) : mittel(q.L.map((u) => ys[u.k0] + u.f * (ys[u.k1] - ys[u.k0])));
        const tip = GS.tip(B.t('Überholung {o}', { o: ortText(q.ort) }), q.L.map((u) => B.t('{a} überholt {b}', { a: u.wer.nm, b: u.wen.nm })).slice(0, 8));
        B.circle({ id: 'ov:' + i, cx, cy, r: rr, fill: null, stroke: 'title', sw: 2.5, st: stU, ord: 3 + i * 0.1, ef: 'einblenden', tip, grp: q.wer.nm });
        if (i >= 4) return;
        const tx = q.L.length > 1 ? B.t('{a} überholt {n} andere', { a: q.wer.nm, n: q.L.length }) : B.t('{a} überholt {b}', { a: q.wer.nm, b: u0.wen.nm });
        const w = GS.textW(tx, sm, 700, T) + 14, h = sm * lh + 4;
        const yTop = q.st ? ys[q.k1] - bandH / 2 - h - 4 : cy - rr - h - 4;
        const x = GS.clamp(cx - w / 2, xL, xR - w);
        if (belegtU.some(([a, b, c, d]) => x < b + 8 && x + w > a - 8 && yTop < d + 4 && yTop + h > c - 4) || yTop < yT - 2) return;
        belegtU.push([x, x + w, yTop, yTop + h]);
        B.text({ id: 'ovl:' + i, x, y: yTop, w, h, text: tx, size: sm, weight: 700, color: 'text', fill: T.c.bg, align: 'center', va: 'middle', maxLines: 1, st: stU, ord: 3.5 + i * 0.1, ef: 'einblenden', tip, grp: q.wer.nm });
      });

      /* ---------- Spalte rechts: Durchlaufzeit je Durchlauf in Startreihenfolge, mit Soll */
      if (spalte) {
        const cx0 = xR + 40, rowH = Math.min((yB - yT) / nR, sm * lh * 2.2), bh = Math.max(4, Math.min(rowH * 0.56, 22));
        const nw = Math.min(colW * 0.34, GS.max(runs.map((R) => GS.textW(R.nm, sm, 700, T))) + 10);
        const fz0 = (v) => GS.fmt(v, dec), vw = GS.max(runs.map((R) => GS.textW(fz0(R.dlz), sm, 700, T))) + 4, bx = cx0 + nw + 6, bw = Math.max(20, colW - nw - vw - 18);
        const hi = Math.max(GS.max(runs.map((R) => R.dlz)), soll || 0) || 1, xs = (v) => bx + Math.max(0, v) / hi * bw;
        const zeigeZeilen = rowH >= sm * lh * 0.98;
        if (!zeigeZeilen) B.warnung('Viele Durchläufe: Die Spalte zeigt die Balken ohne Namen und Werte.');
        const stC = alles ? 0 : 2;
        B.text({ id: 'dz:h', x: cx0, y: yAx, w: colW, text: kuerzen(T, einT ? B.t('Durchlaufzeit ({e})', { e: einT }) : B.t('Durchlaufzeit'), sm, 700, colW), size: sm, weight: 700, color: 'muted', maxLines: 1, st: stC, ord: 0, ef: 'einblenden', dim: false });
        runs.forEach((R) => {
          const cy = yT + (R.k + 0.5) * rowH, base = { st: stC, ord: 1 + R.k * Math.min(0.15, 2 / nR), grp: R.nm };
          const ok = R.halte >= 2, ueber = soll != null && ok && R.dlz > soll + 1e-9, fett = R === schnell || R === langsam || R === hebeR;
          const tip = GS.tip(R.nm, [ok ? B.t('Durchlaufzeit: {d}', { d: fd(R.dlz) }) : B.t('nur ein Halt'), soll != null && ok ? (ueber ? B.t('{d} über dem Soll', { d: fd(R.dlz - soll) }) : B.t('im Soll')) : null, !R.voll && ok ? B.t('nicht alle Stationen erreicht') : null]);
          const letzte = R.p.filter(Boolean).slice(-1)[0];
          if (zeigeZeilen) B.text(Object.assign({ id: 'dz:n:' + R.k, x: cx0, y: cy, vAnchor: 'middle', w: nw, text: kuerzen(T, R.nm, sm, fett ? 700 : 400, nw - 4), size: sm, weight: fett ? 700 : 400, color: hebeR && R !== hebeR ? 'muted' : 'text', maxLines: 1, ef: 'einblenden', tip, bind: D.cellBind(R.r, B, 'lauf') }, base));
          B.rect(Object.assign({ id: 'dz:b:' + R.k, x: bx, y: cy - bh / 2, w: Math.max(1, xs(ok ? R.dlz : 0) - bx), h: bh, rx: 2, fill: ueber ? GS.mix(T.c.primary, T.c.bg, 0.55) : R === hebeR ? 'title' : 'primary', ef: 'wachsen', ori: 'links', tip, bind: D.cellBind(letzte.r, B, 'ankunft') }, base));
          if (zeigeZeilen && ok) B.text(Object.assign({ id: 'dz:w:' + R.k, x: cx0 + colW - vw, y: cy, vAnchor: 'middle', w: vw, text: fz0(R.dlz), size: sm, weight: fett ? 700 : 400, color: 'text', align: 'right', maxLines: 1, ef: 'einblenden', tip, zahl: { wert: R.dlz, dec }, bind: D.cellBind(letzte.r, B, 'ankunft') }, base));
        });
        if (soll != null) {
          const sx = xs(soll), st0 = B.t('Soll {s}', { s: fd(soll) }), w0 = Math.min(colW, GS.textW(st0, sm, 700, T) + 8);
          const yZ = yT + nR * rowH;
          B.line({ id: 'dz:s', role: 'referenz', x1: sx, y1: yT - 4, x2: sx, y2: yZ + 4, stroke: 'text', sw: 2, dash: true, st: stC, ord: 2, ef: 'einblenden' });
          B.text({ id: 'dz:st', x: GS.clamp(sx - w0 / 2, cx0, cx0 + colW - w0), y: yZ + 8, w: w0, text: st0, size: sm, weight: 700, color: 'text', align: 'center', maxLines: 1, st: stC, ord: 2, ef: 'einblenden', bind: 'felder.soll' });
        }
      }
    }
  });
})();
