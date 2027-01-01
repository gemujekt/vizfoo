/* vizfoo · Buch der Änderungen
   Eine Datei trägt neben dem Projekt ein Buch: einen Ausgangsstand und die Pakete seither. Jedes Paket hat einen Stempel (Fenster, Zähler)
   und eine logische Uhr. Zwei Dateien vereinen heißt: Pakete zusammenlegen, nach Uhr und Fenster ordnen, vom Ausgangsstand aus nachspielen.
   Die Ordnung ist überall gleich, also ist es auch das Ergebnis. „Von jedem Fenster gesehen bis“ (ges) sagt, was ein Stand schon enthält.

   Buch: { id, basis, pakete, S, uhr }     basis und S sind Stände des Regelwerks (S = basis + pakete)
   Paket: { f, n, u, art?, wer?, ops } */
'use strict';

(() => {
  const R = typeof GS !== 'undefined' && GS.Regelwerk ? GS.Regelwerk : require('./20b-regelwerk.js');
  const FORMAT = 1;
  const B = {
    /* ab hier wird die ältere Hälfte der Pakete in den Ausgangsstand gefaltet */
    MAX_PAKETE: 4000, MAX_ZEICHEN: 2000000
  };
  const neueId = () => 'p' + R.zufallsText(15);
  B.neueId = neueId;
  B.neuesFenster = () => 'f' + R.zufallsText(9);

  const kleiner = (a, b) => a.u - b.u || (a.f < b.f ? -1 : a.f > b.f ? 1 : a.n - b.n);
  /* enthält das Wissen a alles aus b? */
  const deckt = (a, b) => Object.keys(b).every((f) => (a[f] || 0) >= b[f]);
  const menge = (g) => Object.keys(g).reduce((s, f) => s + g[f], 0);
  const spiele = (basis, pakete, melde) => { const S = R.klonStand(basis); pakete.forEach((p) => R.anwenden(S, p, melde)); return S; };

  /* Projekt vorbereiten: eindeutige Kennungen; Dateien ohne Kennungen bekommen abgeleitete, in jedem Fenster dieselben */
  const vorbereiten = (projekt) => R.kennzeichnen(R.eindeutig(projekt), '', 'vizfoo');
  const nurInhalt = (p) => R.klon(R.teilText(p));

  const wissen = (g) => (g && typeof g === 'object' && Object.keys(g).every((f) => !R.VERBOTEN.has(f) && Number.isInteger(g[f]) && g[f] >= 0) ? { ...g } : undefined);

  /* neues Buch für ein Projekt. ohne id: aus dem Inhalt abgeleitet (Datei ohne Buch) */
  B.neu = (projekt, id) => {
    vorbereiten(projekt);
    const basis = R.neuerStand(nurInhalt(projekt));
    return { id: id || 'a' + R.streu(R.text(basis.p)), basis, pakete: [], S: R.klonStand(basis), uhr: 0 };
  };
  B.ausStand = (S, id) => ({ id: id || neueId(), basis: R.klonStand(S), pakete: [], S: R.klonStand(S), uhr: 0 });

  /* eigenes Paket anhängen und anwenden */
  B.anhaengen = (buch, fenster, ops, o) => {
    const n = (buch.S.ges[fenster] || 0) + 1, p = Object.assign({ f: fenster, n, u: ++buch.uhr }, o || {}, { ops });
    buch.pakete.push(p);
    R.anwenden(buch.S, p, o && o.melde);
    delete p.melde;
    return p;
  };

  B.falten = (buch, erzwingen) => {
    const zuViele = buch.pakete.length > B.MAX_PAKETE || (buch.pakete.length > 200 && buch.pakete.length % 50 === 0 && JSON.stringify(buch.pakete).length > B.MAX_ZEICHEN);
    if (!zuViele && !erzwingen) return buch;
    const h = erzwingen === 'alles' ? buch.pakete.length : Math.ceil(buch.pakete.length / 2);
    buch.pakete.slice(0, h).forEach((p) => R.anwenden(buch.basis, p));
    buch.pakete = buch.pakete.slice(h);
    return buch;
  };

  /* ---------------------------------------------------------------- Datei-Feld */
  B.packen = (buch) => ({ v: FORMAT, regelwerk: R.NUMMER, id: buch.id, uhr: buch.uhr, ueb: buch.ueb, vor: buch.vor, basis: R.packeStand(buch.basis), pakete: buch.pakete, summe: R.streu(R.text(R.teilText(buch.S.p))) });
  /* Buch einer Datei lesen. Ohne Feld: neues, abgeleitetes Buch. Weicht das Projekt vom Buch ab (von Hand oder durch ein Werkzeug
     geändert), zählt das Projekt: Der Unterschied wird als eigenes Paket nachgetragen */
  B.lesen = (feld, projekt) => {
    if (!feld || typeof feld !== 'object' || !feld.basis) return Object.assign(B.neu(projekt), { herkunft: 'ohne' });
    if (feld.v > FORMAT || feld.regelwerk > R.NUMMER) return { neuer: true, id: feld.id };
    if (feld.v !== FORMAT || typeof feld.id !== 'string' || !Array.isArray(feld.pakete)) return Object.assign(B.neu(projekt), { herkunft: 'defekt' });
    if (R.Annahme.stand(feld.basis) || !feld.pakete.every((p) => p && typeof p.f === 'string' && Number.isInteger(p.n) && Number.isInteger(p.u))) return Object.assign(B.neu(projekt), { herkunft: 'defekt' });
    let buch;
    try {
      const basis = R.entpackeStand(feld.basis), pakete = R.jklon(feld.pakete).sort(kleiner);
      buch = { id: feld.id, basis, pakete, S: spiele(basis, pakete), uhr: pakete.reduce((m, p) => Math.max(m, p.u), +feld.uhr || 0), ueb: typeof feld.ueb === 'string' ? feld.ueb : undefined, vor: wissen(feld.vor) };
    } catch (e) { return Object.assign(B.neu(projekt), { herkunft: 'defekt' }); }
    if (projekt) {
      const soll = R.teilText(projekt);
      if (R.text(soll) !== R.text(R.teilText(buch.S.p))) {
        const ziel = R.klon(soll);
        R.eindeutig(ziel);
        const ops = R.jklon(R.ableiten(buch.S.p, ziel));
        /* Kennung aus dem Inhalt: zwei Fenster, die dieselbe geänderte Datei öffnen, tragen dasselbe Paket nach */
        if (ops.length) B.anhaengen(buch, 'v' + R.streu(R.text(soll)), nachtragFest(ops, R.streu(R.text(soll))));
        buch.herkunft = 'nachgetragen';
        /* ließ sich der Unterschied nicht als Änderung ausdrücken, gilt das Projekt; das Buch beginnt neu */
        if (R.text(R.teilText(buch.S.p)) !== R.text(soll)) return Object.assign(B.neu(projekt, feld.id), { herkunft: 'neu' });
      }
    }
    return buch;
  };
  /* zufällige neue Kennungen eines Nachtrags durch abgeleitete ersetzen */
  const nachtragFest = (ops, salz) => {
    const neu = new Map();
    const t = JSON.stringify(ops);
    (t.match(/"(?:g?k[0-9a-z]{9})"/g) || []).forEach((q) => { if (!neu.has(q)) neu.set(q, neu.size); });
    const alt = new Set();
    ops.forEach((op) => { if (op[0] === 'w') alt.add('"' + op[2] + '"'); if (op[0] === 'o') op[3].forEach((x) => alt.add('"' + x + '"')); if (op[0] !== 'e' && op[0] !== 's' && op[0] !== 'u') op[1].forEach((x) => { if (x[0] === '#') alt.add('"' + x.slice(1) + '"'); }); if (op[0] === 'z') alt.add('"' + op[2] + '"'); });
    ops.forEach((op) => { if (op[0] === 'e') alt.delete('"' + op[2] + '"'); });
    return JSON.parse(t.replace(/"(?:g?k[0-9a-z]{9})"/g, (q) => (alt.has(q) || !erstNeu(ops, q) ? q : '"n' + R.streu(salz + '/' + neu.get(q)) + '"')));
  };
  /* kommt die Kennung zuerst in einem eingefügten Eintrag oder gesetzten Wert vor? */
  const erstNeu = (ops, q) => {
    const id = q.slice(1, -1);
    for (const op of ops) {
      if (op[0] === 'e' && (op[2] === id || JSON.stringify(op[4]).includes(q))) return true;
      if ((op[0] === 's' || op[0] === 'u') && JSON.stringify(op[2]).includes(q)) return true;
      if (JSON.stringify(op).includes(q)) return false;
    }
    return false;
  };

  /* ---------------------------------------------------------------- Vereinen */
  /* Was man kennen muss, damit Pakete auf einen Ausgangsstand passen: bei einer internen Runde das Wissen der Datei, aus der sie entstand.
     So passt ihr Ergebnis auch auf eine Datei, die vor der Runde zuletzt gespeichert wurde */
  const noetig = (buch) => buch.vor || buch.basis.ges;
  const gesamt = (buch) => { const g = { ...buch.S.ges }; return g; };
  const verwandt = (a, b) => { const ids = new Set((a.S.p.grafiken || []).map((g) => g.id)); return (b.S.p.grafiken || []).some((g) => ids.has(g.id)); };
  /* mein Buch und das einer anderen Datei. Ergebnis { art, buch }:
     'gleich' nichts Neues · 'vereint' · 'vergleich' ohne gemeinsamen Ausgangsstand, alles Abweichende steht daneben · 'fremd' andere Präsentation */
  B.vereinen = (mein, ander, melde) => {
    if (mein.id === ander.id) {
      const gm = gesamt(mein), ga = gesamt(ander), /* der Ausgangsstand einer bereinigten Kopie enthält Inhalte, deren Pakete er nicht nennt: nur unter Kopien derselben Übergabe brauchbar */
        fremdeKopie = mein.ueb !== ander.ueb, kannMein = deckt(gm, noetig(ander)) && !(fremdeKopie && mein.ueb), kannAnder = deckt(ga, noetig(mein)) && !(fremdeKopie && ander.ueb);
      if (deckt(gm, ga) && deckt(gm, ander.basis.ges)) return { art: 'gleich', buch: mein };
      if (kannMein || kannAnder) {
        let quelle = kannMein ? mein : ander;
        if (kannMein && kannAnder) {
          const d = menge(ander.basis.ges) - menge(mein.basis.ges);
          if (d > 0 || (d === 0 && R.summe(ander.basis) < R.summe(mein.basis))) quelle = ander;
        }
        const basis = R.klonStand(quelle.basis), da = new Set(), pakete = [];
        mein.pakete.concat(ander.pakete).forEach((p) => { const k = p.f + '/' + p.n; if (da.has(k) || (basis.ges[p.f] || 0) >= p.n) return; da.add(k); pakete.push(p); });
        pakete.sort(kleiner);
        /* Ergebnis einer Runde: ein jüngeres ersetzt das ältere derselben Runde */
        const jung = {}; pakete.forEach((p) => { if (p.runde) jung[p.f] = Math.max(jung[p.f] || 0, p.n); });
        for (let i = pakete.length - 1; i >= 0; i--) if (pakete[i].runde && pakete[i].n < jung[pakete[i].f]) pakete.splice(i, 1);
        return { art: 'vereint', buch: { id: mein.id, basis, pakete, S: spiele(basis, pakete, melde), uhr: Math.max(mein.uhr, ander.uhr), ueb: quelle.ueb, vor: quelle.vor } };
      }
    }
    if (mein.id !== ander.id && !verwandt(mein, ander)) return { art: 'fremd', buch: mein };
    return { art: 'vergleich', buch: mein, ops: B.vergleichsOps(mein, ander) };
  };
  /* Abweichungen ohne gemeinsames Buch: neue Folien kommen dazu, abweichende stehen als Fassung daneben, Fehlendes gilt nie als gelöscht */
  B.vergleichsOps = (mein, ander) => {
    const ops = [], pm = mein.S.p, pa = ander.S.p, da = new Map((pm.grafiken || []).map((g) => [g.id, g]));
    const inhalt = (g) => R.text(ohneFehlendes(g));
    let vor = null;
    (pa.grafiken || []).forEach((g) => {
      const x = da.get(g.id);
      if (!x) ops.push(['e', ['grafiken'], g.id, vor, R.packe(g)]);
      else if (inhalt(x) !== inhalt(g) && !mein.S.korb.some((k) => k.von === g.id && inhalt(k.inhalt) === inhalt(g))) ops.push(['g', ['grafiken', '#' + g.id], R.packe(notizenBehalten(x, g))]);
      vor = g.id;
    });
    if (pa.meta && pm.meta && pa.meta.titel && pa.meta.titel !== pm.meta.titel) ops.push(['s', ['meta', 'titel'], pa.meta.titel, '?']);
    /* was dort entfernt wurde oder offen war, bleibt auch hier erreichbar */
    const korb = new Set(mein.S.korb.map((k) => k.id)), hier = new Set((pm.grafiken || []).map((g) => g.id));
    ander.S.korb.forEach((k) => { if (!korb.has(k.id) && !hier.has(k.id)) ops.push(['K', [], { ...k, inhalt: R.packe(k.inhalt) }]); });
    Object.keys(ander.S.fass).forEach((a) => { const f = ander.S.fass[a], x = mein.S.fass[a]; if (!x || f.l.some((v) => !x.l.some((w) => R.zeichen(w.wert) === R.zeichen(v.wert)))) ops.push(['h', [], a, f]); });
    return R.jklon(ops);
  };
  /* Empfängerfassungen enthalten keine Notizen: Ihr Fehlen ist keine Abweichung, und Vorhandenes bleibt */
  const ohneFehlendes = (g) => { const x = R.klon(g); [x].concat(x.teile || []).forEach((t) => { delete t.notizen; delete t.notiz; (t.schritte || []).forEach((s) => { if (R.istO(s)) delete s.notiz; }); }); return x; };
  const notizenBehalten = (mein, g) => {
    const x = R.klon(g);
    ['notizen', 'notiz'].forEach((k) => { if (x[k] === undefined && mein[k] !== undefined) x[k] = mein[k]; });
    (x.schritte || []).forEach((s, i) => { const m = (mein.schritte || [])[i]; if (R.istO(s) && R.istO(m) && s.notiz === undefined && m.notiz !== undefined) s.notiz = m.notiz; });
    return x;
  };

  /* ---------------------------------------------------------------- Bereinigte Kopie
     Neues Buch ohne Vorgeschichte, Entferntes und zweite Fassungen. Beide Bücher tragen dieselbe Übergabemarke; kommt die Kopie bearbeitet
     zurück, passen ihre Pakete auf das eigene Buch. bereinige(p) entfernt, was nicht mitgegeben werden soll */
  B.uebergeben = (buch, bereinige) => {
    const marke = 'u' + R.zufallsText(12);
    B.anhaengen(buch, marke, []);
    const p = R.klon(buch.S.p); if (bereinige) bereinige(p);
    const basis = R.neuerStand(p); basis.ges = { [marke]: 1 };
    return { id: buch.id, basis, pakete: [], S: R.klonStand(basis), uhr: buch.uhr, ueb: marke };
  };

  /* Buch aus einer Runde: ihr Ausgangsstand und ein einziges Paket mit allem, was sich seither geändert hat.
     start: Projekt am Anfang der Runde, ueb: ihre Übergabemarke, nr: Nummer des letzten Pakets der Runde, uhr: Uhr am Anfang */
  B.ausRunde = ({ id, ueb, vor, start, uhr, nr, S }) => {
    const basis = R.neuerStand(R.klon(start)); basis.ges = { [ueb]: 1 };
    const buch = { id, basis, pakete: [], S: R.klonStand(basis), uhr: uhr || 0, ueb, vor: wissen(vor) };
    const ops = R.jklon(R.ableiten(R.klon(start), R.klon(S.p)));
    const da = new Set((S.p.grafiken || []).map((g) => g.id));
    S.korb.forEach((k) => { if (!da.has(k.id) && !ops.some((op) => op[0] === 'w' && op[2] === k.id)) ops.push(['K', [], { ...k, inhalt: R.packe(k.inhalt) }]); });
    Object.keys(S.fass).forEach((a) => ops.push(['h', [], a, R.jklon(S.fass[a])]));
    if (ops.length) {
      const p = { f: 'r' + ueb, n: Math.max(1, nr || 1), u: ++buch.uhr, runde: true, ops, auch: { ...S.ges } };
      buch.pakete.push(p); R.anwenden(buch.S, p);
    }
    return buch;
  };
  /* Pakete einer Datei, die einer Runde fehlen (Rückweg in die laufende Runde) */
  B.fuerRunde = (buch, S) => {
    const l = buch.pakete.filter((p) => !p.runde && (S.ges[p.f] || 0) < p.n), auch = {};
    l.forEach((p) => { auch[p.f] = Math.max(auch[p.f] || 0, p.n); });
    return { ops: [].concat(...l.map((p) => p.ops)), auch, anzahl: l.length };
  };

  Object.assign(B, { kleiner, deckt, spiele, vorbereiten });
  if (typeof GS !== 'undefined') GS.Buch = B;
  if (typeof module !== 'undefined' && module.exports) module.exports = B;
})();
