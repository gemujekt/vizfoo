/* vizfoo · Regelwerk für gemeinsames Arbeiten
   Reine Rechenfunktionen ohne Oberfläche: aus zwei Ständen kleine Änderungen ableiten, Änderungen nach festen Regeln anwenden.
   Dieselbe Reihenfolge derselben Pakete ergibt überall denselben Stand; darauf bauen das Vereinen von Dateien (20c-buch.js)
   und die Runde auf. Läuft im Browser (GS.Regelwerk) und in Node (Tests).

   Grundsätze
   - Jede Änderung nennt den Wert, den die Person gesehen hat. Stimmt er noch, gilt sie.
   - Text und Zahl: Stimmt er nicht mehr, bleibt der frühere Wert, der andere wird zur zweiten Fassung (S.fass).
   - Einstellung (Farbe, Lage, Tempo, Design): Der letzte Wert gilt.
   - Entferntes liegt im Korb (S.korb) und nimmt weiter Eingaben an.
   - Eine andere Form gilt ganz oder gar nicht; jede Form trägt eine eigene Nummer.
   - Rückgängig ist die Umkehrung der eigenen Änderung und lässt stehen, was andere inzwischen geändert haben.

   Änderungen (ops), Pfade sind Listen aus Feldnamen und '#Kennung':
     ['s', pfad, wert, gesehen]              Feld setzen            ['l', pfad, gesehen]                 Feld entfernen
     ['z', zeilenpfad, spalte, wert, gesehen] Zelle setzen
     ['e', listenpfad, id, nach, eintrag, spalten]  einfügen        ['w', listenpfad, id, gesehen, zurück?]  herausnehmen
     ['v', listenpfad, id, nach]             verschieben            ['o', listenpfad, neu, gesehen]      ganze Reihenfolge
     ['u', pfad, grafik, gesehen, gesehenJeFeld]    andere Form     ['k', listenpfad, länge]             kürzen
     ['f', [], adresse, gesehen]             Fassungen entschieden  ['h', [], adresse, fassung]          Fassungen zurückholen
     ['K', [], eintrag]                      in den Korb legen
     ['x', [], korbKennung]                  aus dem Korb nehmen    ['g', pfad, grafik]                  ganze Grafik als zweite Fassung
   Eintrag 7 nennt bei Änderungen an einer Form deren Nummer. */
'use strict';

