/* Zufallsprüfung für das gemeinsame Arbeiten: mehrere gedachte Personen handeln, Pakete oder Dateien laufen in beliebiger Verschränkung.
   Der Schiedsrichter fragt nicht das Regelwerk, sondern schaut auf den Bildschirm: Jede Eingabe trägt eine eindeutige Marke. Sie gilt nur
   dann als wissentlich entfernt, wenn sie in der Ansicht einer Person stand und nach deren EIGENER Handlung verschwunden ist.
   Am Ende muss jede Marke im Projekt stehen, aufgehoben sein (Korb, zweite Fassung) oder wissentlich entfernt. */
const J = JSON.stringify, C = (x) => JSON.parse(J(x));
const marken = (x) => new Set((J(x) || '').match(/M\d+m/g) || []);
const wuerfel = (saat) => { let s = saat >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

const basis = () => {
  let n = 0, k = 0;
  const tab = (id, m) => ({ id, modul: m, titel: 'T' + id, felder: { art: m, einheit: '%' }, daten: { spalten: [{ k: 's', label: 'Schl' }, ...[1, 2, 3].map(() => ({ k: 'c' + (++k), label: 'S' + k }))], zeilen: [1, 2, 3, 4, 5].map(() => ['R' + (++n), n, n * 2, n * 3]) }, extras: [], schritte: [1, 2, 3, 4].map((i) => ({ titel: 'St' + id + i })), anpassungen: {} });
  const teil = (f) => ({ id: 't' + f, feld: f, modul: 'text', titel: 'Teil ' + f, felder: { art: 'text', ftext: 'x' }, schritte: [], extras: [], anpassungen: {} });
  return { meta: { titel: 'P', gestaltung: 'klar', sprache: 'de' }, grafiken: [tab('g1', 'balken'), tab('g2', 'saeulen'), tab('g3', 'linie'),
    { id: 'g4', modul: 'liste', titel: 'L', felder: { art: 'liste', punkte: [1, 2, 3, 4].map((i) => ({ text: 'p' + i })) }, extras: [], schritte: [], anpassungen: {} },
    { id: 'g5', modul: 'folie', titel: 'F', felder: { art: 'folie' }, teile: [teil(0), teil(1)], extras: [], schritte: [], anpassungen: {} }, tab('g6', 'flaeche')] };
};

/* Eine zufällige Handlung an p. marke(ort) liefert eine neue Marke und merkt sich, wo sie hingehört */
const handle = (p, z, marke, neu) => {
  const bis = (n) => Math.floor(z() * n), wahl = (a) => a[bis(a.length)], a = bis(100);
  const tab = p.grafiken.filter((g) => g.daten && g.daten.zeilen.length > 0), g = tab.length ? wahl(tab) : null, d = g && g.daten;
  const mitSchritten = (f) => p.grafiken.filter((x) => (x.schritte || []).some((y) => y && f(y)));
  if (a < 26 && g) { const i = bis(d.zeilen.length), c = 1 + bis(Math.max(1, d.spalten.length - 1)); if (!d.spalten[c]) return ''; d.zeilen[i][c] = marke({ g: g.id, z: d.zeilen[i][0], s: d.spalten[c].label }); return 'Zelle'; }
  if (a < 38 && p.grafiken.length) { wahl(p.grafiken)[wahl(['titel', 'untertitel'])] = marke({}); return 'Titel'; }
  if (a < 44) {
    const l = p.grafiken.filter((x) => Array.isArray((x.felder || {}).punkte) && x.felder.punkte.length); if (!l.length) return '';
    const pu = wahl(l).felder.punkte, b = bis(10);
    if (b < 7) wahl(pu).text = marke({}); else if (b < 8 && pu.length > 2) pu.splice(bis(pu.length), 1); else pu.splice(bis(pu.length + 1), 0, { text: marke({}) });
    return 'Listeneintrag';
  }
  if (a < 49 && g) { const k = 'Z' + neu(); d.zeilen.splice(bis(d.zeilen.length + 1), 0, d.spalten.map((c, i) => (i === 0 ? k : i === 1 ? marke({ g: g.id, z: k, s: c.label }) : bis(99)))); return 'Zeile neu'; }
  if (a < 53 && g) { if (d.zeilen.length < 3) return ''; d.zeilen.splice(bis(d.zeilen.length), 1); return 'Zeile weg'; }
  if (a < 56 && g) { const c = bis(d.spalten.length); d.zeilen.sort((x, y) => (String(x[c]) < String(y[c]) ? -1 : 1)); return 'Sortieren'; }
  if (a < 59 && g) { if (d.spalten.length > 6) return ''; const c = 1 + bis(d.spalten.length), k = neu(); d.spalten.splice(c, 0, { k: 'x' + k, label: 'N' + k }); d.zeilen.forEach((y) => y.splice(c, 0, '')); return 'Spalte neu'; }
  if (a < 61 && g) { if (d.spalten.length < 3) return ''; const c = 1 + bis(d.spalten.length - 1); d.spalten.splice(c, 1); d.zeilen.forEach((y) => y.splice(c, 1)); return 'Spalte weg'; }
  if (a < 64 && p.grafiken.length > 1) { const q = p.grafiken.splice(bis(p.grafiken.length), 1)[0]; p.grafiken.splice(bis(p.grafiken.length + 1), 0, q); return 'Folie verschieben'; }
  if (a < 66) { if (p.grafiken.length < 5) return ''; p.grafiken.splice(bis(p.grafiken.length), 1); return 'Folie weg'; }
  if (a < 70 && g && g.modul !== 'folie') {
    const n2 = C(g), k = neu(); n2.modul = wahl(['linie', 'ring', 'kpi', 'saeulen']) + k; n2.felder = { art: n2.modul, einheit: '', ['f' + n2.modul]: marke({}) }; n2.schritte = [];
    /* jeder dritte Formwechsel bringt eine neue Tabelle mit */
    if (a === 69) n2.daten = { spalten: [{ k: 'n' + k, label: 'NS' + k }, { k: 'w' + k, label: 'NW' + k }], zeilen: [['NZ' + k + 'a', 1], ['NZ' + k + 'b', 2]] };
    p.grafiken[p.grafiken.indexOf(g)] = n2; return 'Form wechseln';
  }
  if (a < 71) { p.meta.gestaltung = wahl(['klar', 'nacht', 'sand']); return 'Design'; }
  if (a < 79) { const l = mitSchritten(() => true); if (!l.length) return ''; const x = wahl(wahl(l).schritte); if (!x || !x.titel) return ''; x.text = marke({ st: x.titel }); return 'Schritttext'; }
  if (a < 81) { const l = p.grafiken.filter((x) => (x.schritte || []).length > 2); if (!l.length) return ''; const x = wahl(l); x.schritte.splice(bis(x.schritte.length), 1); return 'Schritt weg'; }
  if (a < 83) { const l = mitSchritten((y) => y.text); if (!l.length) return ''; delete wahl(wahl(l).schritte.filter((y) => y && y.text)).text; return 'Schritttext leeren'; }
  if (a < 89) {
    const l = p.grafiken.filter((x) => (x.teile || []).length); if (!l.length) return '';
    const te = wahl(l).teile, i = bis(te.length), t = te[i];
    if (a < 87) { t.felder['f' + t.modul] = marke({}); return 'Teil: Text'; }
    const mo = wahl(['linie', 'ring', 'kpi']) + neu(); te[i] = { id: t.id, feld: t.feld, modul: mo, titel: t.titel, felder: { art: mo, ['f' + mo]: marke({}) }, schritte: [], extras: [], anpassungen: {} };
    return 'Teil: Form wechseln';
  }
  return a < 97 ? 'RUECK' : 'ENTSCHEIDEN';
};

/* mach(basis, z) liefert die Welt: person(n), tu(n, f), zurueck(n), entscheide(n, z), senden(n), holen(n), alle(), sicht(n), rest(), stapel(n), text(p) */
const lauf = (mach, saat, runden, personen) => {
  const z = wuerfel(saat), bis = (n) => Math.floor(z() * n), wahl = (a) => a[bis(a.length)];
  const w = mach(basis(), z), P = []; for (let i = 0; i < personen; i++) { w.person('P' + i); P.push({ n: 'P' + i, weg: 0 }); }
  const spur = new Map(), wissend = new Set(), zurueck = new Set(), keller = {}, arten = {}; let nr = 0, zl = 0, folienWeg = new Map();
  const schreibt = (n) => {
    const m = [], vor = marken(w.sicht(n)), hoehe = w.stapel(n); let art = '';
    const marke = (ort) => { const t = 'M' + (++nr) + 'm'; m.push({ m: t, ...ort, von: n }); return t; };
    w.tu(n, (p) => { art = handle(p, z, marke, () => (++zl) + n); });
    const kel = keller[n] || (keller[n] = []);
    if (w.stapel(n) < hoehe || kel.length !== hoehe) while (kel.length < hoehe) kel.push([]);
    kel.length = Math.min(kel.length, hoehe);
    if (w.stapel(n) > hoehe) kel.push(m.map((x) => x.m));
    if (art === 'RUECK') {
      if (kel.length) kel.pop().forEach((x) => zurueck.add(x));
      w.zurueck(n);
      const nach = marken(w.sicht(n)); vor.forEach((x) => { if (!nach.has(x) && (spur.get(x) || {}).von === n) wissend.add(x); });
    } else if (art === 'ENTSCHEIDEN') {
      const re = w.entscheide(n, z); if (re) { re.forEach((x) => wissend.add(x)); }
    } else {
      m.forEach((x) => spur.set(x.m, { ...x, art }));
      const nach = marken(w.sicht(n)); vor.forEach((x) => { if (!nach.has(x)) wissend.add(x); });
    }
    if (art) arten[art] = (arten[art] || 0) + 1;
  };
  for (let k = 0; k < runden; k++) {
    P.forEach((q) => { if (q.weg) q.weg--; else if (z() < 0.05) q.weg = 2 + bis(8); schreibt(q.n); });
    const da = P.filter((q) => !q.weg);
    for (let i = 0; i < da.length * 2; i++) { const q = wahl(da); if (z() < 0.7) w.senden(q.n); if (z() < 0.4) w.holen(q.n); }
  }
  w.alle(); w.alle();
  const E = w.sicht('P0'), t0 = w.text('P0'), rest = w.rest(), im = marken(E), re = new Set(rest.match(/M\d+m/g) || []);
  const o = { gleich: P.every((q) => w.text(q.n) === t0), eingaben: spur.size, imProjekt: 0, aufgehoben: 0, wissend: 0, verloren: 0, falscherOrt: 0, gemischt: 0, doppelt: 0, leereZeile: 0, arten, liste: [] };
  const ort = new Map(), oft = {};
  E.grafiken.forEach((g) => {
    if (g.daten) g.daten.zeilen.forEach((y) => { if (y.length !== g.daten.spalten.length || y.every((v) => v === '')) o.leereZeile++; y.forEach((v, i) => { if (/^M\d+m$/.test(v)) ort.set(v, y[0] + '/' + (g.daten.spalten[i] || {}).label); }); });
    (g.schritte || []).forEach((x) => { if (x && x.text) ort.set(x.text, 'st:' + x.titel); });
    [g].concat(g.teile || []).forEach((x) => { const f = x.felder || {}; if ((f.art !== undefined && f.art !== x.modul) || Object.keys(f).some((k) => /^f(linie|ring|kpi|saeulen)\d/.test(k) && k !== 'f' + x.modul)) o.gemischt++; });
  });
  (J(E).match(/M\d+m/g) || []).forEach((x) => { oft[x] = (oft[x] || 0) + 1; }); o.doppelt = Object.values(oft).filter((n) => n > 1).length;
  spur.forEach((x, m) => {
    if (im.has(m)) { o.imProjekt++; const ist = ort.get(m), soll = x.st ? 'st:' + x.st : x.z ? x.z + '/' + x.s : null; if (soll && ist !== undefined && ist !== soll) { o.falscherOrt++; o.liste.push(m + ' soll ' + soll + ' ist ' + ist); } }
    else if (re.has(m)) o.aufgehoben++;
    else if (wissend.has(m) || zurueck.has(m)) o.wissend++;
    else { o.verloren++; o.liste.push(J(x)); }
  });
  return o;
};

/* ---------------------------------------------------------------- Welten */
module.exports = (R, B) => {
  const entscheidung = (S, z) => {   /* eine offene Fassung auswählen, wie es die Oberfläche tut */
    const l = Object.keys(S.fass).filter((a) => R.fassungsOrt(S, a)); if (!l.length) return null;
    const adr = l[Math.floor(z() * l.length)], f = S.fass[adr], i = Math.floor(z() * (f.l.length + 1)) - 1;
    const weg = f.l.filter((x, j) => j !== i).map((x) => x.wert); if (i >= 0) weg.push(R.fassungsOrt(S, adr).jetzt);
    return { ops: R.entscheiden(S, adr, i), weg: [...marken(weg)] };
  };
  const rest = (S) => J(S.korb.map((x) => ({ ...x, inhalt: R.packe(x.inhalt) }))) + J(S.fass);

  /* Runde: eine gemeinsame Stelle legt die Reihenfolge fest */
  const runde = (o) => (start, z) => {
    o = o || {};
    const p = B.vorbereiten(start), M = {}, buch = [], neu = (q) => { const S = R.klonStand(q.fest); q.offen.forEach((k) => R.anwenden(S, C(k), null, !o.ohneRegeln)); q.S = S; q.live = S.p; };
    const paket = (q, ops, art) => { q.offen.push({ ops, f: q.n, n: ++q.zahl, art }); };
    return {
      person: (n) => { const q = M[n] = { n, fest: R.neuerStand(R.klon(p)), offen: [], st: [], pos: 0, zahl: 0 }; neu(q); },
      tu: (n, f) => { const q = M[n], vor = R.klon(q.live), vS = q.S; f(q.live); const ops = C(R.ableiten(vor, q.live)); if (!ops.length) return; q.st.push(C(R.umkehren(vor, q.live, vS, ops))); paket(q, ops); neu(q); },
      zurueck: (n) => { const q = M[n], u = q.st.pop(); if (!u) return; paket(q, u, 'r'); neu(q); },
      entscheide: (n, zz) => { const q = M[n], e = entscheidung(q.S, zz); if (!e) return null; paket(q, C(e.ops)); neu(q); return e.weg; },
      senden: (n) => { const q = M[n], k = q.offen.find((x) => !x.weg); if (!k) return false; k.weg = 1; buch.push(C({ ops: k.ops, f: k.f, n: k.n, art: k.art })); return true; },
      holen: (n) => { const q = M[n]; while (q.pos < buch.length) { const k = buch[q.pos++]; R.anwenden(q.fest, C(k), null, !o.ohneRegeln); if (k.f === n) q.offen.shift(); } neu(q); },
      alle() { let w = true; while (w) { w = false; for (const n of Object.keys(M)) if (this.senden(n)) w = true; } Object.keys(M).forEach((n) => this.holen(n)); },
      sicht: (n) => M[n].live, stapel: (n) => M[n].st.length, text: (n) => R.textStand(M[n].fest), rest: () => rest(Object.values(M)[0].fest)
    };
  };
  /* Dateien: Speichern, Einarbeiten fremder, alter und eigener Stände, Schließen und Öffnen */
  const tausch = (o) => (start, z) => {
    o = o || {}; const M = {}, umlauf = [], bis = (n) => Math.floor(z() * n); let lfd = 0;
    const datei0 = J({ projekt: start }); const lies = (t) => { const d = JSON.parse(t); return B.lesen(d.buch, d.projekt); };
    const speichern = (q) => { if (o.falten) B.falten(q.buch, q.buch.pakete.length > o.falten); const t = J({ projekt: R.teilText(q.buch.S.p), buch: B.packen(q.buch) }); umlauf.push({ von: q.n, t }); return t; };
    const zeig = (q) => { q.live = R.klon(q.buch.S.p); };
    const ein = (q, t) => { const r = B.vereinen(q.buch, lies(t)); if (r.art === 'fremd' || r.art === 'vergleich') { o.unvereinbar = (o.unvereinbar || 0) + 1; if (r.ops && r.ops.length) B.anhaengen(q.buch, q.f, r.ops); } else q.buch = o.letzter && r.art === 'vereint' ? lies(t) : r.buch; zeig(q); };
    const paket = (q, ops, art) => { B.anhaengen(q.buch, q.f, C(ops), art ? { art } : undefined); zeig(q); };
    return {
      person: (n) => { const q = M[n] = { n, f: n + '.' + (++lfd), buch: lies(datei0), st: [] }; zeig(q); },
      tu: (n, f) => { const q = M[n], vor = q.buch.S; const vp = R.klon(q.live); f(q.live); const ops = C(R.ableiten(vp, q.live)); if (!ops.length) return; q.st.push(C(R.umkehren(vp, q.live, vor, ops))); paket(q, ops); },
      zurueck: (n) => { const q = M[n], u = q.st.pop(); if (u) paket(q, u, 'r'); },
      entscheide: (n, zz) => { const q = M[n], e = entscheidung(q.buch.S, zz); if (!e) return null; paket(q, e.ops); return e.weg; },
      senden: (n) => { const q = M[n]; if (z() < 0.4) return; const t = speichern(q); if (z() < 0.12) { q.buch = lies(t); q.f = n + '.' + (++lfd); q.st = []; zeig(q); } },
      holen: (n) => { if (!umlauf.length) return; const a = z(); ein(M[n], (a < 0.6 ? umlauf[umlauf.length - 1] : umlauf[bis(umlauf.length)]).t); },
      alle: () => { const l = Object.values(M); for (let k = 0; k < 2; k++) { const t = l.map((q) => speichern(q)); l.forEach((q) => t.forEach((x) => ein(q, x))); } },
      sicht: (n) => M[n].live, stapel: (n) => M[n].st.length, text: (n) => R.textStand(M[n].buch.S), rest: () => rest(Object.values(M)[0].buch.S)
    };
  };
  const reihe = (mach, laeufe, runden, saat, personen) => {
    const s = { laeufe: 0, ungleich: 0, eingaben: 0, imProjekt: 0, aufgehoben: 0, wissend: 0, verloren: 0, falscherOrt: 0, gemischt: 0, doppelt: 0, leereZeile: 0, arten: {}, beispiele: [] };
    for (let i = 0; i < laeufe; i++) {
      R.zufallSetzen(wuerfel(saat + i + 5e6));
      const r = lauf(mach, saat + i, runden, personen || 2 + ((saat + i) % 3)); s.laeufe++; if (!r.gleich) s.ungleich++;
      ['eingaben', 'imProjekt', 'aufgehoben', 'wissend', 'verloren', 'falscherOrt', 'gemischt', 'doppelt', 'leereZeile'].forEach((k) => { s[k] += r[k]; });
      Object.keys(r.arten).forEach((k) => { s.arten[k] = (s.arten[k] || 0) + r.arten[k]; });
      if ((r.liste.length || !r.gleich || r.gemischt || r.doppelt || r.leereZeile) && s.beispiele.length < 5) s.beispiele.push({ saat: saat + i, gleich: r.gleich, gemischt: r.gemischt, doppelt: r.doppelt, leer: r.leereZeile, liste: r.liste.slice(0, 3) });
    }
    R.zufallSetzen(null);
    return s;
  };
  return { runde, tausch, reihe, lauf, basis, entscheidung, wuerfel };
};
