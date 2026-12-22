/* vizfoo · Module: Prozesse, Entscheidungen und Gremien (5)
   Prozessvarianten aus Ereignisdaten (Prozess-Mining), paarweiser Vergleich mit Gewichten (AHP), Risikowanderung in der Risikomatrix,
   Sitzverteilung im Halbkreis mit minimalen Gewinnkoalitionen, Zinsstrukturkurve im Zeitverlauf. */
'use strict';

(() => {
  const D = GS.D, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const pz = (f, d) => GS.fmt(f * 100, d != null ? d : (Math.abs(f * 100) < 10 && f !== 0 ? 1 : 0)) + GS.einheitSuffix('%');
  const pc = (v, dec) => GS.fmt(v, dec) + GS.einheitSuffix('%');
  /* Wort im englischen Satz klein (Bezeichnungen wie „Query“ oder „Data protection“ mitten im Satz), nur wenn das erste Wort schlicht großgeschrieben ist */
  const kleinEn = (s) => (GS.inhalt === 'en' && /^[A-Z][a-z]+$/.test(String(s).split(/\s/)[0]) ? String(s).charAt(0).toLowerCase() + String(s).slice(1) : s);
  /* Bildunterschrift je Schritt (für Video, Untertitel und Lesefassung) */
  const unterschrift = (B, k, txt) => { B.root.stepText = B.root.stepText || {}; if (txt && !B.root.stepText[k]) B.root.stepText[k] = txt; };
  const reihe = (namen, B) => (namen.length < 2 ? namen.join('') : B.t('{a} und {b}', { a: namen.slice(0, -1).join(', '), b: namen[namen.length - 1] }));

  /* ================================================================ 190 Prozessvarianten (Prozess-Mining) */
  const PM = {};
  /* Zeitstempel in Stunden: 2026-03-02 09:15, 02.03.2026 09:15, 02.03.2026 oder eine Zahl (Stunden) */
  PM.zeit = (v) => {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const s = String(v == null ? '' : v).trim(); if (!s) return null;
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(s);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) / 3.6e6;
    m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:,?\s+(\d{1,2}):(\d{2}))?/.exec(s);
    if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)) / 3.6e6;
    return GS.isNum(s) ? GS.num(s) : null;
  };
  /* Beispiel: 40 Kreditanträge, Ereignisprotokoll mit festem Startwert erzeugt (immer gleich) */
  PM.beispiel = (() => {
    const rnd = GS.rng(4711), p2 = (n) => String(n).padStart(2, '0');
    const V = [[22, ['Eingang', 'Prüfung', 'Bonität', 'Entscheid', 'Auszahlung']], [7, ['Eingang', 'Prüfung', 'Rückfrage', 'Prüfung', 'Bonität', 'Entscheid', 'Auszahlung']],
      [5, ['Eingang', 'Prüfung', 'Bonität', 'Zweitvotum', 'Entscheid', 'Auszahlung']], [4, ['Eingang', 'Prüfung', 'Bonität', 'Entscheid', 'Absage']],
      [2, ['Eingang', 'Prüfung', 'Rückfrage', 'Prüfung', 'Bonität', 'Zweitvotum', 'Entscheid', 'Auszahlung']]];
    const DAUER = { 'Eingang>Prüfung': 0.6, 'Prüfung>Bonität': 1.4, 'Prüfung>Rückfrage': 0.5, 'Rückfrage>Prüfung': 4.7, 'Bonität>Entscheid': 1.8, 'Bonität>Zweitvotum': 0.7, 'Zweitvotum>Entscheid': 2.9, 'Entscheid>Auszahlung': 1.1, 'Entscheid>Absage': 0.4 };
    const L = []; V.forEach(([n, f]) => { for (let i = 0; i < n; i++) L.push(f); });
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = L[i]; L[i] = L[j]; L[j] = t; }
    const stempel = (h) => { const d = new Date(Date.UTC(2026, 2, 2) + Math.round(h * 4) * 9e5); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()) + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); };
    const z = [];
    L.forEach((f, i) => { let h = i * 14 + 8 + Math.floor(rnd() * 3); f.forEach((a, k) => { if (k) h += DAUER[f[k - 1] + '>' + a] * 24 * (0.6 + 0.8 * rnd()); z.push(['K-' + (101 + i), a, stempel(h)]); }); });
    return z;
  })();
  /* Auswertung: Graph der direkten Abfolgen, Varianten, Dauern */
  PM.analyse = (B) => {
    const sp = B.spalten().map((s) => s.k), rows = B.zeilen(), kantenSp = sp.includes('von') && sp.includes('nach');
    const K = new Map(), N = new Map();
    const kante = (a, b) => { const k = a + '\u0001' + b; let e = K.get(k); if (!e) { e = { von: a, nach: b, n: 0, dsum: 0, dn: 0, bind: null }; K.set(k, e); } return e; };
    const kn = (a) => { let x = N.get(a); if (!x) { x = { name: a, n: 0, start: 0, ende: 0, bind: null }; N.set(a, x); } return x; };
    const o = { K, N, faelle: 0, varianten: null, faktor: 1, einheit: 'Tage' };
    const wahl = B.f('einheit', 'auto');
    if (!kantenSp && rows.some((r) => !leer(r.fall) && !leer(r.aktivitaet))) {
      o.modus = 'ereignisse';
      const F = new Map(), dts = [];
      rows.forEach((r) => {
        const f = String(r.fall == null ? '' : r.fall).trim(), a = String(r.aktivitaet == null ? '' : r.aktivitaet).trim(); if (!f || !a) return;
        if (!F.has(f)) F.set(f, []); F.get(f).push({ a, t: PM.zeit(r.zeit), i: r._i, r });
      });
      const V = new Map();
      F.forEach((ev) => {
        ev.sort((p, q) => ((p.t == null || q.t == null) ? 0 : p.t - q.t) || p.i - q.i);
        o.faelle++; const seen = new Set();
        ev.forEach((x, k) => {
          const nd = kn(x.a); if (!seen.has(x.a)) { nd.n++; seen.add(x.a); } if (!nd.bind) nd.bind = D.cellBind(x.r, B, 'aktivitaet');
          if (k) { const e = kante(ev[k - 1].a, x.a); e.n++; if (!e.bind) e.bind = D.cellBind(x.r, B, 'zeit'); if (x.t != null && ev[k - 1].t != null) { const d = Math.max(0, x.t - ev[k - 1].t); e.dsum += d; e.dn++; dts.push(d); } }
        });
        kn(ev[0].a).start++; kn(ev[ev.length - 1].a).ende++;
        const key = ev.map((x) => x.a).join('\u0001'); if (!V.has(key)) V.set(key, { akt: ev.map((x) => x.a), n: 0 }); V.get(key).n++;
      });
      o.varianten = Array.from(V.values()).sort((a, b) => b.n - a.n || a.akt.length - b.akt.length);
      const med = dts.slice().sort((a, b) => a - b)[Math.floor(dts.length / 2)] || 0;
      o.einheit = wahl === 'Stunden' ? 'Stunden' : wahl === 'Tage' ? 'Tage' : (med >= 24 ? 'Tage' : 'Stunden');
      o.faktor = o.einheit === 'Tage' ? 1 / 24 : 1;
    } else {
      o.modus = 'kanten';
      const L = kantenSp ? rows.map((r) => ({ von: r.von, nach: r.nach, anzahl: r.anzahl, dauer: r.dauer, bind: D.cellBind(r, B, 'anzahl') }))
        : B.liste('kanten').map((x, i) => ({ von: x.ab, nach: x.bis, anzahl: x.anzahl, dauer: x.dauer, bind: 'felder.kanten.' + i + '.anzahl' }));
      L.forEach((x) => {
        const a = String(x.von == null ? '' : x.von).trim(), b = String(x.nach == null ? '' : x.nach).trim(); if (!a || !b) return;
        const e = kante(a, b), n = Math.max(0, GS.num(x.anzahl)); e.n += n; e.bind = e.bind || x.bind; kn(a); kn(b);
        if (GS.isNum(x.dauer) && n > 0) { e.dsum += Math.max(0, GS.num(x.dauer)) * n; e.dn += n; }
      });
      N.forEach((nd) => { let ein = 0, aus = 0; K.forEach((e) => { if (e.nach === nd.name && e.von !== nd.name) ein += e.n; if (e.von === nd.name && e.nach !== nd.name) aus += e.n; }); nd.n = Math.max(ein, aus); if (!ein) nd.start = aus; if (!aus) nd.ende = ein; });
      o.faelle = GS.sum(Array.from(N.values()).map((nd) => nd.start));
      o.einheit = wahl === 'Stunden' ? 'Stunden' : 'Tage';
    }
    /* Hauptpfad: häufigste Variante, sonst der stärkste Weg von einem Startpunkt */
    if (o.varianten && o.varianten.length) { o.hauptAkt = o.varianten[0].akt; o.hauptN = o.varianten[0].n; o.hauptGenau = true; }
    else {
      const st = Array.from(N.values()).sort((a, b) => b.start - a.start)[0]; const pfad = st ? [st.name] : [], seen = new Set(pfad); let min = Infinity;
      while (pfad.length) { const last = pfad[pfad.length - 1]; const nx = Array.from(K.values()).filter((e) => e.von === last && !seen.has(e.nach)).sort((a, b) => b.n - a.n)[0]; if (!nx) break; pfad.push(nx.nach); seen.add(nx.nach); min = Math.min(min, nx.n); }
      o.hauptAkt = pfad; o.hauptN = isFinite(min) ? min : 0; o.hauptGenau = false;
    }
    o.haupt = []; o.hauptAkt.forEach((a) => { if (!o.haupt.includes(a)) o.haupt.push(a); });
    o.hauptKanten = new Set(); for (let i = 1; i < o.hauptAkt.length; i++) o.hauptKanten.add(o.hauptAkt[i - 1] + '\u0001' + o.hauptAkt[i]);
    o.dauer = (e) => (e.dn ? e.dsum / e.dn * o.faktor : null);
    return o;
  };
  /* Abweichung einer Variante vom Hauptpfad in Worten */
  PM.abweichung = (akt, haupt, B) => {
    const z = (L) => { const m = new Map(); L.forEach((a) => m.set(a, (m.get(a) || 0) + 1)); return m; };
    const h = z(haupt), v = z(akt);
    if (akt.join('\u0001') === haupt.join('\u0001')) return B.t('Hauptpfad');
    const plus = Array.from(v.keys()).filter((a) => !h.has(a)), minus = Array.from(h.keys()).filter((a) => !v.has(a)), wdh = Array.from(v.keys()).filter((a) => h.has(a) && v.get(a) > h.get(a));
    if (plus.length === 1 && minus.length === 1) return B.t('{a} statt {b}', { a: plus[0], b: kleinEn(minus[0]) });
    const t = plus.map((a) => B.t('mit {a}', { a: kleinEn(a) })).concat(minus.map((a) => B.t('ohne {a}', { a: kleinEn(a) }))); if (!t.length && wdh.length) t.push(B.t('{a} wiederholt', { a: wdh[0] }));
    return t.length ? t.join(', ') : B.t('andere Reihenfolge');
  };

  GS.modul({
    key: 'prozessvarianten', gruppe: 'ablauf', name: 'Prozessvarianten aus Ereignisdaten (Prozess-Mining)', symbol: 'prozess',
    kurz: 'Aus einem Ereignisprotokoll (Fall, Aktivität, Zeitstempel) oder aus gezählten Übergängen entsteht der Graph der direkten Abfolgen: Kantenstärke nach Häufigkeit, mittlere Dauer an der Kante, der Hauptpfad hervorgehoben. Dazu der Anteil der Fälle auf dem Hauptpfad, die häufigsten Varianten und die längste Wartezeit.',
    daten: { spalten: [{ k: 'fall', label: 'Fall', typ: 'text' }, { k: 'aktivitaet', label: 'Aktivität', typ: 'text' }, { k: 'zeit', label: 'Zeitstempel', typ: 'text' }] },
    felder: [{ k: 'einheit', typ: 'auswahl', label: 'Einheit der Dauer', std: 'auto', opt: [['auto', 'automatisch'], ['Stunden', 'Stunden'], ['Tage', 'Tage']] },
      { k: 'varianten', typ: 'zahl', label: 'Varianten in der Liste', std: 4 },
      { k: 'kanten', typ: 'liste', label: 'Übergänge (statt Ereignisprotokoll, nur bei leerer Tabelle)', sub: [{ k: 'ab', typ: 'text', label: 'Von Aktivität' }, { k: 'bis', typ: 'text', label: 'Nach Aktivität' }, { k: 'anzahl', typ: 'zahl', label: 'Anzahl Fälle' }, { k: 'dauer', typ: 'zahl', label: 'Mittlere Dauer' }] }],
    plaene: [['std', 'Hauptpfad, Fälle, Abweichungen, Varianten, Engpass'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Gut die Hälfte der Kreditanträge läuft glatt durch, Rückfragen kosten im Mittel vier Tage', untertitel: 'Direkte Abfolgen im Antragsprozess, 40 Fälle, Zahl der Fälle und mittlere Dauer je Übergang', quelle: 'Ereignisprotokoll, Beispieldaten',
      felder: { einheit: 'auto', varianten: 4 },
      daten: { spalten: [{ k: 'fall', label: 'Fall', typ: 'text' }, { k: 'aktivitaet', label: 'Aktivität', typ: 'text' }, { k: 'zeit', label: 'Zeitstempel', typ: 'text' }], zeilen: PM.beispiel }
    },
    build(g, B) {
      const T = B.T, BX = B.box, hoch = BX.w < 1100, box = hoch ? Object.assign({}, BX, { h: Math.max(BX.h * 0.45, BX.h - 390) }) : BX, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', A = PM.analyse(B);
      if (A.N.size < 2 || !A.K.size) return B.warnung('Mindestens zwei Aktivitäten mit einem Übergang nötig: Fall, Aktivität und Zeitstempel oder Übergänge eintragen.');
      if (!GS.sum(Array.from(A.K.values()).map((e) => e.n))) return B.warnung('Alle Übergänge haben null Fälle: Anzahl der Fälle je Übergang eintragen.');
      if (A.N.size > 14) B.warnung('{n} Aktivitäten: Für ein lesbares Bild höchstens 14 verwenden, seltene zusammenfassen.', { n: A.N.size });
      const ein = A.einheit, einT = B.t(ein); let fd = (v) => GS.mitEinheit(GS.fmt(v, v < 10 ? 1 : 0), einT); const fdLang = fd;
      /* ---------- Schichtung: Hauptpfad als Rückgrat, übrige Aktivitäten darüber oder darunter */
      const col = new Map(A.haupt.map((a, i) => [a, i])), row = new Map(A.haupt.map((a) => [a, 0]));
      const kanten = Array.from(A.K.values()).filter((e) => e.von !== e.nach), seiten = Array.from(A.N.keys()).filter((a) => !col.has(a)).sort((a, b) => A.N.get(b).n - A.N.get(a).n);
      const belegt = [];
      for (let pass = 0; pass < 3; pass++) seiten.forEach((a) => {
        if (col.has(a) && pass > 0 && row.has(a)) return;
        const P = kanten.filter((e) => e.nach === a && col.has(e.von)).map((e) => col.get(e.von)), S = kanten.filter((e) => e.von === a && col.has(e.nach)).map((e) => col.get(e.nach));
        if (!P.length && !S.length && pass < 2) return;
        const c = P.length && S.length ? (GS.max(P) + GS.min(S)) / 2 : P.length ? GS.max(P) + 1 : S.length ? Math.max(0, GS.min(S) - 1) : 0;
        const terminal = !kanten.some((e) => e.von === a), pref = terminal ? 1 : -1;
        const kand = [pref, -pref, 2 * pref, -2 * pref, 3 * pref, -3 * pref].find((r) => !belegt.some((q) => q.r === r && Math.abs(q.c - c) < 0.95)) || 4;
        col.set(a, c); row.set(a, kand); belegt.push({ c, r: kand });
      });
      const nodes = Array.from(A.N.keys()).filter((a) => col.has(a)), rs = nodes.map((a) => row.get(a)), r0 = GS.min(rs), r1 = GS.max(rs);
      const C = Math.ceil(GS.max(nodes.map((a) => col.get(a)))) + 1;
      const breit = !hoch && (box.w - Math.min(400, box.w * 0.24) - 50) / C >= 230, panelW = hoch ? 0 : breit ? Math.min(400, box.w * 0.24) : box.w * 0.22, gx0 = box.x, gx1 = hoch ? box.x + box.w : box.x + box.w - panelW - (breit ? 50 : 36), colW = (gx1 - gx0) / C;
      /* schmale Flächen: kleinere Knotenschrift, kurze Einheiten an den Kanten */
      const schmal = !breit, ks = schmal ? sm : lab, wortW = GS.max(nodes.map((a) => GS.max(a.split(/[\s-]+/).map((t) => GS.textW(t, ks, 700, T))))) + 10, nw = Math.min(colW * 0.84, Math.max(Math.min(200, colW * (schmal ? 0.66 : 0.56)), wortW)), zwei = nodes.some((a) => GS.textW(a, ks, 700, T) > nw - 12), nh = Math.round(ks * 1.2 * (zwei ? 2 : 1) + sm * 1.2 + 26);
      if (schmal) fd = hoch ? (v) => GS.fmt(v, v < 10 ? 1 : 0) : (v) => GS.fmt(v, v < 10 ? 1 : 0) + (ein === 'Stunden' ? ' h' : B.t(' Tg.'));
      const rowGap = GS.clamp((box.h - nh) / Math.max(1, r1 - r0), nh + (hoch ? 48 : 70), nh + 190), hoehe = (r1 - r0) * rowGap + nh, y0 = hoch ? box.y + 6 : box.y + (box.h - hoehe) / 2;
      const R = new Map(); nodes.forEach((a) => { const cx = gx0 + colW * (col.get(a) + 0.5), cy = y0 + (row.get(a) - r0) * rowGap + nh / 2; R.set(a, { x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh, cx, cy }); });
      /* ---------- rechtwinklige Führung der Kanten */
      const maxN = GS.max(kanten.map((e) => e.n)) || 1, kanal = { '-1': 0, '1': 0 };
      const route = (e) => {
        const a = R.get(e.von), b = R.get(e.nach), ra = row.get(e.von), rb = row.get(e.nach); if (!a || !b) return null;
        if (ra === rb) {
          const frei = !nodes.some((x) => x !== e.von && x !== e.nach && row.get(x) === ra && R.get(x).cx > Math.min(a.cx, b.cx) && R.get(x).cx < Math.max(a.cx, b.cx));
          if (b.cx > a.cx && frei) return { pts: [[a.x + a.w, a.cy], [b.x, b.cy]], art: 'h' };
          const dir = b.cx > a.cx ? -1 : 1, k = kanal[String(dir)]++, y = (dir < 0 ? Math.min(a.y, b.y) : Math.max(a.y + a.h, b.y + b.h)) + dir * (34 + 18 * k);
          const ax = a.cx + (b.cx > a.cx ? 0.25 : -0.25) * a.w, bx = b.cx + (b.cx > a.cx ? -0.25 : 0.25) * b.w;
          return { pts: [[ax, dir < 0 ? a.y : a.y + a.h], [ax, y], [bx, y], [bx, dir < 0 ? b.y : b.y + b.h]], art: 'kanal' };
        }
        const hoch = rb < ra, ox0 = Math.max(a.x, b.x), ox1 = Math.min(a.x + a.w, b.x + b.w);
        if (ox1 - ox0 >= 40) {
          const paar = A.K.has(e.nach + '\u0001' + e.von), x = paar ? ox0 + (ox1 - ox0) * (hoch ? 0.3 : 0.7) : (ox0 + ox1) / 2;
          return { pts: [[x, hoch ? a.y : a.y + a.h], [x, hoch ? b.y + b.h : b.y]], art: 'v', seite: paar ? (hoch ? -1 : 1) : 1 };
        }
        const rechts = b.cx > a.cx;
        if (Math.abs(ra) <= Math.abs(rb)) {
          const px = rechts ? GS.clamp(Math.min(a.cx, b.x - 30), a.x + 16, a.x + a.w - 16) : GS.clamp(Math.max(a.cx, b.x + b.w + 30), a.x + 16, a.x + a.w - 16);
          return { pts: [[px, hoch ? a.y : a.y + a.h], [px, b.cy], [rechts ? b.x : b.x + b.w, b.cy]], art: 'lv', seite: rechts ? -1 : 1 };
        }
        const px = rechts ? GS.clamp(Math.max(b.cx, a.x + a.w + 30), b.x + 16, b.x + b.w - 16) : GS.clamp(Math.min(b.cx, a.x - 30), b.x + 16, b.x + b.w - 16);
        return { pts: [[rechts ? a.x + a.w : a.x, a.cy], [px, a.cy], [px, hoch ? b.y + b.h : b.y]], art: 'lh', seite: rechts ? 1 : -1 };
      };
      const W = new Map(); kanten.forEach((e) => { const r = route(e); if (r) W.set(e.von + '\u0001' + e.nach, Object.assign(r, { e })); });
      /* Engpass: längste mittlere Dauer */
      const mitD = kanten.filter((e) => A.dauer(e) != null), eng = mitD.length ? mitD.slice().sort((a, b) => A.dauer(b) - A.dauer(a))[0] : null, engK = eng ? eng.von + '\u0001' + eng.nach : null;
      const sVar = A.varianten ? Math.min(Math.max(1, Math.round(B.fn('varianten', 4))), 6) : 4, stHaupt = plan ? 1 : 0, stFall = plan ? 2 : 0, stNeben = plan ? 3 : 0, stVar = plan ? 4 : 0, stEng = plan && eng ? 5 : 0;
      if (plan) { B.schritt(1, B.t('Hauptpfad')); B.schritt(2, B.t('Fälle auf dem Hauptpfad')); B.schritt(3, B.t('Abweichungen')); B.schritt(4, A.varianten ? B.t('Häufigste Varianten') : B.t('Häufigste Abzweigungen')); if (eng) B.schritt(5, B.t('Längste Wartezeit')); }
      /* ---------- Kanten */
      W.forEach((w, key) => {
        const e = w.e, haupt = A.hauptKanten.has(key) && col.has(e.von) && row.get(e.von) === 0 && row.get(e.nach) === 0, st = haupt ? stHaupt : stNeben, d = A.dauer(e), istEng = key === engK && stEng;
        const sw = 2 + 8 * e.n / maxN, base = { st, ord: haupt ? col.get(e.von) * 2 + 1 : 1 + (col.get(e.von) || 0) * 0.1, grp: haupt ? 'haupt' : 'neben', kat: B.t('{a} bis {b}', { a: e.von, b: e.nach }),
          tip: GS.tip(e.von + ' → ' + e.nach, [A.faelle ? B.tn(e.n, '1 Fall ({p})', '{n} Fälle ({p})', { n: GS.fmt(e.n), p: pz(e.n / A.faelle) }) : B.tn(e.n, '1 Fall', '{n} Fälle', { n: GS.fmt(e.n) }), d != null ? B.t('im Mittel {d}', { d: fd(d) }) : null]), bind: e.bind };
        const stroke = haupt ? T.c.primary : T.c.lineStrong;
        /* Linie in voller Stärke, Spitze maßvoll und getrennt (sonst wüchse sie mit der Linienstärke) */
        const pp = w.pts.map((q) => q.slice()), n1 = pp.length - 1, ux = Math.sign(pp[n1][0] - pp[n1 - 1][0]), uy = Math.sign(pp[n1][1] - pp[n1 - 1][1]), hl = 10 + sw * 0.8, hw = 6 + sw * 0.65, tip = pp[n1];
        pp[n1] = [tip[0] - ux * (hl - 1), tip[1] - uy * (hl - 1)];
        B.poly(Object.assign({ id: 'ka:' + key, pts: pp, stroke, sw, ef: 'zeichnen', role: 'connector', zv: istEng ? { [stEng]: { stroke: T.c.accent } } : undefined }, base));
        B.poly(Object.assign({ id: 'ka:' + key + ':s', pts: [[tip[0], tip[1]], [tip[0] - ux * hl - uy * hw, tip[1] - uy * hl - ux * hw], [tip[0] - ux * hl + uy * hw, tip[1] - uy * hl + ux * hw]], closed: true, fill: stroke, stroke: null, ef: 'einblenden', zv: istEng ? { [stEng]: { fill: T.c.accent } } : undefined }, base, { ord: base.ord + 0.4, dl: 0.3 }));
        /* Beschriftung: Zahl der Fälle (fett) und mittlere Dauer */
        const t1 = GS.fmt(e.n), t2 = d != null ? fd(d) : '', lw = Math.max(GS.textW(t1, sm, 700, T), GS.textW(t2, sm, 400, T)), lb = Object.assign({}, base, { ord: base.ord + 0.5, dl: 0.35, ef: 'einblenden' });
        const zvT = istEng ? { [stEng]: { color: GS.textFarbe(T.c.accent, T) } } : undefined;
        let x, y, al = 'left';
        const p0 = w.pts[0], p1 = w.pts[w.pts.length - 1];
        if (w.art === 'h') { x = (p0[0] + p1[0] - 12) / 2 - lw / 2; y = p0[1] - Math.max(sw / 2, 4) - sm * 1.3; al = 'center'; B.text(Object.assign({ id: 'kz:' + key, x: x - 10, y, w: lw + 20, text: t1, size: sm, weight: 700, color: haupt ? GS.textFarbe(T.c.primary, T) : 'text', align: 'center', zv: zvT }, lb)); if (t2) B.text(Object.assign({ id: 'kd:' + key, x: x - 10, y: p0[1] + Math.max(sw / 2, 4) + 3, w: lw + 20, text: t2, size: sm, color: 'muted', align: 'center', zv: zvT }, lb)); return; }
        if (w.art === 'kanal') { const m = w.pts[1][1]; x = (w.pts[1][0] + w.pts[2][0]) / 2; B.text(Object.assign({ id: 'kz:' + key, x: x - 120, y: m - sm * 1.3 - sw / 2 - 2, w: 240, text: t1 + (t2 ? ' · ' + t2 : ''), size: sm, weight: 700, color: 'text', align: 'center', zv: zvT }, lb)); return; }
        /* senkrechter Abschnitt: Beschriftung daneben */
        const vs = w.art === 'v' ? [p0, p1] : w.art === 'lv' ? [w.pts[0], w.pts[1]] : [w.pts[1], w.pts[2]], vx = vs[0][0], vy = (vs[0][1] + vs[1][1]) / 2, seite = w.seite || 1;
        x = seite > 0 ? vx + sw / 2 + 8 : vx - sw / 2 - 8 - lw; al = seite > 0 ? 'left' : 'right';
        const hT = t2 ? sm * 2.4 : sm * 1.2;
        B.text(Object.assign({ id: 'kz:' + key, x, y: vy - hT / 2, w: lw + 2, text: t1, size: sm, weight: 700, color: 'text', align: al, zv: zvT }, lb));
        if (t2) B.text(Object.assign({ id: 'kd:' + key, x, y: vy - hT / 2 + sm * 1.2, w: lw + 2, text: t2, size: sm, color: 'muted', align: al, zv: zvT }, lb));
      });
      /* ---------- Fälle als Punkte entlang ihres Wegs (unter den Knoten: sie verschwinden darin) */
      if (plan) {
        const wege = A.varianten ? A.varianten.slice(0, 5).map((v) => ({ akt: v.akt, n: v.n })) : [{ akt: A.hauptAkt, n: A.hauptN }];
        const proPunkt = Math.max(1, (A.faelle || 1) / 16);
        wege.forEach((v, vi) => {
          let pts = []; const c0 = R.get(v.akt[0]); if (!c0) return; pts.push([c0.cx, c0.cy]);
          for (let i = 1; i < v.akt.length; i++) { const w = W.get(v.akt[i - 1] + '\u0001' + v.akt[i]); if (w) pts = pts.concat(w.pts); }
          const cz = R.get(v.akt[v.akt.length - 1]); pts.push([cz.cx, cz.cy]);
          const anz = Math.max(1, Math.round(v.n / proPunkt)), st = vi === 0 ? stFall : stNeben;
          GS.range(anz).forEach((j) => B.circle({ id: 'fall:' + vi + ':' + j, cx: pts[0][0], cy: pts[0][1], r: vi === 0 ? 9 : 8, fill: vi === 0 ? 'bg' : 'accent', stroke: vi === 0 ? 'primary' : 'bg', sw: vi === 0 ? 3.5 : 2, st, ord: 0, ef: 'pfad', pfad: pts, dl: (vi === 0 ? 0 : 0.6 + 0.25 * (vi - 1)) + j * 0.2, dim: false, tip: GS.tip(vi === 0 ? B.t('Hauptpfad') : PM.abweichung(v.akt, A.hauptAkt, B), [B.tn(v.n, '1 Fall', '{n} Fälle', { n: GS.fmt(v.n) })]) }));
        });
      }
      /* ---------- Knoten */
      nodes.forEach((a) => {
        const r = R.get(a), nd = A.N.get(a), haupt = row.get(a) === 0 && A.haupt.includes(a), st = haupt ? stHaupt : stNeben;
        const base = { st, ord: haupt ? col.get(a) * 2 : 0.5 + col.get(a) * 0.1, kat: a, grp: haupt ? 'haupt' : 'neben', tip: GS.tip(a, [A.faelle ? B.tn(nd.n, '1 Fall ({p})', '{n} Fälle ({p})', { n: GS.fmt(nd.n), p: pz(nd.n / A.faelle) }) : B.tn(nd.n, '1 Fall', '{n} Fälle', { n: GS.fmt(nd.n) }), nd.start ? B.tn(nd.start, 'Start in 1 Fall', 'Start in {n} Fällen', { n: GS.fmt(nd.start) }) : null, nd.ende ? B.tn(nd.ende, 'Ende in 1 Fall', 'Ende in {n} Fällen', { n: GS.fmt(nd.ende) }) : null]), bind: nd.bind };
        B.rect(Object.assign({ id: 'kn:' + a, x: r.x, y: r.y, w: r.w, h: r.h, rx: 6, fill: haupt ? 'primary' : 'panel2', stroke: haupt ? null : 'lineStrong', sw: haupt ? 0 : 2, ef: 'wachsen', wvon: 0.6 }, base));
        const fc = haupt ? T.c.onPrimary : T.c.text;
        B.text(Object.assign({ id: 'kn:' + a + ':t', x: r.x + 4, y: r.y + 12, w: r.w - 8, h: ks * 1.2 * (zwei ? 2 : 1), va: 'middle', text: a, size: ks, weight: 700, color: fc, align: 'center', maxLines: zwei ? 2 : 1, ef: 'einblenden', dl: 0.1 }, base));
        B.text(Object.assign({ id: 'kn:' + a + ':n', x: r.x + 8, y: r.y + 14 + ks * 1.2 * (zwei ? 2 : 1), w: r.w - 16, text: B.tn(nd.n, '1 Fall', '{n} Fälle', { n: GS.fmt(nd.n) }), size: sm, color: haupt ? GS.mix(T.c.onPrimary, T.c.primary, 0.12) : T.c.muted, align: 'center', maxLines: 1, ef: 'einblenden', dl: 0.15 }, base));
      });
      /* ---------- Auswertung rechts */
      /* hochkant und quadratisch: Auswertung unter dem Graphen, links Hauptpfad und Wartezeit, rechts die Varianten */
      const pTop = hoch ? y0 + hoehe + 12 + sm * 1.3 + 40 : box.y + 4, pW = hoch ? BX.w / 2 - 24 : panelW, px = hoch ? BX.x : box.x + box.w - panelW, big = B.fs(GS.FS.zahl), anteil = A.faelle ? A.hauptN / A.faelle : 0; let y = pTop;
      /* hochkant: Einheit einmal unter dem Graphen statt an jeder Kante */
      if (hoch) B.text({ id: 'kn:hinweis', x: BX.x, y: y0 + hoehe + 12, w: BX.w, text: ein === 'Tage' ? B.t('An den Pfeilen: Zahl der Fälle (fett) und mittlere Dauer in Tagen.') : B.t('An den Pfeilen: Zahl der Fälle (fett) und mittlere Dauer in Stunden.'), size: sm, color: 'muted', st: stHaupt, ord: 20, ef: 'einblenden', maxLines: 1, dim: false });
      if (hoch) B.line({ id: 'pn:l', x1: BX.x, y1: pTop - 16, x2: BX.x + BX.w, y2: pTop - 16, stroke: 'line', sw: 1.5, st: stFall, ord: 0, ef: 'einblenden', role: 'tabelle', dim: false });
      else B.line({ id: 'pn:l', x1: px - 28, y1: box.y, x2: px - 28, y2: box.y + box.h, stroke: 'line', sw: 1.5, st: stFall, ord: 0, ef: 'einblenden', role: 'tabelle', dim: false });
      B.text({ id: 'pn:k', x: px, y, w: pW, text: A.hauptGenau ? B.t('Auf dem Hauptpfad') : B.t('Auf dem Hauptpfad höchstens'), size: sm, color: 'muted', st: stFall, ord: 1, ef: 'einblenden', maxLines: 1 }); y += sm * 1.35;
      const bt = B.text({ id: 'pn:z', x: px, y, text: pz(anteil, 0), size: big, weight: 700, color: GS.textFarbe(T.c.primary, T), st: stFall, ord: 2, ef: 'zaehlen', zahl: { wert: anteil * 100, dec: 0, suffix: GS.einheitSuffix('%') } }); y = bt.y + bt.h + 2;
      const satz = B.text({ id: 'pn:s', x: px, y, w: pW, text: hoch ? B.t('der Fälle ({a} von {b}) laufen ohne Abweichung durch.', { a: GS.fmt(A.hauptN), b: GS.fmt(A.faelle) }) : B.t('der Fälle ({a} von {b}) laufen ohne Abweichung durch: {p}.', { a: GS.fmt(A.hauptN), b: GS.fmt(A.faelle), p: A.haupt.join(', ') }), size: sm, color: 'text', st: stFall, ord: 3, ef: 'einblenden', maxLines: 4 }); y = satz.y + satz.h + 30; const yL = y, qx = hoch ? BX.x + BX.w / 2 + 24 : px; if (hoch) y = pTop;
      /* Liste der Varianten oder Abzweigungen */
      const liste = A.varianten ? A.varianten.slice(0, sVar).map((v, i) => ({ t: i === 0 ? B.t('Hauptpfad') : PM.abweichung(v.akt, A.hauptAkt, B), n: v.n, akt: v.akt }))
        : kanten.filter((e) => !A.hauptKanten.has(e.von + '\u0001' + e.nach)).sort((a, b) => b.n - a.n).slice(0, sVar).map((e) => ({ t: e.von + ' → ' + e.nach, n: e.n }));
      B.text({ id: 'pv:k', x: qx, y, w: pW, text: A.varianten ? B.t('Häufigste Varianten von {n}', { n: GS.fmt(A.varianten.length) }) : B.t('Häufigste Abzweigungen'), size: sm, weight: 700, color: 'muted', st: stVar, ord: 0, ef: 'einblenden', maxLines: 1 }); y += sm * 1.6;
      const nMax = GS.max(liste.map((x) => x.n)) || 1;
      liste.forEach((x, i) => {
        const vt = GS.fmt(x.n) + (A.faelle ? ' · ' + pz(x.n / A.faelle, 0) : ''), vw = GS.textW(vt, sm, 700, T), b = { st: stVar, ord: i + 1, kat: x.t, tip: GS.tip(x.t, [x.akt ? x.akt.join(' → ') : null, B.tn(x.n, '1 Fall', '{n} Fälle', { n: GS.fmt(x.n) })]) };
        const zt = B.text(Object.assign({ id: 'pv:' + i + ':t', x: qx, y, w: pW - vw - 14, text: x.t, size: sm, weight: i === 0 ? 700 : 400, color: 'text', maxLines: 2, noshrink: true, ef: 'einblenden' }, b));
        B.text(Object.assign({ id: 'pv:' + i + ':v', x: qx + pW, y, anchor: 'end', text: vt, size: sm, weight: 700, color: i === 0 ? GS.textFarbe(T.c.primary, T) : 'text', ef: 'einblenden' }, b));
        B.rect(Object.assign({ id: 'pv:' + i + ':b', x: qx, y: zt.y + zt.h + 3, w: Math.max(3, pW * x.n / nMax), h: 9, fill: i === 0 ? 'primary' : (A.varianten ? 'accent' : 'lineStrong'), ef: 'wachsen', ori: 'links', dl: 0.1 }, b));
        y = zt.y + zt.h + 3 + 9 + 16;
      });
      if (eng) {
        if (hoch) y = yL - 10; else y += 20;
        B.text({ id: 'pe:k', x: px, y, w: pW, text: B.t('Längste Wartezeit'), size: sm, weight: 700, color: 'muted', st: stEng, ord: 0, ef: 'einblenden', maxLines: 1 }); y += sm * 1.4;
        B.text({ id: 'pe:t', x: px, y, w: pW, text: B.t('{a} → {b}: im Mittel {d} bei {n} Fällen', { a: eng.von, b: eng.nach, d: fdLang(A.dauer(eng)), n: GS.fmt(eng.n) }), size: sm, weight: 700, color: GS.textFarbe(T.c.accent, T), st: stEng, ord: 1, ef: 'einblenden', maxLines: 3, bind: eng.bind });
      }
      if (plan) {
        unterschrift(B, 1, B.t('Der Hauptpfad: {p}.', { p: A.haupt.join(', ') }));
        unterschrift(B, 2, B.t('{a} von {b} Fällen ({p}) laufen genau so durch.', { a: GS.fmt(A.hauptN), b: GS.fmt(A.faelle), p: pz(anteil, 0) }));
        const nAb = GS.fmt(Math.max(0, A.faelle - A.hauptN));
        unterschrift(B, 3, liste[1] ? B.t('{n} Fälle weichen ab, am häufigsten {v}.', { n: nAb, v: liste[1].t }) : B.t('{n} Fälle weichen ab.', { n: nAb }));
        if (A.varianten) unterschrift(B, 4, B.t('Die {n} häufigsten Varianten decken {p} der Fälle ab.', { n: GS.fmt(liste.length), p: pz(GS.sum(liste.map((x) => x.n)) / Math.max(1, A.faelle), 0) }));
        if (eng) unterschrift(B, 5, B.t('Am längsten warten Fälle zwischen {a} und {b}: im Mittel {d}.', { a: kleinEn(eng.von), b: kleinEn(eng.nach), d: fdLang(A.dauer(eng)) }));
      }
    }
  });

  /* ================================================================ 191 Paarweiser Vergleich (AHP) */
  const AHP = {};
  /* Urteil: 3, 1/3, 0,333 oder −3 (dann ist B dreimal so wichtig) */
  AHP.wert = (v) => {
    if (typeof v === 'number') { if (!isFinite(v) || v === 0) return null; return GS.clamp(v < 0 ? 1 / -v : v, 1 / 9, 9); }
    const s = String(v == null ? '' : v).trim().replace(/−|–/g, '-').replace(',', '.'); if (!s) return null;
    const m = /^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(s); let x = m ? +m[1] / +m[2] : parseFloat(s);
    if (!isFinite(x) || x === 0) return null; if (x < 0) x = 1 / -x; return GS.clamp(x, 1 / 9, 9);
  };
  AHP.RI = [0, 0, 0, 0.58, 0.9, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49];
  AHP.txt = (x) => { const r = (v) => (Math.abs(v - Math.round(v)) < 0.05 ? GS.fmt(Math.round(v), 0) : GS.fmt(v, 1)); return Math.abs(x - 1) < 0.05 ? '1' : x >= 1 ? r(x) : '1/' + r(1 / x); };
  AHP.gewichte = (M) => {
    const n = M.length; let w = GS.range(n).map(() => 1 / n);
    for (let it = 0; it < 200; it++) { const v = M.map((z) => GS.sum(z.map((a, j) => a * w[j]))), s = GS.sum(v); const nw = v.map((x) => x / s); const d = GS.max(nw.map((x, i) => Math.abs(x - w[i]))); w = nw; if (d < 1e-12) break; }
    const Aw = M.map((z) => GS.sum(z.map((a, j) => a * w[j]))), lam = GS.sum(Aw.map((x, i) => x / w[i])) / n;
    const CI = n > 2 ? (lam - n) / (n - 1) : 0, RI = AHP.RI[Math.min(n, 10)] || 1.49, CR = n > 2 ? CI / RI : 0;
    return { w, lam, CI, RI, CR };
  };
  GS.modul({
    key: 'paarvergleich', gruppe: 'entscheidung', name: 'Paarweiser Vergleich mit Gewichten (AHP)', symbol: 'abwaegung',
    kurz: 'Kriterien paarweise auf der Saaty-Skala von 1 bis 9 vergleichen. Die Matrix ergänzt die Kehrwerte, die Gewichte entstehen als Eigenvektor (Potenzmethode); Konsistenzindex und Konsistenzquote zeigen, ob die Urteile zueinander passen, mit Ampel ab einer Quote über 0,1 und dem Urteil, das am stärksten widerspricht.',
    daten: { spalten: [{ k: 'a', label: 'Kriterium A', typ: 'text' }, { k: 'b', label: 'Kriterium B', typ: 'text' }, { k: 'urteil', label: 'Urteil (A gegenüber B, 1 bis 9, 1/3 wenn B wichtiger)', typ: 'text' }] },
    felder: [{ k: 'grenze', typ: 'zahl', label: 'Grenze der Konsistenzquote', std: 0.1 }, { k: 'sortieren', typ: 'bool', label: 'Nach Gewicht sortieren', std: true }],
    plaene: [['std', 'Kriterien, Urteile, Kehrwerte, Gewichte, Konsistenz'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Sicherheit und Datenschutz bestimmen zusammen 69 % der Anbieterwahl', untertitel: 'Gewichte der Kriterien für die Wahl eines Cloud-Anbieters aus paarweisen Urteilen der Fachgruppe', quelle: 'Bewertungsworkshop, Beispieldaten',
      felder: { grenze: 0.1, sortieren: true },
      daten: { spalten: [{ k: 'a', label: 'Kriterium A', typ: 'text' }, { k: 'b', label: 'Kriterium B', typ: 'text' }, { k: 'urteil', label: 'Urteil', typ: 'text' }],
        zeilen: [['Sicherheit', 'Kosten', '3'], ['Sicherheit', 'Funktionen', '5'], ['Sicherheit', 'Datenschutz', '1'], ['Sicherheit', 'Betrieb', '4'],
          ['Kosten', 'Funktionen', '3'], ['Kosten', 'Datenschutz', '1/3'], ['Kosten', 'Betrieb', '1/2'], ['Funktionen', 'Datenschutz', '1/4'], ['Funktionen', 'Betrieb', '1'], ['Datenschutz', 'Betrieb', '3']] }
    },
    build(g, B) {
      const T = B.T, BX = B.box, hoch = BX.w < 1100, box = hoch ? Object.assign({}, BX, { h: BX.h * 0.58 }) : BX, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', rows = B.zeilen();
      const namen = []; const nimm = (s) => { s = String(s == null ? '' : s).trim(); if (s && !namen.includes(s)) namen.push(s); return namen.indexOf(s); };
      rows.forEach((r) => { nimm(r.a); nimm(r.b); });
      if (namen.length < 2) return B.warnung('Mindestens zwei Kriterien und ein Urteil nötig.');
      if (namen.length > 9) { B.warnung('Mehr als neun Kriterien: gezeigt werden die ersten neun. Paarvergleiche bleiben bis etwa sieben Kriterien handhabbar.'); namen.length = 9; }
      const n = namen.length, M = GS.range(n).map((i) => GS.range(n).map(() => 1)), Q = GS.range(n).map(() => GS.range(n).map(() => null));
      rows.forEach((r) => { const i = namen.indexOf(String(r.a == null ? '' : r.a).trim()), j = namen.indexOf(String(r.b == null ? '' : r.b).trim()), v = AHP.wert(r.urteil); if (i < 0 || j < 0 || i === j || v == null) return; M[i][j] = v; M[j][i] = 1 / v; Q[i][j] = r; Q[j][i] = null; });
      let fehlt = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!Q[i][j] && !Q[j][i]) fehlt++;
      if (fehlt) B.warnung('{n} Paare ohne Urteil: dort wird Gleichgewicht (1) angenommen.', { n: fehlt });
      const R = AHP.gewichte(M), w = R.w, gr = B.fn('grenze', 0.1), ok = R.CR <= gr + 1e-9;
      const P = B.fb('sortieren', true) ? GS.range(n).sort((a, b) => w[b] - w[a]) : GS.range(n);
      /* stärkster Widerspruch: Urteil gegenüber dem Verhältnis der Gewichte */
      let wid = null; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (Q[i][j]) { const e = Math.abs(Math.log(M[i][j] * w[j] / w[i])); if (!wid || e > wid.e) wid = { i, j, e, r: Q[i][j] }; }
      /* ---------- Maße */
      const nrR = 17, headW = GS.max(namen.map((s) => GS.textW(s, lab, 700, T))) + nrR * 2 + 28, panelW = Math.min(440, box.w * 0.26);
      const colH = nrR * 2 + 18, noteH = sm * 2.8, cs = Math.max(34, Math.floor(Math.min(118, (box.h - colH - noteH) / n, (box.w - (hoch ? 0 : panelW) - headW - (hoch ? 300 : 520)) / n)));
      const mx = box.x + headW, my = box.y + colH + Math.max(0, (box.h - colH - noteH - cs * n) / 2), bx0 = mx + n * cs + 56, px = hoch ? BX.x : box.x + box.w - panelW, pxR = hoch ? BX.x + BX.w + 64 : px, valW = GS.textW(pz(1, 0), lab, 700, T) + 14, barMax = Math.max(80, pxR - 64 - bx0 - valW);
      const sK = plan ? 1 : 0, sU = plan ? 2 : 0, sR = plan ? 3 : 0, sW = plan ? 4 : 0, sC = plan ? 5 : 0;
      if (plan) { B.schritt(1, B.t('Kriterien')); B.schritt(2, B.t('Ihre Urteile')); B.schritt(3, B.t('Kehrwerte')); B.schritt(4, B.t('Gewichte')); B.schritt(5, B.t('Konsistenz')); }
      /* Köpfe: Nummern über den Spalten, Nummer und Name je Zeile */
      P.forEach((o, r) => {
        const cy = my + r * cs + cs / 2, base = { st: sK, ord: r, kat: namen[o], tip: GS.tip(namen[o], [B.t('Gewicht {p}', { p: pz(w[o], 1) })]) };
        B.circle(Object.assign({ id: 'hr:' + o + ':c', cx: box.x + nrR, cy, r: nrR, fill: 'panel2', stroke: 'lineStrong', sw: 1.5, ef: 'wachsen', wvon: 0 }, base));
        B.text(Object.assign({ id: 'hr:' + o + ':n', x: box.x, y: cy - nrR, w: nrR * 2, h: nrR * 2, text: String(r + 1), size: sm, weight: 700, color: 'text', align: 'center', va: 'middle', ef: 'einblenden' }, base));
        B.text(Object.assign({ id: 'hr:' + o + ':t', x: box.x + nrR * 2 + 12, y: cy - lab * 0.65, w: headW - nrR * 2 - 24, h: lab * 1.3, va: 'middle', text: namen[o], size: lab, weight: 700, color: 'title', maxLines: 1, ef: 'einblenden' }, base));
        const ccx = mx + r * cs + cs / 2;
        B.circle(Object.assign({ id: 'hc:' + o + ':c', cx: ccx, cy: my - nrR - 12, r: nrR, fill: 'panel2', stroke: 'lineStrong', sw: 1.5, ef: 'wachsen', wvon: 0 }, base));
        B.text(Object.assign({ id: 'hc:' + o + ':n', x: ccx - nrR, y: my - nrR * 2 - 12, w: nrR * 2, h: nrR * 2, text: String(r + 1), size: sm, weight: 700, color: 'text', align: 'center', va: 'middle', ef: 'einblenden' }, base));
      });
      /* Zellen */
      const fillVon = (v) => (Math.abs(v - 1) < 1e-9 ? T.c.panel2 : v > 1 ? stufe(T.seq, 0.18 + 0.82 * Math.log(v) / Math.log(9)) : GS.mix(T.c.panel2, T.c.lineStrong, 0.08 + 0.3 * Math.log(1 / v) / Math.log(9)));
      let lauf = 0;
      P.forEach((oi, r) => P.forEach((oj, c) => {
        /* über der Diagonale stehen die Urteile (in Sortierreihenfolge ausgerichtet), darunter die Kehrwerte */
        const v = M[oi][oj], x = mx + c * cs, y = my + r * cs, fill = fillVon(v), diag = oi === oj, oben = r < c, quelle = Q[oi][oj] || Q[oj][oi], eigen = oben && !!quelle;
        const st = diag ? sK : oben ? sU : sR, tip = GS.tip(B.t('{a} gegenüber {b}', { a: namen[oi], b: namen[oj] }), [diag ? B.t('gleich wichtig') : v > 1 ? B.t('{v}: {a} wichtiger', { v: AHP.txt(v), a: namen[oi] }) : v < 1 ? B.t('{v}: {a} wichtiger', { v: AHP.txt(v), a: namen[oj] }) : B.t('{v}: gleich wichtig', { v: AHP.txt(v) }), diag ? null : !quelle ? B.t('kein Urteil, Gleichgewicht angenommen') : oben ? B.t('Ihr Urteil') : B.t('Kehrwert Ihres Urteils')]);
        const base = { st, ord: diag ? n + r : oben ? lauf++ : Math.abs(r - c), kat: namen[oi], tip, bind: quelle ? D.cellBind(quelle, B, 'urteil') : undefined };
        /* Urteile füllen sich Feld für Feld, Kehrwerte wachsen von der Diagonale nach außen */
        B.rect(Object.assign({ id: 'z:' + oi + ':' + oj, x: x + 3, y: y + 3, w: cs - 6, h: cs - 6, rx: 4, fill, ef: diag ? 'einblenden' : 'wachsen', wvon: 0.2 }, base));
        B.text(Object.assign({ id: 'z:' + oi + ':' + oj + ':t', x: x + 3, y: y + 3, w: cs - 6, h: cs - 6, text: diag ? '1' : AHP.txt(v), size: v < 1 && cs < 90 ? sm : lab, weight: eigen ? 700 : 400, color: GS.auf(fill, T), align: 'center', va: 'middle', maxLines: 1, ef: 'einblenden', dl: 0.2 }, base));
      }));
      B.text({ id: 'note', x: box.x, y: my + n * cs + 12, w: Math.max(mx + n * cs - box.x, bx0 + barMax - box.x), text: B.t('Zeile gegenüber Spalte: oben Ihre Urteile, unten die Kehrwerte. 3 heißt deutlich, 9 absolut wichtiger.'), size: sm, color: 'muted', st: sR, ord: 50, ef: 'einblenden', maxLines: 2 });
      /* Gewichte als Balken je Zeile */
      const wMax = GS.max(w) || 1;
      B.text({ id: 'gw:k', x: bx0, y: my - nrR * 2 - 12, h: nrR * 2, va: 'middle', w: barMax + valW, text: B.t('Gewicht (Eigenvektor)'), size: sm, weight: 700, color: 'muted', st: sW, ord: 0, ef: 'einblenden', maxLines: 1 });
      P.forEach((o, r) => {
        const cy = my + r * cs + cs / 2, bw = barMax * w[o] / wMax, bh = Math.min(30, cs * 0.36), base = { st: sW, ord: r + 1, kat: namen[o], tip: GS.tip(namen[o], [B.t('Gewicht {p}', { p: pz(w[o], 1) }), B.t('Rang {r} von {n}', { r: r + 1, n })]) };
        B.rect(Object.assign({ id: 'gw:' + o, x: bx0, y: cy - bh / 2, w: Math.max(3, bw), h: bh, fill: r < (n > 2 ? 2 : 1) ? 'primary' : GS.mix(T.c.primary, T.c.bg, 0.45), ef: 'wachsen', ori: 'links' }, base));
        B.text(Object.assign({ id: 'gw:' + o + ':v', x: bx0 + bw + 10, y: cy, vAnchor: 'middle', text: pz(w[o], 0), size: lab, weight: 700, color: r < (n > 2 ? 2 : 1) ? GS.textFarbe(T.c.primary, T) : 'text', ef: 'zaehlen', zahl: { wert: w[o] * 100, dec: 0, suffix: GS.einheitSuffix('%') }, dl: 0.25 }, base));
      });
      /* ---------- Auswertung rechts */
      const big = B.fs(GS.FS.zahl), top2 = P.slice(0, Math.min(2, n)), sum2 = GS.sum(top2.map((o) => w[o])); const pTop = hoch ? my + n * cs + noteH + 30 : box.y + 4, pW = hoch ? BX.w / 2 - 24 : panelW; let y = pTop;
      /* hochkant und quadratisch: Auswertung unter der Matrix in zwei Spalten */
      if (hoch) B.line({ id: 'pn:l', x1: BX.x, y1: pTop - 18, x2: BX.x + BX.w, y2: pTop - 18, stroke: 'line', sw: 1.5, st: sW, ord: 0, ef: 'einblenden', role: 'tabelle', dim: false });
      else B.line({ id: 'pn:l', x1: px - 30, y1: box.y, x2: px - 30, y2: box.y + box.h, stroke: 'line', sw: 1.5, st: sW, ord: 0, ef: 'einblenden', role: 'tabelle', dim: false });
      B.text({ id: 'pk:k', x: px, y, w: pW, text: n > 2 ? B.t('Die zwei wichtigsten Kriterien') : B.t('Das wichtigere Kriterium'), size: sm, color: 'muted', st: sW, ord: n + 2, ef: 'einblenden', maxLines: 1 }); y += sm * 1.35;
      const kz = B.text({ id: 'pk:z', x: px, y, text: pz(n > 2 ? sum2 : w[P[0]], 0), size: big, weight: 700, color: GS.textFarbe(T.c.primary, T), st: sW, ord: n + 3, ef: 'zaehlen', zahl: { wert: (n > 2 ? sum2 : w[P[0]]) * 100, dec: 0, suffix: GS.einheitSuffix('%') } }); y = kz.y + kz.h + 2;
      const ks = B.text({ id: 'pk:s', x: px, y, w: pW, text: B.t('des Gewichts tragen {r}.', { r: reihe(top2.map((o) => kleinEn(namen[o]) + ' (' + pz(w[o], 0) + ')'), B) }), size: sm, color: 'text', st: sW, ord: n + 4, ef: 'einblenden', maxLines: 3 }); y = ks.y + ks.h + 34;
      const qx = hoch ? BX.x + BX.w / 2 + 24 : px; if (hoch) y = pTop;
      if (n > 2) {
        B.text({ id: 'pc:k', x: qx, y, w: pW, text: B.t('Konsistenzquote (CR)'), size: sm, color: 'muted', st: sC, ord: 0, ef: 'einblenden', maxLines: 1 }); y += sm * 1.35;
        const status = ok ? 'gut' : R.CR <= gr * 2 ? 'warnung' : 'kritisch', mr = 17;
        GS.statusMarke(B, 'pc:m', qx + mr, y + big * 0.62, status, { st: sC, ord: 1, tip: GS.tip(B.t('Konsistenzquote'), [ok ? B.t('{a} bis {b}', { a: GS.fmt(R.CR, 2), b: GS.fmt(gr, 2) }) : B.t('{a} über {b}', { a: GS.fmt(R.CR, 2), b: GS.fmt(gr, 2) })]) }, mr);
        const cz = B.text({ id: 'pc:z', x: qx + mr * 2 + 14, y, text: GS.fmt(R.CR, 2), size: big, weight: 700, color: ok ? 'posText' : 'negText', st: sC, ord: 1, ef: 'zaehlen', zahl: { wert: R.CR, dec: 2 } });
        B.text({ id: 'pc:w', x: cz.x + cz.w + 16, y: cz.y + cz.h / 2, vAnchor: 'middle', w: Math.max(60, qx + pW - cz.x - cz.w - 16), text: ok ? B.t('konsistent') : B.t('Urteile prüfen'), size: lab, weight: 700, color: ok ? 'posText' : 'negText', st: sC, ord: 2, ef: 'einblenden', maxLines: 1 });
        y = cz.y + cz.h + 6;
        const det = B.text({ id: 'pc:d', x: qx, y, w: pW, text: B.t('Grenze {g}, größter Eigenwert {l}, Konsistenzindex (CI) {ci}, Zufallsindex (RI) {ri}.', { g: GS.fmt(gr, 2), l: GS.fmt(R.lam, 2), ci: GS.fmt(R.CI, 3), ri: GS.fmt(R.RI, 2) }), size: sm, color: 'muted', st: sC, ord: 3, ef: 'einblenden', maxLines: 3 });
        y = det.y + det.h + 18;
        if (wid && wid.e > 0.05) {
          /* in der Ausrichtung der Matrix: Zeile über der Diagonale gegenüber Spalte */
          const [wa, wb] = P.indexOf(wid.i) < P.indexOf(wid.j) ? [wid.i, wid.j] : [wid.j, wid.i], impl = w[wa] / w[wb];
          wid.i = wa; wid.j = wb;
          B.text({ id: 'pc:wid', x: qx, y, w: pW, text: B.t('Größte Spannung: {a} gegenüber {b}. Ihr Urteil {u}, die Gewichte ergeben {i}.', { a: namen[wa], b: namen[wb], u: AHP.txt(M[wa][wb]), i: AHP.txt(impl) }), size: sm, color: ok ? 'text' : 'negText', weight: ok ? 400 : 700, st: sC, ord: 4, ef: 'einblenden', maxLines: 4, bind: D.cellBind(wid.r, B, 'urteil') });
          B.rect({ id: 'pc:rahmen', x: mx + P.indexOf(wid.j) * cs + 1, y: my + P.indexOf(wid.i) * cs + 1, w: cs - 2, h: cs - 2, rx: 5, fill: null, stroke: ok ? 'accent' : 'neg', sw: 4, st: sC, ord: 5, ef: 'zeichnen', tip: GS.tip(B.t('Größte Spannung'), [B.t('{a} gegenüber {b}', { a: namen[wid.i], b: namen[wid.j] })]) });
        }
      }
      if (plan) {
        unterschrift(B, 1, B.t('{n} Kriterien, jedes wird mit jedem verglichen.', { n: GS.fmt(n) }));
        unterschrift(B, 2, B.t('{n} Urteile auf der Skala von 1 bis 9.', { n: GS.fmt(n * (n - 1) / 2 - fehlt) }));
        unterschrift(B, 3, B.t('Die Kehrwerte füllen die andere Hälfte der Matrix.'));
        unterschrift(B, 4, B.t('{a} erhält das größte Gewicht: {p}.', { a: namen[P[0]], p: pz(w[P[0]], 0) }));
        if (n > 2) unterschrift(B, 5, ok ? B.t('Die Konsistenzquote liegt bei {c}, unter der Grenze von {g}.', { c: GS.fmt(R.CR, 2), g: GS.fmt(gr, 2) }) : B.t('Die Konsistenzquote liegt bei {c}, über der Grenze von {g}.', { c: GS.fmt(R.CR, 2), g: GS.fmt(gr, 2) }));
      }
    }
  });

  /* ================================================================ 192 Risikowanderung */
  GS.modul({
    key: 'risikowanderung', gruppe: 'risiko', name: 'Risikowanderung in der Risikomatrix', symbol: 'risiko',
    kurz: 'Jedes Risiko mit Wahrscheinlichkeit und Auswirkung vorher und jetzt im 5×5-Feld. Die Marken wandern von der alten zur neuen Position, ein gerader Pfeil bleibt als Spur. Berechnet werden die Summe der Risikowerte vorher und jetzt (Netto-Trend) und wie viele Risiken sich verbessert oder verschlechtert haben.',
    daten: { spalten: [{ k: 'risiko', label: 'Risiko', typ: 'text' }, { k: 'w0', label: 'Wahrscheinlichkeit vorher (1 bis 5)', typ: 'zahl' }, { k: 'a0', label: 'Auswirkung vorher (1 bis 5)', typ: 'zahl' }, { k: 'w1', label: 'Wahrscheinlichkeit jetzt', typ: 'zahl' }, { k: 'a1', label: 'Auswirkung jetzt', typ: 'zahl' }] },
    felder: [{ k: 'vorher', typ: 'text', label: 'Bezeichnung vorher', std: 'vorher' }, { k: 'jetzt', typ: 'text', label: 'Bezeichnung jetzt', std: 'jetzt' },
      { k: 'xTitel', typ: 'text', label: 'Achse waagerecht', std: 'Auswirkung' }, { k: 'yTitel', typ: 'text', label: 'Achse senkrecht', std: 'Wahrscheinlichkeit' }],
    plaene: [['std', 'Feld, vorher, Wanderung, Verschlechterungen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Risikolage verbessert sich um ein Fünftel, zwei Risiken wandern aber nach oben', untertitel: 'Top-Risiken der IT nach Wahrscheinlichkeit und Auswirkung, erstes und drittes Quartal 2026', quelle: 'Risikoregister, Beispieldaten',
      felder: { vorher: 'Q1 2026', jetzt: 'Q3 2026' },
      daten: { spalten: [{ k: 'risiko', label: 'Risiko', typ: 'text' }, { k: 'w0', label: 'W. Q1', typ: 'zahl' }, { k: 'a0', label: 'A. Q1', typ: 'zahl' }, { k: 'w1', label: 'W. Q3', typ: 'zahl' }, { k: 'a1', label: 'A. Q3', typ: 'zahl' }],
        zeilen: [['Ransomware', 4, 5, 3, 4], ['Ausfall Cloud-Anbieter', 3, 4, 2, 4], ['Phishing', 5, 3, 3, 3], ['Fehlkonfiguration', 4, 3, 2, 3], ['Lieferkette', 2, 4, 3, 4],
          ['Innentäter', 2, 3, 2, 3], ['Datenabfluss über KI', 3, 3, 4, 4], ['Veraltete Systeme', 4, 4, 3, 4], ['Fachkräftemangel', 3, 3, 2, 3]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', ok5 = (v) => GS.clamp(Math.round(GS.num(v)), 1, 5);
      const roh = B.zeilen().filter((r) => !leer(r.risiko) || !leer(r.w0) || !leer(r.a0)), rows = roh.filter((r) => GS.isNum(r.w0) && GS.isNum(r.a0));
      if (roh.length > rows.length) B.warnung('{n} Risiken ohne Wahrscheinlichkeit oder Auswirkung vorher: nicht gezeigt.', { n: GS.fmt(roh.length - rows.length) });
      if (!rows.length) return B.warnung('Mindestens ein Risiko mit Wahrscheinlichkeit und Auswirkung nötig.');
      GS.D.meldeSkala(B, rows, ['w0', 'a0', 'w1', 'a1'], 1, 5);
      if (rows.length > 14) B.warnung('{n} Risiken: Für eine lesbare Matrix höchstens 14 zeigen.', { n: rows.length });
      /* ohne heutige Einstufung bleibt ein Risiko an seinem alten Platz; hat ein anderes eine, ist das eine Lücke und wird gemeldet */
      const da = (r) => GS.zahlLesen(r.w1) != null && GS.zahlLesen(r.a1) != null, ohneH = rows.filter((r) => !da(r)).length; if (ohneH < rows.length) B.luecke(ohneH);
      const L = rows.slice(0, 14).map((r, i) => { const w0 = ok5(r.w0), a0 = ok5(r.a0), hat = da(r), w1 = hat ? ok5(r.w1) : w0, a1 = hat ? ok5(r.a1) : a0; return { r, i, nr: String(i + 1), name: String(r.risiko == null ? '' : r.risiko), w0, a0, w1, a1, s0: w0 * a0, s1: w1 * a1 }; });
      L.forEach((x) => { x.d = x.s1 - x.s0; x.trend = x.d < 0 ? -1 : x.d > 0 ? 1 : 0; x.zieht = x.w0 !== x.w1 || x.a0 !== x.a1; });
      const S0 = GS.sum(L.map((x) => x.s0)), S1 = GS.sum(L.map((x) => x.s1)), dS = S0 ? (S1 - S0) / S0 : 0, nB = L.filter((x) => x.trend < 0).length, nS = L.filter((x) => x.trend > 0).length, nG = L.length - nB - nS;
      const vor = B.f('vorher', B.t('vorher')), jetzt = B.f('jetzt', B.t('jetzt')), sA = plan ? 1 : 0, sW = plan ? 2 : 0, sH = plan && nS ? 3 : 0;
      if (plan) { B.schritt(0, B.t('Risikofeld')); B.schritt(1, B.t('Stand {s}', { s: vor })); B.schritt(2, B.t('Wanderung bis {s}', { s: jetzt })); if (nS) B.schritt(3, B.t('Verschlechterungen')); }
      /* ---------- Feld */
      const kompakt = box.w < 1300, axW = sm * 1.4 + 18, gs = Math.min(box.h - sm * 3.6, box.w * (kompakt ? 0.42 : 0.44)), cs = gs / 5, gx = box.x + axW + 30, gy = box.y + sm * 1.9;
      const kl = (p) => (p <= 4 ? 0 : p <= 9 ? 1 : p <= 14 ? 2 : 3), KL = ['gering', 'mittel', 'hoch', 'kritisch'];
      for (let w = 1; w <= 5; w++) for (let a = 1; a <= 5; a++) B.rect({ id: 'c:' + w + ':' + a, x: gx + (a - 1) * cs + 2, y: gy + (5 - w) * cs + 2, w: cs - 4, h: cs - 4, rx: 3, fill: T.risk[kl(w * a)], st: 0, ord: w + a, dim: false, ef: 'einblenden', tip: GS.tip(B.t('Wahrscheinlichkeit {w}, Auswirkung {a}', { w, a }), [B.t('Risikowert {v}, {k}', { v: w * a, k: B.t(KL[kl(w * a)]) })]) });
      GS.range(5).forEach((i) => {
        B.text({ id: 'ax:' + i, role: 'achse', x: gx + i * cs + cs / 2, y: gy + 5 * cs + 8, anchor: 'middle', text: String(i + 1), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'ay:' + i, role: 'achse', x: gx - 12, y: gy + (4 - i) * cs + cs / 2, vAnchor: 'middle', anchor: 'end', text: String(i + 1), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
      });
      B.text({ id: 'xt', role: 'achse', x: gx + gs, y: gy + gs + 8 + sm * 1.35, anchor: 'end', text: B.f('xTitel', B.t('Auswirkung')) + ' →', size: sm, weight: 700, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
      B.text({ id: 'yt', role: 'achse', x: gx - axW - 8, y: box.y, text: '↑ ' + B.f('yTitel', B.t('Wahrscheinlichkeit')), size: sm, weight: 700, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
      /* Plätze innerhalb einer Zelle */
      /* gemeinsame Plätze für alte und neue Belegung einer Zelle, damit Spur und Marke sich nicht decken */
      const PL = new Map(), belege = (k, e) => { if (!PL.has(k)) PL.set(k, []); if (!PL.get(k).includes(e)) PL.get(k).push(e); };
      L.forEach((x) => { const k0 = x.w0 + ':' + x.a0, k1 = x.w1 + ':' + x.a1; if (k0 === k1) belege(k0, x.i + 'b'); else { belege(k0, x.i + 'a'); belege(k1, x.i + 'n'); } });
      const pos = (w, a, e) => { const lst = PL.get(w + ':' + a), n = lst.length, k = lst.indexOf(e), m = n > 4 ? 3 : n > 1 ? 2 : 1, rws = Math.ceil(n / m), cx0 = gx + (a - 1) * cs, cy0 = gy + (5 - w) * cs;
        const cc = k % m, rr = Math.floor(k / m), inRow = rr === rws - 1 ? n - rr * m : m; return [cx0 + cs * (0.5 + (cc - (inRow - 1) / 2) / (m + 0.25)), cy0 + cs * (0.5 + (rr - (rws - 1) / 2) / (rws + 0.25))]; };
      const mr = Math.min(24, cs * 0.17), mf = T.dark ? T.c.text : T.c.title, mt = T.dark ? T.c.bg : '#FFFFFF';
      L.forEach((x) => { const gl = x.w0 === x.w1 && x.a0 === x.a1; x.p0 = pos(x.w0, x.a0, x.i + (gl ? 'b' : 'a')); x.p1 = pos(x.w1, x.a1, x.i + (gl ? 'b' : 'n')); x.rueckt = Math.abs(x.p0[0] - x.p1[0]) + Math.abs(x.p0[1] - x.p1[1]) > 0.5; });
      /* Spur und Pfeil (zuerst, damit die Marken darüber liegen) */
      L.forEach((x) => {
        if (!x.zieht) return;
        /* Pfeile in der Markenfarbe: Grün und Rot gingen auf den Ampelfeldern unter; die Richtung tragen ▲ und ▼ in der Tabelle */
        const col = mf, base = { st: sW, ord: x.i, kat: x.name, dl: 0.12 * x.i };
        B.circle(Object.assign({ id: 'gh:' + x.i, cx: x.p0[0], cy: x.p0[1], r: mr, fill: null, stroke: mf, sw: 2, dash: 'fein', ef: 'einblenden', op: 0.75 }, base));
        B.text(Object.assign({ id: 'gh:' + x.i + ':t', x: x.p0[0] - mr, y: x.p0[1] - mr, w: 2 * mr, h: 2 * mr, text: x.nr, size: sm, weight: 700, color: GS.auf(T.risk[kl(x.s0)], T), align: 'center', va: 'middle', maxLines: 1, ef: 'einblenden', op: 0.75 }, base));
        /* gerader Pfeil von Rand zu Rand: kürzer und mit weniger Kreuzungen als ein Winkel durch dichte Zellen */
        const [ax, ay] = x.p0, [bx, by] = x.p1, len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len;
        if (len < 2 * mr + 8) return;
        const pts = [[ax + ux * (mr + 1), ay + uy * (mr + 1)], [bx - ux * (mr + 3), by - uy * (mr + 3)]];
        B.poly(Object.assign({ id: 'pf:' + x.i, pts, stroke: col, sw: 3, arrow: 'end', ef: 'zeichnen', role: 'connector' }, base, { dl: 0.12 * x.i + 0.2 }));
      });
      L.forEach((x) => {
        const p = plan ? x.p0 : x.p1, base = { st: sA, ord: x.i, kat: x.name, tip: GS.tip(x.nr + '  ' + x.name, [vor + ': ' + x.w0 + ' × ' + x.a0 + ' = ' + x.s0, jetzt + ': ' + x.w1 + ' × ' + x.a1 + ' = ' + x.s1]), bind: D.cellBind(x.r, B, 'w1') };
        const zv = plan && x.rueckt ? { [sW]: { cx: x.p1[0], cy: x.p1[1] } } : undefined, zvt = plan && x.rueckt ? { [sW]: { x: x.p1[0] - mr, y: x.p1[1] - mr } } : undefined;
        B.circle(Object.assign({ id: 'm:' + x.i, cx: p[0], cy: p[1], r: mr, fill: mf, stroke: 'bg', sw: 2.5, ef: 'wachsen', wvon: 0, zv, zvdl: 0.12 * x.i }, base));
        B.text(Object.assign({ id: 'm:' + x.i + ':t', x: p[0] - mr, y: p[1] - mr, w: 2 * mr, h: 2 * mr, text: x.nr, size: sm, weight: 700, color: mt, align: 'center', va: 'middle', maxLines: 1, ef: 'einblenden', zv: zvt, zvdl: 0.12 * x.i }, base));
      });
      /* ---------- Bilanz und Liste rechts */
      const rx = gx + gs + (kompakt ? 50 : 90), rw = box.x + box.w - rx, big = B.fs(GS.FS.zahl); let y = box.y + 4;
      const bk = B.text({ id: 'b:k', x: rx, y, w: rw, text: B.t('Summe der Risikowerte (Wahrscheinlichkeit × Auswirkung)'), size: sm, color: 'muted', st: sA, ord: 0, ef: 'einblenden', maxLines: 2 }); y = bk.y + bk.h + 4;
      const zS = plan ? { [sW]: { zahl: { wert: S1, dec: 0 }, lines: [GS.fmt(S1)], text: GS.fmt(S1) } } : undefined;
      const sz = B.text({ id: 'b:z', x: rx, y, w: GS.textW(GS.fmt(Math.max(S0, S1)), big, 700, T) + 8, text: GS.fmt(plan ? S0 : S1), size: big, weight: 700, color: 'title', st: sA, ord: 1, ef: 'zaehlen', zahl: { wert: plan ? S0 : S1, dec: 0 }, zv: zS, zvdl: 0.3 });
      const dTxt = (dS < 0 ? '▼ ' : dS > 0 ? '▲ ' : '') + (dS > 0 ? '+' : dS < 0 ? '−' : '') + pz(Math.abs(dS), 0);
      B.text({ id: 'b:d', x: sz.x + sz.w + 18, y: sz.y + sz.h / 2, vAnchor: 'middle', text: dTxt, size: B.fs('text'), weight: 700, color: dS < 0 ? 'posText' : dS > 0 ? 'negText' : 'muted', st: sW, ord: 2, ef: 'einblenden', dl: 0.9 });
      const vT = B.t('von {a} auf {b}', { a: GS.fmt(S0), b: GS.fmt(S1) }), vx = sz.x + sz.w + 18 + GS.textW(dTxt, B.fs('text'), 700, T) + 16, vDa = vx + GS.textW(vT, sm, 400, T) + 4 <= rx + rw;
      B.text({ id: 'b:v', x: vDa ? vx : rx, y: vDa ? sz.y + sz.h / 2 : sz.y + sz.h + 2, vAnchor: vDa ? 'middle' : undefined, text: vT, size: sm, color: 'muted', st: sW, ord: 2, ef: 'einblenden', dl: 0.9 });
      y = sz.y + sz.h + (vDa ? 8 : sm * 1.3 + 8);
      const zaehl = [[nB, B.t('{n} verbessert', { n: GS.fmt(nB) }), 'posText', '▼'], [nS, B.t('{n} verschlechtert', { n: GS.fmt(nS) }), 'negText', '▲'], [nG, B.t('{n} unverändert', { n: GS.fmt(nG) }), 'muted', '=']].filter((q) => q[0] > 0);
      const zs = kompakt ? sm : lab; let zx = rx;
      zaehl.forEach((q, k) => { const t = q[3] + ' ' + q[1], tw = GS.textW(t, zs, 700, T); if (zx > rx && zx + tw > rx + rw) { zx = rx; y += zs * 1.3; } B.text({ id: 'b:n' + k, x: zx, y, text: t, size: zs, weight: 700, color: q[2], st: sW, ord: 3 + k, ef: 'einblenden', dl: 1 }); zx += tw + 24; });
      y += zs * 1.3 + (kompakt ? 18 : 30);
      /* Tabelle: Nr, Risiko, Wert vorher, jetzt, Veränderung */
      const ts = kompakt ? sm : lab, cW = Math.max(GS.textW(vor, sm, 700, T), GS.textW(jetzt, sm, 700, T), GS.textW('▲ +12', sm, 700, T)) + (kompakt ? 12 : 22), cJ = rx + rw - cW * 1, cV = kompakt ? cJ : cJ - cW, cD = rx + rw;
      const schlecht = L.filter((x) => x.trend > 0), fussH = schlecht.length ? sm * 3.2 : 0, tx0 = rx + mr * 2 + 14, rh = Math.min(lab * 1.85, (box.y + box.h - y - sm * 1.5 - fussH) / L.length);
      if (!kompakt) B.text({ id: 'th:v', x: cV + cW / 2 - 4, y, anchor: 'end', text: vor, size: sm, weight: 700, color: 'muted', st: sA, ord: 5, ef: 'einblenden' });
      B.text({ id: 'th:j', x: cJ + cW / 2 - 4, y, anchor: 'end', text: jetzt, size: sm, weight: 700, color: 'muted', st: sW, ord: 5, ef: 'einblenden' });
      B.text({ id: 'th:d', x: cD, y, anchor: 'end', text: 'Δ', size: sm, weight: 700, color: 'muted', st: sW, ord: 5, ef: 'einblenden' });
      y += sm * 1.5;
      const lr = Math.min(mr, Math.max(sm * 0.6, (rh - 6) / 2));
      L.forEach((x, k) => {
        const cy = y + k * rh + rh / 2, base = { ord: 6 + k, kat: x.name, tip: GS.tip(x.nr + '  ' + x.name, [vor + ': ' + x.s0, jetzt + ': ' + x.s1]) }, b1 = Object.assign({ st: sA }, base), b2 = Object.assign({ st: sW, dl: 0.12 * x.i + 0.5 }, base);
        B.circle(Object.assign({ id: 'z:' + x.i + ':m', cx: rx + mr, cy, r: lr, fill: mf, stroke: 'bg', sw: 2, ef: 'wachsen', wvon: 0 }, b1));
        B.text(Object.assign({ id: 'z:' + x.i + ':nr', x: rx + mr - lr, y: cy - lr, w: lr * 2, h: lr * 2, text: x.nr, size: sm, weight: 700, color: mt, align: 'center', va: 'middle', maxLines: 1 }, b1));
        B.text(Object.assign({ id: 'z:' + x.i + ':t', x: tx0, y: cy, vAnchor: 'middle', w: Math.max(60, cV - tx0 - cW / 2 - 8), text: x.name, size: ts, color: 'text', maxLines: kompakt ? 2 : 1, lh: kompakt ? 1.05 : undefined, ef: 'einblenden', bind: D.cellBind(x.r, B, 'risiko') }, b1));
        if (!kompakt) B.text(Object.assign({ id: 'z:' + x.i + ':v', x: cV + cW / 2 - 4, y: cy, vAnchor: 'middle', anchor: 'end', text: GS.fmt(x.s0), size: lab, color: 'muted', ef: 'einblenden', bind: D.cellBind(x.r, B, 'w0') }, b1));
        B.text(Object.assign({ id: 'z:' + x.i + ':j', x: cJ + cW / 2 - 4, y: cy, vAnchor: 'middle', anchor: 'end', text: GS.fmt(x.s1), size: ts, weight: 700, color: 'text', ef: 'einblenden', bind: D.cellBind(x.r, B, 'w1') }, b2));
        const dt = (x.trend < 0 ? '▼ ' : x.trend > 0 ? '▲ ' : '= ') + (x.d ? GS.fmtS(x.d).replace('-', '−') : '0');
        B.text(Object.assign({ id: 'z:' + x.i + ':d', x: cD, y: cy, vAnchor: 'middle', anchor: 'end', text: dt, size: sm, weight: 700, color: x.trend < 0 ? 'posText' : x.trend > 0 ? 'negText' : 'muted', ef: 'einblenden' }, b2));
        B.line(Object.assign({ id: 'z:' + x.i + ':l', x1: rx, y1: cy + rh / 2, x2: rx + rw, y2: cy + rh / 2, stroke: 'line', sw: 1, role: 'tabelle', ef: 'einblenden' }, b1));
      });
      if (schlecht.length) B.text({ id: 'b:s', x: rx, y: y + L.length * rh + 18, w: rw, text: B.t('Nach oben gewandert: {r}.', { r: reihe(schlecht.map((x) => x.nr + ' ' + x.name), B) }), size: sm, weight: 700, color: 'negText', st: sH, ord: 0, ef: 'einblenden', maxLines: 2 });
      if (sH) B.hebe(sH, schlecht.reduce((a, x) => a.concat(['m:' + x.i, 'pf:' + x.i, 'gh:' + x.i, 'z:' + x.i]), ['b:n1', 'b:s']));
      if (plan) {
        unterschrift(B, 1, B.t('Stand {s}: Summe der Risikowerte {v}.', { s: vor, v: GS.fmt(S0) }));
        const wS = { b: GS.fmt(nB), s: GS.fmt(nS), v: GS.fmt(S1), d: (dS > 0 ? '+' : dS < 0 ? '−' : '') + pz(Math.abs(dS), 0) };
        unterschrift(B, 2, S1 < S0 ? B.t('{b} Risiken verbessern sich, {s} verschlechtern sich. Die Summe sinkt auf {v} ({d}).', wS) : S1 > S0 ? B.t('{b} Risiken verbessern sich, {s} verschlechtern sich. Die Summe steigt auf {v} ({d}).', wS) : B.t('{b} Risiken verbessern sich, {s} verschlechtern sich. Die Summe bleibt auf {v} ({d}).', wS));
        if (nS) unterschrift(B, 3, B.t('Nach oben gewandert: {r}.', { r: reihe(L.filter((x) => x.trend > 0).map((x) => x.name), B) }));
      }
    }
  });

  /* ================================================================ 193 Sitzverteilung im Halbkreis */
  const HK = {};
  /* Sitzplätze auf konzentrischen Bögen: Reihenzahl so, dass Abstand im Bogen und zwischen den Reihen etwa gleich sind */
  HK.plaetze = (N, R, ri) => {
    let best = null;
    for (let k = 1; k <= 30; k++) {
      const rad = GS.range(k).map((i) => (k === 1 ? (R + ri) / 2 : ri + (R - ri) * i / (k - 1))), sr = GS.sum(rad), s = Math.PI * sr / N, d = k === 1 ? (R - ri) : (R - ri) / (k - 1);
      const n = rad.map((r) => Math.max(1, Math.floor(N * r / sr))); let rest = N - GS.sum(n); const ord = rad.map((r, i) => [N * r / sr - Math.floor(N * r / sr), i]).sort((a, b) => b[0] - a[0]);
      for (let q = 0; rest > 0; q = (q + 1) % k) { n[ord[q][1]]++; rest--; } while (rest < 0) { const i = n.indexOf(GS.max(n)); n[i]--; rest++; }
      const dot = Math.min(s, d), score = Math.abs(Math.log(s / d));
      if (!best || score < best.score) best = { k, rad, n, dot, score };
    }
    const pl = []; best.rad.forEach((r, i) => { const m = best.n[i]; GS.range(m).forEach((j) => pl.push({ r, a: m === 1 ? Math.PI / 2 : Math.PI * (1 - j / (m - 1)), reihe: i })); });
    pl.sort((p, q) => q.a - p.a || q.r - p.r);
    return { pl, dot: best.dot, k: best.k };
  };
  GS.modul({
    key: 'halbkreis', gruppe: 'struktur', name: 'Sitzverteilung im Halbkreis', symbol: 'gremium',
    kurz: 'Sitze eines Parlaments, Rats oder Gremiums als Punkte auf konzentrischen Bögen, von links nach rechts nach Gruppen geordnet. Die Mehrheitsschwelle ist einstellbar; berechnet und aufgelistet werden alle minimalen Gewinnkoalitionen mit bis zu drei Partnern, eine davon wird hervorgehoben.',
    daten: { spalten: [{ k: 'gruppe', label: 'Partei oder Gruppe', typ: 'text' }, { k: 'sitze', label: 'Sitze', typ: 'zahl' }], pflicht: ['sitze'] },
    felder: [{ k: 'mehrheit', typ: 'zahl', label: 'Mehrheit ab Sitzen', std: '', hilfe: 'leer = absolute Mehrheit' },
      { k: 'partner', typ: 'zahl', label: 'Höchstens Partner je Bündnis', std: 3 },
      { k: 'koalition', typ: 'text', label: 'Hervorgehobenes Bündnis', std: '', hilfe: 'Gruppen mit ; getrennt, leer = knappstes Bündnis' },
      { k: 'ohne', typ: 'text', label: 'Gruppen ohne Bündnis', std: '', hilfe: 'mit ; getrennt' }],
    plaene: [['std', 'Sitze, Schwelle, Mehrheiten, Bündnis'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Im neuen Stadtrat reicht kein Bündnis aus zwei Gruppen für eine Mehrheit', untertitel: 'Sitzverteilung des Stadtrats nach der Wahl, 72 Sitze', quelle: 'Wahlergebnis, Beispieldaten',
      felder: { partner: 3, koalition: '' },
      daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'sitze', label: 'Sitze', typ: 'zahl' }],
        zeilen: [['Links', 6], ['Sozial', 15], ['Grün', 11], ['Mitte', 8], ['Liberal', 5], ['Konservativ', 21], ['Rechts', 6]] }
    },
    build(g, B) {
      const T = B.T, BX = B.box, hoch = BX.w < 1100, eng = !hoch && BX.w < 1500, box = hoch ? Object.assign({}, BX, { h: BX.h * 0.55 }) : BX, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      const G = GS.D.ohneNegative(B, B.zeilen(), 'sitze').map((r, i) => ({ r, i, name: String(r.gruppe == null ? '' : r.gruppe).trim(), s: Math.max(0, Math.round(GS.num(r.sitze))) })).filter((x) => x.name && x.s > 0);
      const N = GS.sum(G.map((x) => x.s)); if (!G.length || N < 2) return B.warnung('Mindestens eine Gruppe mit Sitzen nötig.');
      if (N > 800) return B.warnung('Mehr als 800 Sitze lassen sich nicht als einzelne Punkte zeigen.');
      if (G.length > T.series.length) B.warnung('Mehr Gruppen als Farben: Farben wiederholen sich, die Beschriftung unterscheidet.');
      G.forEach((x, k) => { x.c = B.ser(k); });
      const mh = B.f('mehrheit', ''), M = leer(mh) ? Math.floor(N / 2) + 1 : GS.clamp(Math.round(GS.num(mh)), 1, N), kmax = GS.clamp(Math.round(B.fn('partner', 3)), 1, 4);
      const ohne = new Set(GS.strs(B.f('ohne', '')).map((s) => s.toLowerCase()));
      /* minimale Gewinnkoalitionen: jedes Mitglied ist nötig */
      const K = [], kand = G.filter((x) => !ohne.has(x.name.toLowerCase()));
      const geh = (start, wahl) => {
        if (wahl.length) { const sum = GS.sum(wahl.map((x) => x.s)); if (sum >= M) { if (sum - GS.min(wahl.map((x) => x.s)) < M) K.push({ m: wahl.slice(), s: sum }); return; } }
        if (wahl.length >= kmax) return; for (let i = start; i < kand.length; i++) geh(i + 1, wahl.concat([kand[i]]));
      };
      geh(0, []);
      K.sort((a, b) => a.s - b.s || a.m.length - b.m.length);
      const wunsch = GS.strs(B.f('koalition', '')).map((s) => s.toLowerCase());
      let wahl = null;
      if (wunsch.length) { const m = G.filter((x) => wunsch.includes(x.name.toLowerCase())); if (m.length) wahl = { m, s: GS.sum(m.map((x) => x.s)) }; else B.warnung('Bündnis „{b}“: keine passende Gruppe gefunden.', { b: B.f('koalition', '') }); }
      if (!wahl && K.length) wahl = K[0];
      const inWahl = new Set(wahl ? wahl.m.map((x) => x.name) : []), sS = plan ? 1 : 0, sM = plan ? 2 : 0, sL = plan ? 3 : 0, sK = plan && wahl ? 4 : 0;
      if (plan) { B.schritt(1, B.t('Sitze')); B.schritt(2, B.t('Mehrheit ab {n}', { n: GS.fmt(M) })); B.schritt(3, B.t('Mögliche Mehrheiten')); if (wahl) B.schritt(4, B.t('Ein Bündnis')); }
      /* ---------- Halbkreis */
      const panelW = hoch ? BX.w : eng ? box.w * 0.37 : Math.min(530, box.w * 0.31), lw = hoch ? box.w : box.w - panelW - 60, labH = lab * 1.2 * 2 + 10;
      const R = Math.min((lw - 2 * 130) / 2, box.h - labH - 44 - sm * 2.4), ri = Math.min(R * 0.55, Math.max(R * 0.36, GS.textW(GS.fmt(N), B.fs(GS.FS.zahl), 700, T) / 2 + 22, B.fs(GS.FS.zahl) * 1.2 + sm * 1.3 + 20)), cx = box.x + lw / 2, blockH = labH + 30 + R + sm * 2.4, cy = box.y + Math.max(0, (box.h - blockH) / 2) + labH + 30 + R;
      const L = HK.plaetze(N, R, ri), dr = L.dot * 0.42;
      let idx = 0; const anf = [];
      G.forEach((x) => { anf.push(idx); idx += x.s; });
      G.forEach((x, k) => {
        const tip = GS.tip(x.name, [B.tn(x.s, '1 Sitz', '{n} Sitze', { n: GS.fmt(x.s) }), B.t('{p} der Sitze', { p: pz(x.s / N, 1) })]), mit = inWahl.has(x.name);
        for (let j = 0; j < x.s; j++) {
          const p = L.pl[anf[k] + j], q = (anf[k] + j) / N;
          B.circle({ id: 's:' + (anf[k] + j), cx: cx + p.r * Math.cos(p.a), cy: cy - p.r * Math.sin(p.a), r: dr, fill: x.c, st: sS, ord: Math.floor(q * 24), ef: 'wachsen', wvon: 0, grp: 'g' + k, kat: x.name, tip, bind: D.cellBind(x.r, B, 'sitze'), zv: sK && !mit ? { [sK]: { fill: GS.mix(x.c, T.c.bg, T.dark ? 0.6 : 0.72) } } : undefined, zvdl: 0.1 * k });
        }
      });
      /* Beschriftung außen am Bogen, nach Winkel und ohne Überlappung */
      const lbl = G.map((x, k) => { const f = (anf[k] + x.s / 2) / N, a = Math.PI * (1 - f); return { x, k, a }; }), boxes = [];
      lbl.forEach((q) => {
        const t1 = q.x.name, t2 = GS.fmt(q.x.s), w = Math.max(GS.textW(t1, lab, 700, T), GS.textW(t2, lab, 400, T)) + 4, h = lab * 1.2 * 2;
        const seite = Math.cos(q.a) < -0.2 ? 'end' : Math.cos(q.a) > 0.2 ? 'start' : 'middle';
        let rr = R + dr + 14, bx, by;
        for (let t = 0; t < 8; t++) {
          const ax = cx + rr * Math.cos(q.a), ay = cy - rr * Math.sin(q.a);
          bx = seite === 'end' ? ax - w : seite === 'start' ? ax : ax - w / 2; by = Math.sin(q.a) > 0.3 ? ay - h : ay - h / 2;
          if (!boxes.some((b) => bx < b.x + b.w + 8 && bx + w + 8 > b.x && by < b.y + b.h + 2 && by + h + 2 > b.y)) break; rr += lab * 0.9;
        }
        by = Math.min(by, cy - h); boxes.push({ x: bx, y: by, w, h });
        const al = seite === 'end' ? 'right' : seite === 'start' ? 'left' : 'center', base = { st: sS, ord: 24 + q.k * 0.1, kat: q.x.name, grp: 'g' + q.k, ef: 'einblenden', dl: 0.2 }, mit = inWahl.has(q.x.name);
        B.text(Object.assign({ id: 'l:' + q.k + ':n', x: bx, y: by, w, text: t1, size: lab, weight: 700, color: GS.textFarbe(q.x.c, T), align: al, maxLines: 1, bind: D.cellBind(q.x.r, B, 'gruppe'), zv: sK && !mit ? { [sK]: { color: T.c.muted } } : undefined }, base));
        B.text(Object.assign({ id: 'l:' + q.k + ':s', x: bx, y: by + lab * 1.2, w, text: t2, size: lab, color: 'text', align: al, maxLines: 1, bind: D.cellBind(q.x.r, B, 'sitze') }, base));
      });
      /* Mitte: Sitzzahl und Schwelle */
      const big = B.fs(GS.FS.zahl);
      B.text({ id: 'm:n', x: cx - ri, y: cy - big * 1.2 - sm * 1.3 - 4, w: ri * 2, text: GS.fmt(N), size: big, weight: 700, color: 'title', align: 'center', st: sS, ord: 0, ef: 'zaehlen', zahl: { wert: N, dec: 0 }, dim: false });
      B.text({ id: 'm:t', x: cx - ri, y: cy - sm * 1.3 - 2, w: ri * 2, text: B.t('Sitze'), size: sm, color: 'muted', align: 'center', st: sS, ord: 0, ef: 'einblenden', dim: false });
      /* Schwelle als Linie zwischen Sitz M und M+1 */
      const aM = M < N ? (L.pl[M - 1].a + L.pl[M].a) / 2 : 0, r0 = ri - 12, r1 = R + 12;
      B.line({ id: 'sw:l', x1: cx + r0 * Math.cos(aM), y1: cy - r0 * Math.sin(aM), x2: cx + r1 * Math.cos(aM), y2: cy - r1 * Math.sin(aM), stroke: 'text', sw: 3, dash: 'fein', st: sM, ord: 0, ef: 'zeichnen', role: 'referenz', dim: false });
      const swT = B.t('Mehrheit ab {n}', { n: GS.fmt(M) }), swW = GS.textW(swT, sm, 700, T) + 20;
      B.text({ id: 'sw:t', x: cx - swW / 2, y: cy + 10, w: swW, text: swT, size: sm, weight: 700, color: 'text', align: 'center', st: sM, ord: 1, ef: 'einblenden', dim: false, bind: 'felder.mehrheit' });
      /* ---------- Mehrheiten rechts */
      /* hochkant und quadratisch: Mehrheiten unter dem Halbkreis */
      const px = hoch ? BX.x : box.x + box.w - panelW, pW = panelW, pTop = hoch ? box.y + box.h + 30 : box.y + 4; let y = pTop;
      if (hoch) B.line({ id: 'pn:l', x1: BX.x, y1: pTop - 16, x2: BX.x + BX.w, y2: pTop - 16, stroke: 'line', sw: 1.5, st: sL, ord: 0, ef: 'einblenden', role: 'tabelle', dim: false });
      else B.line({ id: 'pn:l', x1: px - 30, y1: box.y, x2: px - 30, y2: box.y + box.h, stroke: 'line', sw: 1.5, st: sL, ord: 0, ef: 'einblenden', role: 'tabelle', dim: false });
      const zwei = K.filter((k) => k.m.length <= 2).length, allein = K.filter((k) => k.m.length === 1).length;
      B.text({ id: 'pk:k', x: px, y, w: pW, text: kmax === 1 ? B.t('Mehrheiten aus höchstens einer Gruppe') : B.t('Mehrheiten aus höchstens {n} Partnern', { n: kmax }), size: sm, color: 'muted', st: sL, ord: 1, ef: 'einblenden', maxLines: 1 }); y += sm * 1.35;
      const kz = B.text({ id: 'pk:z', x: px, y, text: GS.fmt(K.length), size: big, weight: 700, color: 'title', st: sL, ord: 2, ef: 'zaehlen', zahl: { wert: K.length, dec: 0 } });
      const satzT = !K.length ? B.t('Kein Bündnis erreicht {n} Sitze.', { n: GS.fmt(M) }) : allein ? B.t('minimale Bündnisse, eine Gruppe hat allein die Mehrheit.') : zwei ? B.t('minimale Bündnisse, {n} davon aus zwei Partnern.', { n: GS.fmt(zwei) }) : B.t('minimale Bündnisse, keines aus nur zwei Partnern.');
      const ks = B.text({ id: 'pk:s', x: kz.x + kz.w + 16, y: kz.y + kz.h / 2, vAnchor: 'middle', w: px + panelW - kz.x - kz.w - 16, text: satzT, size: sm, color: 'text', st: sL, ord: 3, ef: 'einblenden', maxLines: 3 });
      y = Math.max(kz.y + kz.h, ks.y + ks.h) + 24;
      const barH = 34, balken = wahl && !hoch, unten = balken ? sm * 1.4 + barH + sm * 1.5 + 28 : 0, ls = eng ? sm : lab, cw = eng ? 15 : 18, rh = ls * 1.75, maxZ = Math.max(1, Math.min(K.length, Math.floor((BX.y + BX.h - unten - y - (K.length > 1 ? sm * 1.3 : 0)) / rh)));
      const zeig = K.slice(0, maxZ); if (wahl && !zeig.includes(wahl) && K.includes(wahl)) zeig[zeig.length - 1] = wahl;
      zeig.forEach((k, j) => {
        const cyR = y + j * rh + rh / 2, ist = k === wahl, base = { st: sL, ord: 4 + j, tip: GS.tip(k.m.map((x) => x.name).join(' + '), [B.tn(k.s, '1 Sitz', '{n} Sitze', { n: GS.fmt(k.s) }), k.s === M ? B.t('genau auf der Schwelle') : B.t('+{n} über der Schwelle', { n: GS.fmt(k.s - M) })]) };
        if (ist && sK) B.rect(Object.assign({ id: 'pr:' + j + ':f', x: px - 10, y: cyR - rh / 2 + 3, w: pW + 20, h: rh - 6, rx: 4, fill: T.c.bg, ef: 'einblenden', zv: { [sK]: { fill: T.c.accentSoft || T.c.panel2 } } }, base));
        let cx0 = px; k.m.forEach((x) => { B.rect(Object.assign({ id: 'pr:' + j + ':c' + x.i, x: cx0, y: cyR - cw / 2, w: cw, h: cw, rx: 3, fill: x.c, ef: 'einblenden' }, base)); cx0 += cw + 4; });
        const vt = GS.fmt(k.s), ut = k.s === M ? '±0' : '+' + GS.fmt(k.s - M), uw = GS.textW(ut, sm, 400, T) + 4, vw = GS.textW(vt, ls, 700, T);
        B.text(Object.assign({ id: 'pr:' + j + ':t', x: cx0 + 10, y: cyR, vAnchor: 'middle', w: px + panelW - uw - vw - 26 - cx0 - 10, text: k.m.map((x) => x.name).join(' + '), size: ls, weight: ist ? 700 : 400, color: 'text', maxLines: 1, ef: 'einblenden' }, base));
        B.text(Object.assign({ id: 'pr:' + j + ':v', x: px + panelW - uw - 12, y: cyR, vAnchor: 'middle', anchor: 'end', text: vt, size: ls, weight: 700, color: 'title', ef: 'einblenden' }, base));
        B.text(Object.assign({ id: 'pr:' + j + ':u', x: px + panelW, y: cyR, vAnchor: 'middle', anchor: 'end', text: ut, size: sm, color: 'muted', ef: 'einblenden' }, base));
      });
      if (K.length > zeig.length) B.text({ id: 'pr:mehr', x: px, y: y + zeig.length * rh, w: pW, text: B.t('und {n} weitere', { n: GS.fmt(K.length - zeig.length) }), size: sm, color: 'muted', st: sL, ord: 4 + zeig.length, ef: 'einblenden', maxLines: 1 });
      /* gewähltes Bündnis als Balken gegen die Schwelle */
      if (balken) {
        const by0 = BX.y + BX.h - barH - sm * 1.5, sk = (v) => px + panelW * v / N;
        B.text({ id: 'kb:k', x: px, y: by0 - sm * 1.45 - 10, w: pW, text: B.t('{a}: {s} von {n}', { a: wahl.m.map((x) => x.name).join(' + '), s: GS.fmt(wahl.s), n: GS.fmt(N) }), size: sm, weight: 700, color: 'text', st: sK, ord: 0, ef: 'einblenden', maxLines: 1 });
        B.rect({ id: 'kb:bg', x: px, y: by0, w: pW, h: barH, fill: 'panel2', st: sK, ord: 0, ef: 'einblenden' });
        let acc = 0; wahl.m.forEach((x, j) => { B.rect({ id: 'kb:' + j, x: sk(acc), y: by0, w: Math.max(1, sk(acc + x.s) - sk(acc) - 2), h: barH, fill: x.c, st: sK, ord: 1 + j, ef: 'wachsen', ori: 'links', tip: GS.tip(x.name, [B.tn(x.s, '1 Sitz', '{n} Sitze', { n: GS.fmt(x.s) })]) }); acc += x.s; });
        B.line({ id: 'kb:m', x1: sk(M), y1: by0 - 8, x2: sk(M), y2: by0 + barH + 8, stroke: 'text', sw: 3, st: sK, ord: 6, ef: 'einblenden', role: 'referenz' });
        B.text({ id: 'kb:mt', x: sk(M), y: by0 + barH + 10, anchor: 'middle', text: GS.fmt(M), size: sm, weight: 700, color: 'text', st: sK, ord: 6, ef: 'einblenden' });
      }
      if (plan) {
        const gg = G.slice().sort((a, b) => b.s - a.s)[0];
        unterschrift(B, 1, B.t('{n} Sitze, {g} Gruppen; die größte ist {a} mit {s} Sitzen.', { n: GS.fmt(N), g: GS.fmt(G.length), a: gg.name, s: GS.fmt(gg.s) }));
        unterschrift(B, 2, B.t('Für eine Mehrheit braucht es {n} Sitze.', { n: GS.fmt(M) }));
        unterschrift(B, 3, B.t('{n} minimale Bündnisse aus höchstens {k} Partnern erreichen die Mehrheit.', { n: GS.fmt(K.length), k: kmax }));
        if (wahl) unterschrift(B, 4, B.t('{a} kommen zusammen auf {s} Sitze.', { a: wahl.m.map((x) => x.name).join(', '), s: GS.fmt(wahl.s) }));
      }
    }
  });

  /* ================================================================ 194 Zinsstrukturkurve */
  const ZK = {};
  /* Laufzeit in Jahren: 3M, 6 Monate, 2J, 10 Jahre, 30Y oder eine Zahl in Jahren */
  ZK.jahre = (v) => {
    if (typeof v === 'number') return v > 0 ? v : null;
    const s = String(v == null ? '' : v).trim().toUpperCase().replace(',', '.'); const m = /^(\d+(?:\.\d+)?)\s*([A-ZÄÖÜ]*)/.exec(s); if (!m) return null;
    const x = +m[1], e = m[2]; if (!(x > 0)) return null;
    if (/^(M|MO|MON|MONAT|MONATE|MONTH|MONTHS)$/.test(e)) return x / 12; if (/^(W|WO|WK|WOCHE|WOCHEN|WEEK|WEEKS)$/.test(e)) return x / 52; if (/^(T|D|TAG|TAGE|DAY|DAYS)$/.test(e)) return x / 365; return x;
  };
  ZK.bei = (K, t) => { /* linear zwischen Stützstellen */ if (!K.length) return null; if (t <= K[0].t) return K[0].r; if (t >= K[K.length - 1].t) return K[K.length - 1].r; for (let i = 1; i < K.length; i++) if (K[i].t >= t) { const f = (t - K[i - 1].t) / (K[i].t - K[i - 1].t); return GS.lerp(K[i - 1].r, K[i].r, f); } return null; };
  ZK.beispiel = (() => {
    const LZ = ['3M', '6M', '1J', '2J', '3J', '5J', '7J', '10J', '20J', '30J'];
    const S = [['Dez. 2021', [-0.75, -0.73, -0.7, -0.62, -0.55, -0.45, -0.33, -0.18, 0.08, 0.19]], ['Dez. 2022', [1.95, 2.25, 2.45, 2.74, 2.68, 2.55, 2.53, 2.57, 2.5, 2.46]],
      ['Dez. 2023', [3.7, 3.55, 3.2, 2.4, 2.18, 1.95, 1.95, 2.02, 2.2, 2.25]], ['Dez. 2024', [2.75, 2.45, 2.2, 2.08, 2.07, 2.15, 2.24, 2.37, 2.53, 2.6]], ['Jun. 2025', [1.95, 1.9, 1.85, 1.86, 1.95, 2.2, 2.4, 2.6, 2.95, 3.1]]];
    const z = []; S.forEach(([p, r]) => LZ.forEach((l, i) => z.push([l, r[i], p]))); return z;
  })();
  GS.modul({
    key: 'zinskurve', gruppe: 'zahlen', name: 'Zinsstrukturkurve im Zeitverlauf', symbol: 'kennzahl',
    kurz: 'Rendite je Restlaufzeit für mehrere Stichtage. Die Kurve des Stichtags steht vor einer blassen Vergleichskurve, die Laufzeitachse ist als Wurzelskala gestaucht. Berechnet werden die Steilheit (10 Jahre minus 2 Jahre in Basispunkten) und die Form; eine inverse Kurve wird erkannt und benannt. Mit dem Zeitregler morpht die Kurve von Stichtag zu Stichtag.',
    daten: { spalten: [{ k: 'laufzeit', label: 'Laufzeit (3M, 2J, 10J)', typ: 'text' }, { k: 'rendite', label: 'Rendite in %', typ: 'zahl' }, { k: 'periode', label: 'Stichtag', typ: 'periode' }], pflicht: ['rendite'] },
    felder: [{ k: 'vergleich', typ: 'auswahl', label: 'Vergleichskurve', std: 'erster', opt: [['erster', 'erster Stichtag'], ['vorher', 'vorheriger Stichtag'], ['keine', 'keine']] },
      { k: 'kurzesEnde', typ: 'zahl', label: 'Kurzes Ende der Steilheit in Jahren', std: 2 }, { k: 'langesEnde', typ: 'zahl', label: 'Langes Ende der Steilheit in Jahren', std: 10 },
      { k: 'flach', typ: 'zahl', label: 'Flach bis Basispunkte', std: 25 }],
    plaene: [['std', 'Vergleich, Kurve, Steilheit, Einordnung'], ['verlauf', 'Kurve wandert über alle Stichtage'], ['alles', 'Alles auf einmal']],
    perioden: true,
    beispiel: {
      titel: 'Die Zinskurve ist wieder steil, zehn Jahre bringen 0,74 Prozentpunkte mehr als zwei', untertitel: 'Rendite von Staatsanleihen nach Restlaufzeit in %, Stichtage Dezember 2021 bis Juni 2025', quelle: 'Kapitalmarktdaten, Beispieldaten',
      perioden: true, felder: { vergleich: 'erster' },
      daten: { spalten: [{ k: 'laufzeit', label: 'Laufzeit', typ: 'text' }, { k: 'rendite', label: 'Rendite in %', typ: 'zahl' }, { k: 'periode', label: 'Stichtag', typ: 'periode' }], zeilen: ZK.beispiel }
    },
    build(g, B) {
      const T = B.T, BX = B.box, hoch = BX.w < 1100, box = hoch ? Object.assign({}, BX, { h: BX.h * 0.6 }) : BX, lab = B.fs('label'), sm = B.fs('klein'), pk = B.periodenSpalte(), alle = B.zeilen({ alle: true }), plan = B.plan === 'std';
      const kurve = (rs) => { const m = new Map(); rs.forEach((r) => { const t = ZK.jahre(r.laufzeit); if (t == null || !GS.isNum(r.rendite)) return; m.set(GS.round(t, 4), { t, r: GS.num(r.rendite), lz: String(r.laufzeit).trim(), row: r }); }); return Array.from(m.values()).sort((a, b) => a.t - b.t); };
      /* Stichtage mit weniger als zwei Renditen (Lücken in der Tabelle) ergeben keine Kurve und fallen weg */
      const vonP = (p) => kurve(alle.filter((r) => String(r[pk]) === p));
      let per = GS.perioden(g).filter((p) => vonP(p).length > 1), KP = pk ? per.map(vonP) : [kurve(alle)];
      const kt = [].concat(...KP).map((x) => x.t), kurz = Math.max(GS.min(kt), B.fn('kurzesEnde', 2)), lang = Math.min(GS.max(kt), B.fn('langesEnde', 10));
      /* Steilheit nur, wenn die Kurve beide Enden erreicht; über den letzten Wert hinaus wird nichts angenommen */
      const sp = (k) => { if (!k.length || kurz < k[0].t - 1e-6 || lang > k[k.length - 1].t + 1e-6) return null; const a = ZK.bei(k, kurz), b = ZK.bei(k, lang); return a == null || b == null ? null : (b - a) * 100; };
      if (B.plan === 'verlauf' && per.length > 1) { const voll = per.filter((p, k) => sp(KP[k]) != null); if (voll.length && voll.length < per.length) { per = voll; KP = per.map(vonP); B.warnung('Der Verlauf lässt Stichtage aus, bei denen das kurze oder das lange Ende fehlt.'); } }
      const verlauf = B.plan === 'verlauf' && per.length > 1;
      const jetzt = pk ? (B.ctx.periode != null ? String(B.ctx.periode) : per[per.length - 1]) : null;
      const ki = per.indexOf(jetzt), wahl = B.f('vergleich', 'erster');
      const K = (verlauf ? KP[0] : (pk ? KP[ki] : KP[0])) || [];
      if (K.length < 2) return B.warnung('Mindestens zwei Laufzeiten mit Rendite nötig.');
      const vi = verlauf ? 0 : wahl === 'erster' && ki > 0 ? 0 : wahl === 'vorher' && ki > 0 ? ki - 1 : -1, KV = vi >= 0 ? KP[vi] : null;
      /* gemeinsame Skalen über alle Stichtage, damit der Übergang ehrlich bleibt */
      const alleK = [].concat(...KP), ts = alleK.map((x) => x.t), rsAll = alleK.map((x) => x.r), tmin = GS.min(ts), tmax = GS.max(ts);
      const [ylo, yhi] = GS.nice(GS.min(rsAll) - 0.15, GS.max(rsAll) + 0.15, 6), yt = GS.ticks(ylo, yhi, 6);
      const tk = (v) => pc(v, GS.decFor(yt)), tickW = GS.max(yt.map((t) => GS.textW(tk(t), sm, 400, T))) + 22;
      const panelW = Math.min(440, box.w * 0.26), x0 = box.x + tickW, x1 = box.x + box.w - (hoch ? 12 : panelW + 72) - GS.max(per.concat([B.t('Stichtag')]).map((p) => GS.textW(p, lab, 700, T))), top = box.y + sm * 1.9, bot = box.y + box.h - sm * 3.6;
      const xs = (t) => x0 + (Math.sqrt(t) - Math.sqrt(tmin)) / Math.max(1e-9, Math.sqrt(tmax) - Math.sqrt(tmin)) * (x1 - x0), ys = GS.lin(ylo, yhi, bot, top);
      const flach = B.fn('flach', 25);
      const lzJ = (t) => GS.fmt(t, Math.abs(t - Math.round(t)) < 1e-6 ? 0 : 1), lzText = (t) => (t < 1 ? B.t('{n} Mon.', { n: GS.fmt(Math.round(t * 12)) }) : B.t('{n} J.', { n: lzJ(t) }));
      /* Laufzeit im Satz ausgeschrieben, Monate bleiben kurz */
      /* Laufzeit als Beiwort (nur für Sprachen, die es brauchen: „10-year bonds“) */
      const lzAdj = (t) => (t < 1 ? B.t('{n}-monatig', { n: GS.fmt(Math.round(t * 12)) }) : B.t('{n}-jährig', { n: lzJ(t) }));
      const lzNom = (t) => (t < 1 ? lzText(t) : B.tn(t, '1 Jahr', '{n} Jahre', { n: lzJ(t) })), lzDat = (t) => (t < 1 ? lzText(t) : B.tn(t, '1 Jahr', '{n} Jahren', { n: lzJ(t) }));
      const form = (s) => (s == null ? null : s < -flach ? 'invers' : s <= flach ? 'flach' : 'normal'), FS = { normal: 'gut', flach: 'warnung', invers: 'kritisch' };
      const sAch = 0, sV = plan ? 1 : 0, sK = plan ? 2 : 0, sS = plan ? 3 : 0, sE = plan ? 4 : 0;
      if (plan) { B.schritt(0, B.t('Achsen')); if (KV) B.schritt(1, B.t('Vergleich {p}', { p: per[vi] })); B.schritt(2, B.t('Kurve {p}', { p: jetzt || '' })); B.schritt(3, B.t('Steilheit')); B.schritt(4, B.t('Einordnung')); }
      if (verlauf) per.forEach((p, k) => B.schritt(k, p));
      /* ---------- Achsen */
      GS.achsTitel(B, B.t('Rendite'), box.x, box.y, { id: 'ytitel' });
      yt.forEach((t, i) => B.line({ id: 'gr:' + i, role: 'achse', x1: x0, y1: ys(t), x2: x1, y2: ys(t), stroke: Math.abs(t) < 1e-9 && ylo < 0 ? 'lineStrong' : 'line', sw: Math.abs(t) < 1e-9 && ylo < 0 ? 2 : 1, st: sAch, dim: false, ef: 'einblenden' }));
      GS.wertAchse(B, ys, x0, yt, { fmt: tk, marke: false });
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: sAch, dim: false, ef: 'einblenden' });
      const tAll = Array.from(new Set(ts.map((t) => GS.round(t, 4)))).sort((a, b) => a - b); let lx = -1e9;
      tAll.forEach((t, i) => { const x = xs(t), txt = lzText(t), w = GS.textW(txt, sm, 400, T); B.line({ id: 'xm:' + i, role: 'achse', x1: x, y1: bot, x2: x, y2: bot + 6, stroke: 'line', sw: 2, st: sAch, dim: false, ef: 'einblenden' });
        if (x - w / 2 > lx + 10 || i === tAll.length - 1) { B.text({ id: 'xl:' + i, role: 'achse', x, y: bot + 10, anchor: 'middle', text: txt, size: sm, color: 'muted', st: sAch, dim: false, ef: 'einblenden' }); lx = x + w / 2; } });
      GS.achsTitel(B, B.t('Restlaufzeit, Wurzelskala'), x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end' });
      const pts = (k) => k.map((p) => [xs(p.t), ys(p.r)]);
      /* ---------- Vergleichskurve */
      if (KV) {
        B.poly({ id: 'vgl', pts: pts(KV), stroke: T.c.compare, sw: 4, st: verlauf ? 1 : sV, ord: 0, ef: 'zeichnen', dim: false, tip: GS.tip(B.t('Vergleich {p}', { p: per[vi] }), KV.map((p) => lzText(p.t) + ': ' + pc(p.r, 2))) });
        const e = KV[KV.length - 1];
        B.text({ id: 'vgl:t', x: xs(e.t) + 12, y: ys(e.r), vAnchor: 'middle', text: per[vi], size: sm, color: 'muted', st: verlauf ? 1 : sV, ord: 1, ef: 'einblenden', dim: false });
      }
      /* ---------- Kurve des Stichtags; im Verlauf mit Zuständen je Stichtag */
      const zvK = {}, zvP = {}, zv = (f) => (verlauf ? Object.fromEntries(per.slice(1).map((p, k) => [k + 1, f(KP[k + 1], k + 1)])) : undefined);
      void zvK; void zvP;
      const at = (k, t) => { const q = k.find((x) => Math.abs(x.t - t) < 1e-6); return q ? q.r : ZK.bei(k, t); };
      B.poly({ id: 'kurve', pts: pts(K), stroke: T.c.primary, sw: 5, st: sK, ord: 0, ef: 'zeichnen', zv: zv((k) => ({ pts: pts(k) })), tip: GS.tip(jetzt || B.t('Zinskurve'), K.map((p) => lzText(p.t) + ': ' + pc(p.r, 2))) });
      K.forEach((p, i) => B.circle({ id: 'p:' + GS.round(p.t, 4), cx: xs(p.t), cy: ys(p.r), r: 6.5, fill: T.c.primary, stroke: 'bg', sw: 2, st: sK, ord: 1 + i * 0.05, ef: 'wachsen', wvon: 0, dl: 0.5 + 0.06 * i,
        zv: zv((k) => ({ cy: ys(at(k, p.t)) })), tip: GS.tip(lzText(p.t), [pc(p.r, 2), jetzt]), bind: D.cellBind(p.row, B, 'rendite') }));
      const eT = K[K.length - 1];
      B.text({ id: 'kurve:t', x: xs(eT.t) + 12, y: ys(eT.r) - lab * 0.6, text: verlauf ? per[0] : (jetzt || ''), size: lab, weight: 700, color: GS.textFarbe(T.c.primary, T), st: sK, ord: 2, ef: 'einblenden',
        zv: zv((k, j) => ({ y: ys(at(k, eT.t)) - lab * 0.6, text: per[j], lines: [per[j]] })) });
      /* ---------- Steilheit als Treppe: waagerecht auf Höhe des kurzen Endes, senkrecht bis zum langen */
      const s0 = sp(K), xa = xs(kurz), xb = xs(lang), r2 = (k) => ZK.bei(k, kurz), r10 = (k) => ZK.bei(k, lang);
      const bpT = (s) => (s > 0.5 ? '+' : s < -0.5 ? '−' : '') + GS.fmt(Math.abs(s), 0) + ' bp', colS = (s) => (form(s) === 'invers' ? T.c.negText : form(s) === 'flach' ? T.c.text : GS.textFarbe(T.c.primary, T));
      if (s0 != null) {
        B.line({ id: 'st:h', x1: xa, y1: ys(r2(K)), x2: xb + 10, y2: ys(r2(K)), stroke: 'lineStrong', sw: 2, dash: 'fein', st: sS, ord: 0, ef: 'zeichnen', role: 'referenz', zv: zv((k) => ({ y1: ys(r2(k)), y2: ys(r2(k)) })) });
        B.poly({ id: 'st:v', pts: [[xb + 10, ys(r2(K))], [xb + 10, ys(r10(K))]], stroke: colS(s0), sw: 3, arrow: 'end', st: sS, ord: 1, ef: 'zeichnen', role: 'referenz', zv: zv((k) => ({ pts: [[xb + 10, ys(r2(k))], [xb + 10, ys(r10(k))]], stroke: colS(sp(k)) })) });
        /* Zahl an der Treppe nur, wenn sie Platz hat; sonst steht sie groß rechts */
        /* kleine Steilheit: Zahl über der Treppe (fallend) oder darunter (steigend), dort ist die Kurve nicht und der Wert am langen Ende auch nicht */
        const gross = (k) => Math.abs(ys(r2(k)) - ys(r10(k))) >= sm * 1.8, lxS = () => xb + 20;
        const ly = (k) => (gross(k) ? (ys(r2(k)) + ys(r10(k))) / 2 - sm * 0.6 : (sp(k) || 0) < 0 ? Math.min(ys(r2(k)), ys(r10(k))) - sm * 1.3 : Math.max(ys(r2(k)), ys(r10(k))) + 4);
        B.text({ id: 'st:t', x: lxS(K), y: ly(K), w: GS.textW('+888 bp', sm, 700, T), text: bpT(s0), size: sm, weight: 700, color: colS(s0), st: sS, ord: 2, ef: 'einblenden', zv: zv((k) => ({ x: lxS(k), y: ly(k), text: bpT(sp(k)), lines: [bpT(sp(k))], color: colS(sp(k)) })) });
        /* Werte am kurzen und langen Ende: über dem Punkt, bei fallender Kurve darunter */
        [[kurz, 'a'], [lang, 'b']].forEach(([t, id]) => {
          const v = (k) => ZK.bei(k, t), txt = (k) => pc(v(k), 2), links = (k) => { const q = k.filter((x) => x.t < t - 1e-6); return q.length ? q[q.length - 1].r : null; }, unten = (k) => (id === 'a' ? links(k) != null && links(k) > v(k) : (sp(k) || 0) < 0), tw = (k) => GS.textW(txt(k), sm, 400, T) + 2;
          const lx = (k) => (unten(k) && id === 'a' ? xs(t) - 10 - tw(k) : xs(t) - tw(k) / 2), yy = (k) => (unten(k) ? ys(v(k)) + (id === 'a' ? 4 : 12) : ys(v(k)) - sm * 1.85);
          B.text({ id: 'st:' + id, x: lx(K), y: yy(K), w: tw(K), text: txt(K), size: sm, color: 'text', align: 'center', st: sS, ord: 3, ef: 'einblenden', zv: zv((k) => ({ x: lx(k), y: yy(k), w: tw(k), text: txt(k), lines: [txt(k)] })) });
        });
      }
      /* ---------- Einordnung rechts */
      /* hochkant und quadratisch: Einordnung unter dem Diagramm in zwei Spalten */
      const pTop = hoch ? box.y + box.h + 34 : box.y + 4, pW = hoch ? BX.w / 2 - 24 : panelW, px = hoch ? BX.x : box.x + box.w - panelW, big = B.fs(GS.FS.zahl); let y = pTop;
      if (hoch) B.line({ id: 'pn:l', x1: BX.x, y1: pTop - 18, x2: BX.x + BX.w, y2: pTop - 18, stroke: 'line', sw: 1.5, st: sS, ord: 0, ef: 'einblenden', role: 'tabelle', dim: false });
      else B.line({ id: 'pn:l', x1: px - 30, y1: box.y, x2: px - 30, y2: box.y + box.h, stroke: 'line', sw: 1.5, st: sS, ord: 0, ef: 'einblenden', role: 'tabelle', dim: false });
      if (s0 != null) {
        const lzW = B.t('{a} minus {b}', { a: lzText(lang), b: lzText(kurz) });
        B.text({ id: 'pe:k', x: px, y, w: pW, text: B.t('Steilheit ({w})', { w: lzW }), size: sm, color: 'muted', st: sS, ord: 4, ef: 'einblenden', maxLines: 1 }); y += sm * 1.35;
        const zz = (s) => ({ wert: s, dec: 0, suffix: ' bp', vorzeichen: true });
        const sz = B.text({ id: 'pe:z', x: px, y, w: pW, text: bpT(s0), size: big, weight: 700, color: colS(s0), st: sS, ord: 5, ef: 'zaehlen', zahl: zz(s0), zv: zv((k) => ({ zahl: zz(sp(k)), text: bpT(sp(k)), lines: [bpT(sp(k))], color: colS(sp(k)) })) }); y = sz.y + sz.h;
        B.text({ id: 'pe:e', x: px, y, w: pW, text: B.t('Basispunkte (bp), 100 bp sind ein Prozentpunkt'), size: sm, color: 'muted', st: sS, ord: 6, ef: 'einblenden', maxLines: 2 }); y += sm * 1.3 * 2 + 30;
        const qx = hoch ? BX.x + BX.w / 2 + 24 : px; if (hoch) y = pTop;
        const wort = (s) => ({ normal: B.t('normale Kurve'), flach: B.t('flache Kurve'), invers: B.t('inverse Kurve') }[form(s)]);
        const satz = (s) => (form(s) === 'invers' ? B.t('{a} rentieren {p} Prozentpunkte über {b}.', { a: lzNom(kurz), p: GS.fmt(Math.abs(s) / 100, 2), b: lzDat(lang) })
          : form(s) === 'flach' ? B.t('Kurze und lange Laufzeiten rentieren fast gleich, Abstand {n} bp.', { n: GS.fmt(Math.abs(s), 0) }) : B.t('{a} bringen {p} Prozentpunkte mehr als {b}.', { a: lzNom(lang), p: GS.fmt(s / 100, 2), b: lzNom(kurz), aa: lzAdj(lang), ba: lzAdj(kurz) }));
        const mr = 15;
        if (!verlauf) GS.statusMarke(B, 'pf:m', qx + mr, y + lab * 0.62, FS[form(s0)], { st: sE, ord: 0, dim: false }, mr);
        const colW = (s) => (form(s) === 'invers' ? T.c.negText : form(s) === 'flach' ? T.c.text : T.c.posText);
        B.text({ id: 'pf:w', x: verlauf ? qx : qx + mr * 2 + 14, y, w: pW - (verlauf ? 0 : mr * 2 + 14), text: wort(s0), size: lab, weight: 700, color: colW(s0), st: sE, ord: 1, ef: 'einblenden', maxLines: 1, zv: zv((k) => ({ text: wort(sp(k)), lines: [wort(sp(k))], color: colW(sp(k)) })) });
        y += lab * 1.5;
        B.text({ id: 'pf:s', x: qx, y, w: pW, h: sm * 1.2 * 3, text: satz(s0), size: sm, color: 'text', st: sE, ord: 2, ef: 'einblenden', maxLines: 3, zv: zv((k) => { const t = satz(sp(k)); return { text: t, lines: GS.wrap(t, sm, 400, pW, T) }; }) });
        y += sm * 1.2 * 3 + 24;
        if (KV && !verlauf) { const sv = sp(KV); if (sv != null) B.text({ id: 'pf:v', x: qx, y, w: pW, text: B.t('Stichtag {p}: {b}, {f}. Veränderung {d}.', { p: per[vi], b: bpT(sv), f: form(sv) === 'invers' ? B.t('invers') : form(sv) === 'flach' ? B.t('flach') : B.t('normal'), d: bpT(s0 - sv) }), size: sm, color: 'muted', st: sE, ord: 3, ef: 'einblenden', maxLines: 2 }); }
        /* fallende Abschnitte der Kurve (Inversion) markieren */
        /* fallende Abschnitte bei flacher oder inverser Kurve; immer angelegt (unsichtbar, wenn steigend), damit der Zeitregler sie weich überblendet */
        if (!verlauf) for (let i = 1; i < K.length; i++) { const f = form(s0) !== 'normal' && K[i].r < K[i - 1].r - 0.005;
          /* steigende Abschnitte tragen die Hintergrundfarbe (unsichtbar), so blendet der Zeitregler die Farbe weich um */
          B.line({ id: 'inv:' + GS.round(K[i].t, 4), x1: xs(K[i - 1].t), y1: ys(K[i - 1].r), x2: xs(K[i].t), y2: ys(K[i].r), stroke: f ? T.c.neg : T.c.bg, sw: 10, op: 0.3, st: sE, ord: 0, ef: 'zeichnen', dim: false, tip: GS.tip(f ? B.t('Fallender Abschnitt') : B.t('Steigender Abschnitt'), [B.t('{a} bis {b}', { a: lzText(K[i - 1].t), b: lzText(K[i].t) })]) }); }
        { const els = B.root.els, inv = els.filter((e) => /^inv:/.test(e.id)), k0 = els.findIndex((e) => e.id === 'kurve'); if (inv.length && k0 >= 0) { B.root.els = els.filter((e) => !/^inv:/.test(e.id)); B.root.els.splice(k0, 0, ...inv); } }
        if (plan) {
          if (KV) unterschrift(B, 1, B.t('Zum Vergleich der Stichtag {p}.', { p: per[vi] }));
          unterschrift(B, 2, jetzt ? B.t('Die Kurve zum Stichtag {p} reicht von {a} bis {b}.', { p: jetzt, a: pc(K[0].r, 2), b: pc(eT.r, 2) }) : B.t('Die Kurve des Stichtags reicht von {a} bis {b}.', { a: pc(K[0].r, 2), b: pc(eT.r, 2) }));
          unterschrift(B, 3, B.t('Steilheit {b}.', { b: bpT(s0) }));
          unterschrift(B, 4, wort(s0).replace(/^./, (c) => c.toUpperCase()) + ': ' + satz(s0));
        }
        if (verlauf) per.forEach((p, k) => { const s = sp(KP[k]); if (s != null) unterschrift(B, k, B.t('{p}: Steilheit {b}, {w}.', { p, b: bpT(s), w: wort(s) })); });
      } else B.warnung('Für die Steilheit fehlen Renditen bei {a} oder {b}.', { a: lzText(kurz), b: lzText(lang) });
      void sm;
    }
  });
})();