(() => {
  const Annahme = typeof GS !== 'undefined' && GS.Annahme ? GS.Annahme : require('./20a-annahme.js');
  const NUMMER = 1;                    /* Nummer des Regelwerks: ändert sich, sobald gleiche Pakete einen anderen Stand ergäben */
  const K = Symbol('kennung');         /* unsichtbare Kennung an Zeilen, Spalten, Listeneinträgen, Schritten */
  const F = Symbol('form');            /* Nummer der Form an Grafiken und Teilen */
  const FORMTEILE = new Set(['felder', 'daten', 'szene', 'schritte', 'schrittplan', 'anpassungen', 'perioden']);
  const MIT_ID = new Set(['grafiken', 'teile', 'extras', 'designs', 'bausteine']);
  const VERBOTEN = new Set(['__proto__', 'constructor', 'prototype']);
  /* bleibt außerhalb des gemeinsamen Stands: gesicherte Stände, Formatangaben */
  const AUSSEN = new Set(['versionen', 'format', 'version']);
  /* immer als ganzer Wert verglichen: Merkliste des Sprachwechsels, ihre Schlüssel sind lange Texte */
  const GANZ = new Set(['sprachMerk']);
  const istO = (x) => x !== null && typeof x === 'object';

  /* ================================================================ Kennungen */
  const ZEICHEN = '0123456789abcdefghijklmnopqrstuvwxyz';
  let zufall = null;                   /* für Tests austauschbar */
  const zufallsText = (n) => {
    let t = '';
    if (zufall) { while (t.length < n) t += ZEICHEN[Math.floor(zufall() * 36)]; return t; }
    const b = new Uint8Array(n * 2); globalThis.crypto.getRandomValues(b);
    for (let i = 0; i < b.length && t.length < n; i++) if (b[i] < 252) t += ZEICHEN[b[i] % 36];
    return t.length < n ? t + zufallsText(n - t.length) : t;
  };
  const neueKennung = () => 'k' + zufallsText(9);

  /* Streuwert mit 53 Bit: nur für Gleichheit und abgeleitete Kennungen, kein Schutz */
  const streu = (s) => {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  };

  /* Art einer Liste: 'id' (sichtbare Kennung), 'k' (unsichtbare Kennung), 'wert' (als Ganzes) */
  const artDer = (liste, name) => {
    if (name === 'schritte' || name === 'spalten' || name === 'zeilen') return 'k';
    if (MIT_ID.has(name)) return 'id';
    if (!liste.length) return 'k';
    return liste.every((x) => istO(x) && !Array.isArray(x)) ? 'k' : 'wert';
  };
  /* Namen innerhalb von felder tragen 'f:', damit ein eigenes Feld „teile“ einer Form nicht mit den Teilen einer Folie verwechselt wird */
  const nameIn = (eltern, k) => (eltern === 'felder' || String(eltern).startsWith('f:') ? 'f:' + k : k);
  const kennung = (x, art) => (art === 'id' ? x.id : x[K]);

  /* Schritte: neue Plätze bekommen eine vorhersehbare Kennung. Legen zwei Personen denselben Schritt an, treffen sich ihre Angaben */
  const schritteKennzeichnen = (alt, neu) => {
    let m = -1;
    alt.concat(neu).forEach((x) => { const q = x && /^s(\d+)$/.exec(x[K] || ''); if (q) m = Math.max(m, +q[1]); });
    neu.forEach((x) => { if (x && !x[K]) x[K] = 's' + (++m); });
  };
  /* Kennungen ergänzen. fest: aus Ort und Stelle abgeleitet statt zufällig (Dateien ohne Kennungen, in jedem Fenster gleich) */
  const kennzeichnen = (x, name, fest) => {
    if (!istO(x)) return x;
    const kenn = (ort) => (fest ? 'a' + streu(fest + '/' + ort) : neueKennung());
    if (Array.isArray(x)) {
      if (name === 'schritte') { for (let i = 0; i < x.length; i++) if (!istO(x[i])) x[i] = {}; schritteKennzeichnen([], x); }
      else if (artDer(x, name) === 'k') x.forEach((v, i) => { if (istO(v) && !v[K]) v[K] = kenn(i); });
      if (name !== 'zeilen') x.forEach((v, i) => kennzeichnen(v, '', fest && fest + '/' + (istO(v) && MIT_ID.has(name) && v.id ? v.id : i)));
      return x;
    }
    if (x.modul !== undefined && x.id !== undefined && !x[F]) x[F] = kenn('form');
    Object.keys(x).forEach((k) => kennzeichnen(x[k], nameIn(name, k), fest && fest + '/' + k));
    return x;
  };
  /* Sichtbare Kennungen von Grafiken, Teilen und Zusatzelementen eindeutig machen; vorhersehbar, damit zwei Fenster gleich entscheiden */
  const eindeutig = (p) => {
    const liste = (l, ort) => {
      if (!Array.isArray(l)) return;
      const da = new Set();
      l.forEach((x, i) => { if (!istO(x)) return; if (typeof x.id !== 'string' || !x.id || da.has(x.id) || VERBOTEN.has(x.id)) x.id = 'n' + streu(ort + '/' + i + '/' + String(x.id)); da.add(x.id); });
    };
    liste(p.grafiken, 'grafiken');
    (p.grafiken || []).forEach((g) => { liste(g.teile, g.id + '/teile'); [g].concat(g.teile || []).forEach((t) => liste(t.extras, g.id + '/' + t.id + '/extras')); });
    if (p.meta) { liste(p.meta.designs, 'designs'); }
    return p;
  };

  /* ================================================================ Werte */
  const mitZeichen = (von, nach) => { if (von[K]) nach[K] = von[K]; if (von[F]) nach[F] = von[F]; return nach; };
  const klon = (x) => {
    if (!istO(x)) return x;
    if (Array.isArray(x)) return mitZeichen(x, x.map(klon));
    const y = {};
    for (const k of Object.keys(x)) if (x[k] !== undefined) y[k] = klon(x[k]);
    return mitZeichen(x, y);
  };
  const gleich = (a, b) => {
    if (a === b) return true;
    if (!istO(a) || !istO(b) || Array.isArray(a) !== Array.isArray(b)) return a !== a && b !== b;
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => gleich(x, b[i]));
    const ka = Object.keys(a).filter((k) => a[k] !== undefined), kb = Object.keys(b).filter((k) => b[k] !== undefined);
    return ka.length === kb.length && ka.every((k) => gleich(a[k], b[k]));
  };
  /* Text mit sortierten Schlüsseln: gleiche Inhalte ergeben gleichen Text */
  const text = (x) => {
    if (!istO(x)) { const t = JSON.stringify(x === undefined ? null : x); return t === undefined ? 'null' : t; }
    if (Array.isArray(x)) return '[' + x.map(text).join(',') + ']';
    return '{' + Object.keys(x).filter((k) => x[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + text(x[k])).join(',') + '}';
  };
  /* Kurzzeichen eines gesehenen Werts: kurze Werte im Klartext, lange als Streuwert */
  const zeichen = (x) => { if (x === undefined) return '-'; const t = text(x); return t.length <= 40 ? '=' + t : '#' + streu(t); };
  /* Kennungen für Übertragung und Datei sichtbar machen und zurück */
  const packe = (x) => {
    if (!istO(x)) return x;
    if (Array.isArray(x)) return { $l: x.map(packe), k: x[K] };
    const o = {};
    Object.keys(x).forEach((k) => { if (x[k] !== undefined) o[k] = packe(x[k]); });
    return x[K] || x[F] || '$l' in o || '$o' in o ? { $o: o, k: x[K], g: x[F] } : o;
  };
  const entpacke = (x) => {
    if (!istO(x)) return x;
    if (Array.isArray(x)) return x.map(entpacke);
    if (Array.isArray(x.$l)) { const a = x.$l.map(entpacke); if (x.k) a[K] = x.k; return a; }
    const quelle = istO(x.$o) ? x.$o : x, o = {};
    Object.keys(quelle).forEach((k) => { if (!VERBOTEN.has(k)) o[k] = entpacke(quelle[k]); });
    if (istO(x.$o)) { if (x.k) o[K] = x.k; if (x.g) o[F] = x.g; }
    return o;
  };

  /* ================================================================ Ableiten */
  /* längste aufsteigende Teilfolge: was in einer umgeordneten Liste stehen bleibt */
  const bleibend = (a) => {
    const t = [], p = [], z = new Set();
    a.forEach((v, i) => { let l = 0, r = t.length; while (l < r) { const m = (l + r) >> 1; if (a[t[m]] < v) l = m + 1; else r = m; } p[i] = l ? t[l - 1] : -1; t[l] = i; });
    for (let i = t.length ? t[t.length - 1] : -1; i >= 0; i = p[i]) z.add(i);
    return z;
  };
  /* Einträge der neuen Liste denen der alten zuordnen: Kennung, sonst gleicher Inhalt, sonst gleiche Stelle */
  const zuordnen = (alt, neu, art, name) => {
    if (name === 'schritte') for (let i = 0; i < neu.length; i++) if (!istO(neu[i])) neu[i] = {};
    if (art === 'id') {
      const da = new Set();
      neu.forEach((x) => { if (!x.id || da.has(x.id)) x.id = 'g' + neueKennung(); da.add(x.id); });
      return;
    }
    const da = new Set(), offen = [];
    neu.forEach((x, i) => { if (x[K] && !da.has(x[K])) { da.add(x[K]); return; } if (x[K]) delete x[K]; offen.push(i); });
    if (!offen.length) return;
    const frei = alt.map((x, i) => i).filter((i) => !da.has(alt[i][K]));
    if (frei.length) {
      const nachInhalt = new Map();
      frei.forEach((i) => { const s = JSON.stringify(alt[i]); if (!nachInhalt.has(s)) nachInhalt.set(s, []); nachInhalt.get(s).push(i); });
      offen.forEach((i) => { const l = nachInhalt.get(JSON.stringify(neu[i])); if (l && l.length) { const j = l.shift(); neu[i][K] = alt[j][K]; da.add(alt[j][K]); } });
      if (alt.length === neu.length) offen.forEach((i) => { if (!neu[i][K] && !da.has(alt[i][K])) { neu[i][K] = alt[i][K]; da.add(alt[i][K]); } });
    }
    if (name === 'schritte') { schritteKennzeichnen(alt, neu); return; }
    offen.forEach((i) => { if (!neu[i][K]) neu[i][K] = neueKennung(); });
  };
  /* Beim Formwechsel behält eine Tabelle mit denselben Spalten ihre Kennungen */
  const tabelleUebernehmen = (a, b) => {
    const da = a.daten, db = b.daten;
    if (!da || !db || !da.spalten || !db.spalten || da === db || !gleich(da.spalten, db.spalten)) return;
    db.spalten.forEach((x, i) => { x[K] = da.spalten[i][K]; });
    const frei = new Map(), vergeben = new Set();
    da.zeilen.forEach((z) => { const t = JSON.stringify(z); if (!frei.has(t)) frei.set(t, []); frei.get(t).push(z[K]); });
    db.zeilen.forEach((z) => {
      const l = frei.get(JSON.stringify(z));
      if (l && l.length && !z[K]) z[K] = l.shift();
      if (z[K] && vergeben.has(z[K])) delete z[K];
      vergeben.add(z[K]);
    });
  };
  const vergleicheObjekt = (a, b, pfad, name, ops, dat) => {
    if (pfad.length >= 2 && a.modul !== b.modul && a.id === b.id) {
      tabelleUebernehmen(a, b);
      if (b[F] === a[F]) delete b[F];
      kennzeichnen(b, '');
      const gesehen = {};
      Object.keys(a).forEach((q) => { gesehen[q] = zeichen(a[q]); });
      ops.push(['u', pfad, packe(b), zeichen(a), gesehen]);
      return;
    }
    const aussen = (k) => (!pfad.length && AUSSEN.has(k)) || (pfad.length === 1 && pfad[0] === 'meta' && k === 'stand');
    for (const k of Object.keys(b)) {
      if (b[k] === undefined || aussen(k)) continue;
      if (a[k] === undefined) { kennzeichnen(b[k], nameIn(name, k)); ops.push(['s', pfad.concat(k), packe(b[k]), '-']); }
      else if (GANZ.has(k) && pfad[0] === 'meta') { if (!gleich(a[k], b[k])) ops.push(['s', pfad.concat(k), packe(b[k]), zeichen(a[k])]); }
      else vergleiche(a[k], b[k], pfad.concat(k), nameIn(name, k), ops, k === 'daten' ? { a: a[k], b: b[k] } : dat);
    }
    for (const k of Object.keys(a)) if (a[k] !== undefined && b[k] === undefined && !aussen(k)) ops.push(['l', pfad.concat(k), zeichen(a[k])]);
  };
  const vergleicheZeile = (a, b, pfad, ops, dat) => {
    const sa = dat && dat.a.spalten, sb = dat && dat.b.spalten;
    if (!sa || !sb || a.length !== sa.length || b.length !== sb.length) { if (!gleich(a, b)) ops.push(['s', pfad, packe(b), zeichen(a)]); return; }
    const ia = dat.ia || (dat.ia = new Map(sa.map((s, i) => [s[K], i])));
    for (let c = 0; c < sb.length; c++) {
      const j = ia.get(sb[c][K]);
      if (j === undefined) { if (b[c] !== '' && b[c] != null) ops.push(['z', pfad, sb[c][K], packe(b[c]), '=""']); }
      else if (!gleich(a[j], b[c])) ops.push(['z', pfad, sb[c][K], packe(b[c]), zeichen(a[j])]);
    }
  };
  const vergleicheListe = (a, b, pfad, name, ops, dat) => {
    const art = artDer(b, name), artA = artDer(a, name);
    if (art === 'wert' || (artA === 'wert' && a.length)) { if (!gleich(a, b)) ops.push(['s', pfad, packe(b), zeichen(a)]); return; }
    zuordnen(a, b, art, name);
    const stelle = new Map(a.map((x, i) => [kennung(x, art), i])), neu = new Set(b.map((x) => kennung(x, art)));
    a.forEach((x) => { if (!neu.has(kennung(x, art))) ops.push(['w', pfad, kennung(x, art), zeichen(x)]); });
    const bleibt = b.map((x) => stelle.get(kennung(x, art))).filter((x) => x !== undefined), fest = bleibend(bleibt), wandern = bleibt.length - fest.size;
    /* mehrere gewanderte Einträge sind eine Sortierung und gelten als Ganzes; bei Folien erst, wenn mehr als die Hälfte wandert */
    const sortiert = wandern > 1 && (name !== 'grafiken' || wandern > bleibt.length / 2);
    let n = -1, vor = null;
    b.forEach((x) => {
      const id = kennung(x, art), i = stelle.get(id);
      if (i === undefined) {
        kennzeichnen(x, '');
        const e = ['e', pfad, id, vor, packe(x)];
        if (name === 'zeilen' && dat && dat.b.spalten) e.push(dat.b.spalten.map((q) => q[K]));
        ops.push(e);
      } else {
        n++;
        if (!sortiert && !fest.has(n)) ops.push(['v', pfad, id, vor]);
        if (name === 'zeilen') vergleicheZeile(a[i], x, pfad.concat('#' + id), ops, dat);
        else vergleiche(a[i], x, pfad.concat('#' + id), '', ops);
      }
      vor = id;
    });
    if (sortiert) ops.push(['o', pfad, b.map((x) => kennung(x, art)), a.map((x) => kennung(x, art))]);
  };
  const vergleiche = (a, b, pfad, name, ops, dat) => {
    if (a === b) return;
    if (!istO(a) || !istO(b) || Array.isArray(a) !== Array.isArray(b)) { if (!(a !== a && b !== b)) { kennzeichnen(b, name); ops.push(['s', pfad, packe(b), zeichen(a)]); } return; }
    if (Array.isArray(b)) vergleicheListe(a, b, pfad, name, ops, dat);
    else vergleicheObjekt(a, b, pfad, name, ops, dat);
  };
  const finde = (o, seg) => {
    if (typeof seg === 'string' && seg[0] === '#' && Array.isArray(o)) { const id = seg.slice(1); return o.findIndex((x) => istO(x) && (x[K] === id || x.id === id)); }
    return seg;
  };
  /* innerste Grafik auf einem Pfad: {gr, tief} */
  const grafikAuf = (p, pfad) => {
    let o = p, gr = null, tief = -1;
    for (let i = 0; i < pfad.length; i++) {
      const k = finde(o, pfad[i]);
      o = o == null || k === -1 ? undefined : o[k];
      if (o === undefined) break;
      if (istO(o) && o[F] && typeof pfad[i] === 'string' && pfad[i][0] === '#') { gr = o; tief = i; }
    }
    return { gr, tief };
  };
  /* Änderungen von a nach b. Ergänzt fehlende Kennungen in b. a muss gekennzeichnet sein */
  const ableiten = (a, b) => {
    const ops = [];
    vergleiche(a, b, [], '', ops, null);
    ops.forEach((op) => {
      for (const p of [b, a]) {
        const { gr, tief } = grafikAuf(p, op[1]);
        if (!gr || !FORMTEILE.has(op[1][tief + 1])) continue;
        while (op.length < 7) op.push(null);
        op[7] = gr[F];
        break;
      }
    });
    return ops;
  };

  /* ================================================================ Anwenden */
  const gehe = (o, pfad) => {
    let daten = null;
    for (const s of pfad) {
      if (o == null || VERBOTEN.has(s)) return { o: undefined };
      const k = finde(o, s);
      if (s === 'daten') daten = o[k];
      o = k === -1 ? undefined : o[k];
    }
    return { o, daten };
  };
  /* Inhalt (zwei Fassungen) oder Einstellung (der Letzte gilt)? */
  const istInhalt = (pfad) => {
    if (pfad.includes('anpassungen') || pfad.includes('anim') || pfad.includes('interaktion')) return false;
    const l = pfad[pfad.length - 1];
    if (pfad[0] === 'meta') return l === 'titel' || l === 'abkuerzungen' || pfad[1] === 'storyline';
    return pfad.includes('felder') || pfad.includes('daten') || pfad.includes('schritte') || ['titel', 'untertitel', 'quelle', 'fussnote', 'text', 'label', 'notiz'].includes(l);
  };
  /* Stand: Projekt, Korb, zweite Fassungen, Sprachabgleich, „von jedem Fenster gesehen bis“ */
  const neuerStand = (p) => ({ p, korb: [], fass: {}, abg: {}, ges: {} });
  const jklon = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const korbKlon = (x) => { const y = { ...x, inhalt: klon(x.inhalt) }; if (x.sp) y.sp = x.sp.slice(); if (x.zellen) y.zellen = jklon(x.zellen); return y; };
  const klonStand = (S) => ({ p: klon(S.p), korb: S.korb.map(korbKlon), fass: jklon(S.fass), abg: { ...S.abg }, ges: { ...S.ges } });
  const packeStand = (S) => ({ p: packe(S.p), korb: S.korb.map((x) => ({ ...x, inhalt: packe(x.inhalt) })), fass: S.fass, abg: S.abg, ges: S.ges });
  const entpackeStand = (o) => { const S = jklon(o); return { p: entpacke(S.p), korb: S.korb.map((x) => ({ ...x, inhalt: entpacke(x.inhalt) })), fass: S.fass, abg: S.abg, ges: S.ges }; };
  const teilText = (p) => { const q = {}; Object.keys(p).forEach((k) => { if (!AUSSEN.has(k)) q[k] = p[k]; }); if (q.meta && q.meta.stand !== undefined) { q.meta = { ...q.meta }; delete q.meta.stand; } return q; };
  const textStand = (S) => { const o = packeStand({ ...S, p: teilText(S.p) }); return text(o); };
  const summe = (S) => streu(textStand(S));

  /* Paket: { ops, f: Fenster, n: Zähler, wer: Person (sonst Fenster), art: 'n' gewöhnlich, 'r' Rückgängig, 'b' Sprachwechsel }
     melde(ereignis, angaben): für Hinweise und Prüfungen. regeln=false: der Letzte gewinnt (Einarbeiten eines fertigen Ergebnisses) */
  const anwenden = (S, paket, melde, regeln = true) => {
    if (paket.f && S.ges) {
      if ((S.ges[paket.f] || 0) >= paket.n) return false;      /* schon enthalten */
      S.ges[paket.f] = paket.n;
      /* Änderungen aus einer Datei, die jemand in die Runde geholt hat: ihre Stempel gelten damit als bekannt */
      if (paket.auch && istO(paket.auch)) Object.keys(paket.auch).forEach((f) => { const n = paket.auch[f]; if (!VERBOTEN.has(f) && Number.isInteger(n) && n > (S.ges[f] || 0)) S.ges[f] = n; });
      /* überall gleich geprüft: Was hier abgelehnt wird, wirkt in keinem Fenster */
      const grund = Annahme.paket(paket);
      if (grund) { if (melde) melde('abgelehnt', { grund, wer: paket.wer || paket.f }); return false; }
    }
    const wer = paket.wer || paket.f || '', art = paket.art || 'n', m = melde || (() => {});
    if (art === 'b') S.abg = {};
    let lfd = 0;
    /* Korbkennungen hängen am Stempel des Pakets, damit sie in jeder Reihenfolge gleich heißen */
    const korbId = () => 'e' + streu((paket.f || '') + '/' + (paket.n || 0) + '/' + (paket.tiefe || '') + '/' + (++lfd));
    const inKorb = (x) => { S.korb.push(x); };
    let gesehenerWert = null, form = null;                    /* gesehener Wert und Formnummer der laufenden Änderung */
    const frisch = new Set();                                  /* Fassungen aus diesem Paket: eine Entscheidung darin räumt sie nicht weg */

    const zweite = (adr, pfad, wert, spalte) => {
      const f = S.fass[adr] || (S.fass[adr] = { pfad, spalte, form: form || undefined, l: [] });
      const neu = { wer, wert };
      f.l = f.l.filter((x) => {
        const gleicher = zeichen(x.wert) === zeichen(wert), eigen = x.wer === wer && (gleicher || zeichen(x.wert) === gesehenerWert);
        if (eigen) { neu.davor = (x.davor || []).concat(gleicher ? [] : [x.wert]); m('ersetzt', { alt: x.wert, wer, gesehen: true }); }
        return !eigen;
      });
      if (neu.davor && !neu.davor.length) delete neu.davor;
      f.l.push(neu); frisch.add(adr + ' ' + zeichen(wert));
      m('zweite', { adr, wer, wert, pfad });
    };
    const erledigt = (adr, wert) => {
      const f = S.fass[adr]; if (!f) return;
      f.l = f.l.filter((x) => zeichen(x.wert) !== zeichen(wert));
      if (!f.l.length) delete S.fass[adr];
    };
    /* Darf der neue Wert den jetzigen ersetzen? */
    const darf = (adr, jetzt, neu, gesehen, pfad, spalte, roh) => {
      gesehenerWert = gesehen;
      const zj = zeichen(jetzt);
      if (!regeln) { m('ersetzt', { alt: jetzt, wer, gesehen: zj === gesehen }); return true; }
      if (zj === gesehen || zj === zeichen(neu)) {
        m('ersetzt', { alt: jetzt, wer, gesehen: true });
        if (art === 'b') S.abg[adr] = gesehen; else if (art !== 'r') erledigt(adr, roh);
        return true;
      }
      if (art === 'b') return false;                           /* von Menschen Geschriebenes geht vor Übersetzung */
      if (art === 'n' && S.abg[adr] === gesehen) { delete S.abg[adr]; m('ersetzt', { alt: jetzt, wer, gesehen: true, automatik: true }); return true; }   /* nur die Übersetzung kam dazwischen */
      if (art === 'r') {
        /* die eigene Eingabe war nur zweite Fassung: Rückgängig geht dort einen Schritt zurück oder nimmt sie weg */
        const f = S.fass[adr], x = f && f.l.find((y) => y.wer === wer && zeichen(y.wert) === gesehen);
        if (x) {
          if (x.davor) { x.wert = x.davor.pop(); if (!x.davor.length) delete x.davor; } else f.l.splice(f.l.indexOf(x), 1);
          if (!f.l.length) delete S.fass[adr];
        }
        m('ausgelassen', { adr, wer, pfad }); return false;
      }
      if (!istInhalt(pfad)) { m('ersetzt', { alt: jetzt, wer, gesehen: false, einstellung: true, pfad }); return true; }
      zweite(adr, pfad, roh, spalte);
      return false;
    };
    /* Wohin gehört eine Änderung an einer Form? null: an die jetzige Form; {x, rest}: an die Form im Korb; {weg}: Form unbekannt */
    const ziel = (op) => {
      const pfad = op[1]; if (!form) return null;
      const { gr, tief } = grafikAuf(S.p, pfad);
      if (gr && gr[F] === form) return null;
      if (gr && pfad[tief + 1] === 'daten' && gr.daten) {
        /* dieselbe Tabelle in einer neuen Form: Zahlen gelten weiter, solange Zeile und Spalte da sind */
        const d = gr.daten, seg = pfad[tief + 3];
        const zeileDa = !seg || (Array.isArray(d.zeilen) && finde(d.zeilen, seg) >= 0) || (Array.isArray(d.spalten) && finde(d.spalten, seg) >= 0);
        const spalteDa = op[0] !== 'z' || (d.spalten || []).some((x) => x[K] === op[2]);
        const eintragPasst = op[0] !== 'e' || !op[5] || (d.spalten || []).some((x) => x[K] === op[5][0]);   /* ohne ihre Beschriftungsspalte passt eine Zeile nicht */
        if (zeileDa && spalteDa && eintragPasst) return null;
      }
      const tiefe = tief >= 0 ? tief : pfad.findIndex((q, i) => FORMTEILE.has(q) && i >= 2) - 1;
      const x = S.korb.find((y) => istO(y.inhalt) && y.inhalt[F] === form);
      if (!x) return tief >= 0 ? { weg: true } : null;
      return { x, rest: pfad.slice(tiefe + 1) };
    };
    /* Ort im Projekt, sonst im Korb: Entferntes bleibt ansprechbar */
    const wurzel = (pfad) => {
      const r = gehe(S.p, pfad);
      r.eltern = pfad.length ? gehe(S.p, pfad.slice(0, -1)).o : null;
      if (r.o !== undefined || !regeln) return r;
      for (let n = pfad.length - 1; n >= 1; n--) {
        const s = pfad[n]; if (typeof s !== 'string' || s[0] !== '#') continue;
        const x = S.korb.find((y) => y.id === s.slice(1) && text(y.pfad) === text(pfad.slice(0, n)));
        if (!x) continue;
        const q = gehe(x.inhalt, pfad.slice(n + 1)), d = gehe(S.p, pfad.slice(0, n - 1));
        return { o: q.o, daten: q.daten || (pfad[n - 1] === 'zeilen' ? d.o : null), korb: x, eltern: gehe(x.inhalt, pfad.slice(n + 1, -1)).o };
      }
      return { o: undefined };
    };

    /* ---------------------------------------------------------------- Zeile an die jetzigen Spalten anpassen */
    const zeileAnpassen = (x, spaltenDamals, d, adr, pfad, id) => {
      const jetzt = ((d && d.spalten) || []).map((q) => q[K]);
      if (!spaltenDamals || !jetzt.length) return;
      const alt = x.slice(); x.length = 0;
      jetzt.forEach((s) => { const c = spaltenDamals.indexOf(s); x.push(c < 0 || alt[c] === undefined ? '' : alt[c]); });
      spaltenDamals.forEach((s, c) => {
        if (jetzt.includes(s) || alt[c] === '' || alt[c] == null) return;
        const korb = S.korb.find((y) => y.id === s && y.zellen);
        if (korb && (korb.zellen[id] === undefined || korb.zellen[id] === '')) korb.zellen[id] = packe(alt[c]);
        else if (korb && zeichen(korb.zellen[id]) === zeichen(alt[c])) { /* liegt schon dort */ }
        else if (regeln) zweite(adr + '/#' + id + '/' + s, pfad.concat('#' + id), packe(alt[c]), s);
        else m('gekuerzt', { x: alt[c], wer });
      });
    };
    const ohneOrt = (op, adr) => {
      const [t, pfad] = op;
      if (t === 's' || t === 'z') {
        if (regeln && art === 'n') zweite(adr, pfad, t === 's' ? op[2] : op[3], t === 'z' ? op[2] : undefined);
        else m('verfehlt', { op, wer });
      } else if (t === 'e' && regeln && art !== 'r') inKorb({ pfad, id: op[2], inhalt: entpacke(op[4]), wer, sp: op[5] || undefined, spaet: true });
      else if ((t === 'u' || t === 'g') && regeln && art !== 'r') inKorb({ pfad: pfad.slice(0, -1), id: korbId(), inhalt: entpacke(op[2]), wer, fassung: true });
    };

    const TUN = {
      s: (op, r, adr) => {
        const pfad = op[1], o = r.o, s = finde(o, pfad[pfad.length - 1]);
        if (s === -1) { gesehenerWert = op[3]; ohneOrt(op, adr); return; }
        const v = entpacke(op[2]);
        if (!darf(adr, o[s], v, op[3], pfad, undefined, op[2])) return;
        if (Array.isArray(o) && o[s] && o[s][K] && istO(v) && !v[K]) v[K] = o[s][K];
        o[s] = v;
      },
      l: (op, r, adr) => {
        const pfad = op[1], o = r.o, s = pfad[pfad.length - 1];
        if (o[s] === undefined) return;
        const gesehen = zeichen(o[s]) === op[2];
        if (regeln && !gesehen && istInhalt(pfad)) { m('ausgelassen', { adr, wer, pfad }); return; }
        m('ersetzt', { alt: o[s], wer, gesehen });
        delete o[s];
      },
      k: (op, r) => { if (Array.isArray(r.o) && r.o.length > op[2]) { m('ersetzt', { alt: r.o.slice(op[2]), wer, gesehen: true }); r.o.length = op[2]; } },
      z: (op, r, adr) => {
        const pfad = op[1], o = r.o;
        if (r.korb && r.korb.sp && r.korb.inhalt === o) {       /* Zeile liegt im Korb und kennt ihre Spalten */
          let c = r.korb.sp.indexOf(op[2]);
          if (c < 0) { c = r.korb.sp.length; r.korb.sp.push(op[2]); o.push(''); }
          const v = entpacke(op[3]);
          if (darf(adr, o[c], v, op[4], pfad, op[2], op[3])) o[c] = v;
          return;
        }
        const c = ((r.daten && r.daten.spalten) || []).findIndex((s) => s[K] === op[2]);
        if (c < 0 || !Array.isArray(o)) {
          const korb = regeln && S.korb.find((y) => y.id === op[2] && y.zellen);
          if (korb) {
            const zid = pfad[pfad.length - 1].slice(1);
            if (zeichen(korb.zellen[zid]) === op[4]) { m('ersetzt', { alt: korb.zellen[zid], wer, gesehen: true }); korb.zellen[zid] = op[3]; korb.spaet = true; m('imKorb', { id: korb.id, wer }); return; }
          }
          gesehenerWert = op[4]; ohneOrt(op, adr); return;
        }
        const v = entpacke(op[3]);
        if (darf(adr, o[c], v, op[4], pfad, op[2], op[3])) o[c] = v;
      },
      w: (op, r, adr) => {
        const pfad = op[1], o = r.o, name = pfad[pfad.length - 1], i = finde(o, '#' + op[2]);
        if (i < 0) return;
        const x = o[i], geaendert = zeichen(x) !== op[3];
        if (regeln && art === 'r' && geaendert) { m('ausgelassen', { adr, wer, pfad }); return; }   /* woran andere weitergearbeitet haben, entfernt Rückgängig nicht */
        o.splice(i, 1);
        const e = { pfad, id: op[2], inhalt: x, wer, geaendert };
        if (op[4]) e.zurueck = true;                             /* eigenes Einfügen zurückgenommen: nichts, was jemand entfernt hat */
        if (name === 'zeilen') e.sp = ((r.eltern && r.eltern.spalten) || []).map((q) => q[K]);
        if (name === 'grafiken' || name === 'teile') e.nach = i > 0 ? kennung(o[i - 1], 'id') : null;
        if (name === 'spalten') {
          e.zellen = {};
          ((r.eltern && r.eltern.zeilen) || []).forEach((q) => { if (q.length > i) e.zellen[q[K]] = packe(q.splice(i, 1)[0]); });
        }
        if (regeln) inKorb(e);
        m('entfernt', { inhalt: e, wer, gesehen: !geaendert, regeln });
      },
      e: (op, r, adr) => {
        const pfad = op[1], o = r.o, name = pfad[pfad.length - 1], id = op[2];
        if (!Array.isArray(o)) return;
        if (finde(o, '#' + id) >= 0) {
          /* denselben Schritt haben beide angelegt: Angaben einzeln zusammenführen */
          if (name === 'schritte') { const v = entpacke(op[4]); Object.keys(v).forEach((q) => eine(['s', pfad.concat('#' + id, q), packe(v[q]), '-', null, null, null, op[7]])); }
          return;
        }
        const ki = regeln && name !== 'schritte' ? S.korb.findIndex((y) => y.id === id && text(y.pfad) === text(pfad)) : -1;
        const korb = ki >= 0 ? S.korb.splice(ki, 1)[0] : null, x = korb ? korb.inhalt : entpacke(op[4]);
        let j = op[3] == null ? 0 : finde(o, '#' + op[3]) + 1;
        if (op[3] != null && j === 0) j = o.length;
        o.splice(j, 0, x);
        if (name === 'spalten') {
          const zeilen = (r.eltern && r.eltern.zeilen) || [];
          if (korb && korb.zellen) {
            const da = new Set(zeilen.map((q) => q[K]));
            Object.keys(korb.zellen).forEach((zid) => {
              if (da.has(zid)) return;
              const y = S.korb.find((v) => v.id === zid && v.sp), w = korb.zellen[zid];
              if (y && !y.sp.includes(id)) { y.sp.push(id); y.inhalt.push(entpacke(w)); }
              else if (w !== '' && w != null) zweite(adr + '/#' + zid, pfad.slice(0, -1).concat('zeilen', '#' + zid), w, id);
            });
          }
          zeilen.forEach((q) => { if (q.length >= j) q.splice(j, 0, korb && korb.zellen && korb.zellen[q[K]] !== undefined ? entpacke(korb.zellen[q[K]]) : ''); });
        }
        if (name === 'zeilen') zeileAnpassen(x, korb ? korb.sp : op[5], r.eltern, adr, pfad, id);
      },
      v: (op, r) => ordnen(op, r, (o) => {
        const i = finde(o, '#' + op[2]); if (i < 0) return null;
        const neu = o.slice(), x = neu.splice(i, 1)[0];
        let j = op[3] == null ? 0 : finde(neu, '#' + op[3]) + 1;
        if (op[3] != null && j === 0) j = neu.length;
        neu.splice(j, 0, x);
        return neu;
      }),
      o: (op, r, adr) => {
        const name = op[1][op[1].length - 1], a = artDer(r.o, name) === 'id' ? 'id' : 'k';
        if (regeln && art === 'r' && op[3]) {
          const da = new Set(r.o.map((x) => kennung(x, a))), damals = new Set(op[3]);
          if (op[3].filter((x) => da.has(x)).join() !== r.o.map((x) => kennung(x, a)).filter((x) => damals.has(x)).join()) { m('ausgelassen', { adr, wer, pfad: op[1] }); return; }
        }
        ordnen(op, r, (o) => {
          const rang = new Map(op[2].map((id, i) => [id, i])), neu = o.filter((x) => rang.has(kennung(x, a))).sort((x, y) => rang.get(kennung(x, a)) - rang.get(kennung(y, a)));
          let vor = null;
          o.forEach((x) => { if (!rang.has(kennung(x, a))) neu.splice(vor ? neu.indexOf(vor) + 1 : 0, 0, x); vor = x; });   /* Unbekanntes bleibt hinter seinem Vorgänger */
          return neu;
        });
      },
      u: (op, r, adr) => {
        const pfad = op[1], liste = wurzel(pfad.slice(0, -1)).o, i = Array.isArray(liste) ? finde(liste, pfad[pfad.length - 1]) : -1;
        const eltern = pfad.slice(0, -1);
        if (i < 0) { if (regeln && art !== 'r') inKorb({ pfad: eltern, id: korbId(), inhalt: entpacke(op[2]), wer, fassung: true, von: pfad[pfad.length - 1].slice(1) }); return; }
        const x = liste[i], n = entpacke(op[2]), gesehen = zeichen(x) === op[3];
        if (regeln && !gesehen && art === 'r') { m('ausgelassen', { adr, wer, pfad }); return; }
        if (regeln && !gesehen && x.modul !== n.modul && S.korb.some((y) => y.umbau === x.id && y.nach === x.modul)) {
          inKorb({ pfad: eltern, id: korbId(), inhalt: n, wer, fassung: true, von: x.id });
          m('zweiterUmbau', { wer, id: x.id }); return;
        }
        if (regeln) {
          const e = { pfad: eltern, id: korbId(), inhalt: klon(x), wer, umbau: x.id, nach: n.modul };
          /* an der alten Form wurde gearbeitet, ohne dass der Umbau es kannte: Die Oberfläche bietet sie zum Zurückholen an */
          if (!gesehen && op[4] && [...FORMTEILE].some((q) => x[q] !== undefined && zeichen(x[q]) !== op[4][q])) e.geaendert = true;
          inKorb(e);
        }
        m('entfernt', { inhalt: x, wer, gesehen, regeln, umbau: true });
        /* was der Umbau unverändert ließ, behält den jetzigen Stand: neuer Titel und neue Zahlen gelten auch in der neuen Form */
        if (regeln && !gesehen && op[4]) Object.keys(op[4]).forEach((q) => {
          if (q !== 'modul' && q !== 'id' && !VERBOTEN.has(q) && n[q] !== undefined && zeichen(n[q]) === op[4][q] && x[q] !== undefined) n[q] = klon(x[q]);
        });
        liste[i] = n;
      },
      /* ganze Grafik einer Datei ohne gemeinsames Buch: als Fassung daneben */
      g: (op, r) => { const id = op[1][op[1].length - 1].slice(1); inKorb({ pfad: op[1].slice(0, -1), id: korbId(), inhalt: entpacke(op[2]), wer, fassung: true, von: id }); },
      f: (op) => { const f = S.fass[op[2]]; if (!f) return; const ges = new Set(op[3] || []); f.l = f.l.filter((x) => { const z = zeichen(x.wert), weg = ges.has(z) && !frisch.has(op[2] + ' ' + z); if (weg) m('ersetzt', { alt: x.wert, wer, gesehen: true }); return !weg; }); if (!f.l.length) delete S.fass[op[2]]; },
      h: (op) => { const neu = jklon(op[3]), f = S.fass[op[2]]; if (!f) { S.fass[op[2]] = neu; return; } neu.l.forEach((x) => { if (!f.l.some((y) => zeichen(y.wert) === zeichen(x.wert))) f.l.push(x); }); },
      K: (op) => { if (!S.korb.some((y) => y.id === op[2].id)) inKorb({ ...jklon(op[2]), inhalt: entpacke(op[2].inhalt) }); },
      x: (op) => { const i = S.korb.findIndex((y) => y.id === op[2]); if (i >= 0) { m('ersetzt', { alt: S.korb[i].inhalt, wer, gesehen: true, endgueltig: true }); S.korb.splice(i, 1); } }
    };
    /* neue Reihenfolge einsetzen; bei Spalten wandern die Zellen aller Zeilen mit */
    const ordnen = (op, r, rechne) => {
      const o = r.o; if (!Array.isArray(o)) return;
      const vorher = o.slice(), neu = rechne(o); if (!neu) return;
      const woher = neu.map((x) => vorher.indexOf(x));
      o.length = 0; neu.forEach((x) => o.push(x));
      if (op[1][op[1].length - 1] !== 'spalten') return;
      ((r.eltern && r.eltern.zeilen) || []).forEach((q) => { if (q.length !== vorher.length) return; const c = q.slice(); woher.forEach((v, i) => { q[i] = c[v]; }); });
    };
    const eine = (op) => {
      const [t, pfad] = op; form = op[7];
      if (!Object.prototype.hasOwnProperty.call(TUN, t) || !Array.isArray(pfad) || pfad.some((s) => VERBOTEN.has(s))) { m('abgewiesen', { op }); return; }
      if (t === 'f' || t === 'h' || t === 'x' || t === 'g' || t === 'K') { if (regeln) TUN[t](op, null); return; }
      const zi = regeln && t !== 'u' ? ziel(op) : null;
      const adr = (zi ? op[7] + ':' : '') + pfad.join('/') + (t === 'z' ? '/' + op[2] : '');
      if (zi && zi.weg) { gesehenerWert = op[t === 's' ? 3 : 4]; if (t === 's' || t === 'z' || t === 'e') ohneOrt(op, adr); return; }
      if (zi) {
        /* die Änderung galt einer Form, die jetzt im Korb liegt: dort anwenden */
        const U = { p: { x: zi.x.inhalt }, korb: S.korb, fass: S.fass, abg: S.abg }, o2 = op.slice(0, 7);
        o2[1] = ['x'].concat(zi.rest);
        anwenden(U, { ops: [o2], wer, art, f: undefined, n: paket.n, tiefe: (paket.tiefe || '') + (paket.f || '') + '.' + (++lfd) }, m, regeln);
        zi.x.spaet = true; m('imKorb', { id: zi.x.id, wer });
        return;
      }
      const r = wurzel(t === 's' || t === 'l' ? pfad.slice(0, -1) : t === 'u' ? pfad.slice(0, -1) : pfad);
      if (r.o === undefined || r.o === null) { gesehenerWert = op[t === 's' ? 3 : 4]; ohneOrt(op, adr); return; }
      if (r.korb && (t === 's' || t === 'z')) { r.korb.spaet = true; m('imKorb', { id: r.korb.id, wer }); }
      TUN[t](op, r, adr);
    };
    paket.ops.forEach(eine);
    return true;
  };

  /* Wo eine zweite Fassung jetzt steht: { o, s, jetzt }; null, wenn es den Ort oder die Form nicht mehr gibt */
  const fassungsOrt = (S, adr) => {
    const f = S.fass[adr]; if (!f) return null;
    if (f.form) { const { gr } = grafikAuf(S.p, f.pfad); if (!gr || gr[F] !== f.form) return null; }
    const zelle = f.spalte !== undefined, r = gehe(S.p, zelle ? f.pfad : f.pfad.slice(0, -1));
    if (r.o == null || (zelle && (!Array.isArray(r.o) || !r.daten))) return null;
    const s = zelle ? r.daten.spalten.findIndex((x) => x[K] === f.spalte) : finde(r.o, f.pfad[f.pfad.length - 1]);
    return s === -1 ? null : { o: r.o, s, jetzt: r.o[s] };
  };
  /* Änderungen, die eine Entscheidung ausdrücken. i: Nummer der gewählten Fassung, -1 = die geltende bleibt */
  const entscheiden = (S, adr, i) => {
    const f = S.fass[adr]; if (!f) return [];
    const ops = [], ort = fassungsOrt(S, adr);
    if (i >= 0 && ort) {
      const w = jklon(f.l[i].wert), op = f.spalte !== undefined ? ['z', f.pfad, f.spalte, w, zeichen(ort.jetzt)] : ['s', f.pfad, w, zeichen(ort.jetzt)];
      if (f.form) { while (op.length < 7) op.push(null); op[7] = f.form; }
      ops.push(op);
    }
    ops.push(['f', [], adr, f.l.map((x) => zeichen(x.wert))]);
    return ops;
  };

  /* Umkehrung eines Pakets: vom neuen Stand zurück zum alten. Entscheidungen über Fassungen werden mit zurückgenommen */
  const umkehren = (vorP, nachP, vorS, ops) => {
    const zurueck = ableiten(klon(nachP), vorP);
    (ops || []).forEach((op) => { if (op[0] === 'f' && vorS && vorS.fass[op[2]]) zurueck.push(['h', [], op[2], jklon(vorS.fass[op[2]])]); });
    return zurueck;
  };

  const R = { NUMMER, Annahme, K, F, VERBOTEN, AUSSEN, MIT_ID, FORMTEILE, istO, klon, gleich, text, zeichen, streu, packe, entpacke, kennzeichnen, eindeutig, neueKennung, zufallsText,
    ableiten, anwenden, umkehren, neuerStand, klonStand, packeStand, entpackeStand, textStand, summe, teilText, finde, gehe, istInhalt, grafikAuf, fassungsOrt, entscheiden, artDer, jklon,
    zufallSetzen: (f) => { zufall = f; } };
  if (typeof GS !== 'undefined') GS.Regelwerk = R;
  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})();
