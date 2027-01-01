/* vizfoo · Anschluss der Anwendung an Regelwerk und Buch
   Jede Änderung an A.p wird hier als Paket abgeleitet: ins Buch der Datei oder, während einer Runde, an die Verbindung.
   Rückgängig ist die Umkehrung der eigenen Änderungen. Fremde Änderungen werden in die vorhandenen Objekte eingearbeitet, und nie in eine
   Grafik, an der gerade jemand schreibt oder zieht: Solange bleibt sie stehen, danach werden beide Seiten nach den Regeln zusammengeführt.
   Ruht die Schreibmarke nur noch in einem Feld, bleibt allein dieses Feld stehen, alles andere kommt an. */
'use strict';

(() => {
  const A = GS.App, R = GS.Regelwerk, B = GS.Buch;
  const N = GS.Anschluss = {};
  const tr = (s, p) => GS.t(s, p);
  N.fenster = B.neuesFenster();
  N.PAUSE = 1200;                 /* ms Schreibpause, nach der eine Eingabe hinausgeht */
  N.RUHE = 1500;                  /* ms nach der letzten Taste, ab denen Fremdes neben dem Feld ankommen darf */
  let letzteTaste = 0, getippt = null, setztZusammen = false;
  let eigene = [], versucht = -1; /* Orte, die seit dem Betreten des Felds von hier geändert wurden; zuletzt geprüfter fremder Stand */
  const ganz = (op) => (op[0] === 'z' ? op[1].concat(op[2]) : 'ewv'.includes(op[0]) ? op[1].concat('#' + op[2]) : op[1]);
  N.fremdZahl = 0;                /* zählt eingearbeitete fremde Stände; ab dann gilt Rückgängig über Umkehrungen statt über Schnappschüsse */
  N.runde = null;                 /* {fest, offen, senden(paket)} während einer Runde */
  N.horcher = [];                 /* Rückrufe nach jeder Änderung des gemeinsamen Stands (Fassungen, Entferntes) */
  N.melden = () => N.horcher.forEach((f) => { try { f(); } catch (e) { console.warn(e); } });

  /* ================================================================ Stand */
  /* Stand, wie er allen gemeinsam ist, samt eigener offener Änderungen */
  N.S = () => (N.runde ? N.runde.S : A.buch.S);
  /* Was dieses Fenster zuletzt gesehen hat: A.p ohne die noch nicht abgegebenen eigenen Änderungen. Solange eine Grafik gehalten wird,
     hinkt es dem gemeinsamen Stand hinterher; eigene Änderungen nennen deshalb immer die Werte von hier */
  N.schatten = null;
  const merke = () => { N.schatten = R.klon(R.teilText(A.p)); };
  /* Kennungen und Reihenfolge der Felder von A.p bleiben; gesicherte Stände und Formatangaben kommen aus der Datei */
  const aussen = (von) => { const o = {}; R.AUSSEN.forEach((k) => { if (von[k] !== undefined) o[k] = von[k]; }); return o; };
  const pAus = (S, alt) => {
    const p = Object.assign(R.klon(S.p), aussen(alt || {}));
    if (!Array.isArray(p.versionen)) p.versionen = [];
    if (alt && alt.meta && alt.meta.stand !== undefined && p.meta) p.meta.stand = alt.meta.stand;
    return p;
  };
  /* Projekt mit neuem oder gelesenem Buch öffnen */
  N.oeffnen = (projekt, feld) => {
    let buch = B.lesen(feld, projekt);
    N.neuereFassung = !!buch.neuer;
    if (buch.neuer) buch = B.neu(projekt, buch.id);
    A.buch = buch;
    A.p = pAus(buch.S, projekt);
    merke();
    N.fremdZahl = 0; A.undoS = []; A.redoS = [];
    return A.p;
  };
  /* A.p aus einem gemeinsamen Stand (Beitritt zu einer Runde) */
  N.ausStand = (S) => { const p = pAus(S, { format: GS.FORMAT, version: 1, versionen: [] }); N.schatten = R.klon(R.teilText(p)); return p; };
  /* A.buch wurde ersetzt: A.p nachführen */
  N.uebernehmen = () => { N.fremdZahl++; A.p = pAus(A.buch.S, A.p); merke(); };
  /* Neues Projekt an derselben Stelle (Option neuesProjekt in A.commit): Es bekommt ein eigenes Buch mit neuer Kennung und vergisst die
     Datei, sonst gälte beim nächsten Vereinen alles Alte als gelöscht. merken und setzen erlauben Rückgängig, beides zurückzustellen */
  N.projektMerken = () => ({ buch: A.buch, datei: GS.Datei ? GS.Datei.merken() : null });
  N.projektSetzen = (x) => { A.buch = x.buch; if (GS.Datei) GS.Datei.setzen(x.datei); };
  N.neuesBuch = (buch) => {
    if (buch) { A.buch = buch; A.p = pAus(buch.S, A.p); }
    else { R.kennzeichnen(R.eindeutig(A.p), ''); A.buch = B.ausStand(R.neuerStand(R.klon(R.teilText(A.p)))); }
    merke();
    if (GS.Datei) GS.Datei.setzen(null);
    N.neuereFassung = false; N.melden();
  };
  /* Änderungen von einem Stand zurück zum früheren, samt Fassungen und Korb. Was erst danach in den Korb kam, verschwindet wieder;
     Entferntes legt oder holt schon die Umkehrung am Projekt selbst */
  N.umkehrung = (vor, nach) => {
    const ops = R.ableiten(R.klon(nach.p), R.klon(vor.p));
    const hat = (S, a, x) => !!S.fass[a] && S.fass[a].l.some((y) => y.wer === x.wer && R.zeichen(y.wert) === R.zeichen(x.wert));
    Object.keys(nach.fass).forEach((a) => { const weg = nach.fass[a].l.filter((x) => !hat(vor, a, x)); if (weg.length) ops.push(['f', [], a, weg.map((x) => R.zeichen(x.wert))]); });
    Object.keys(vor.fass).forEach((a) => { const l = vor.fass[a].l.filter((x) => !hat(nach, a, x)); if (l.length) ops.push(['h', [], a, { ...vor.fass[a], l }]); });
    const da = new Set(vor.korb.map((k) => k.id)), noch = new Set(nach.korb.map((k) => k.id));
    nach.korb.forEach((k) => { if (!da.has(k.id)) ops.push(['x', [], k.id]); });
    /* Zurückgeholtes legt die Umkehrung wieder weg; der Eintrag soll danach derselbe sein wie vorher */
    vor.korb.forEach((k) => { if (!noch.has(k.id)) ops.push(['x', [], k.id], ['K', [], { ...k, inhalt: R.packe(k.inhalt) }]); });
    return R.jklon(ops);
  };

  /* ================================================================ Eigene Änderungen */
  /* Unterschied zwischen gemeinsamem Stand und A.p als Paket hinausgeben. eintrag: Rückgängig-Eintrag, der die Umkehrung bekommt */
  N.abgeben = (eintrag, art) => {
    clearTimeout(N._t); N._t = null;
    if (!A.buch || !A.p || !N.schatten) return null;
    const ops = R.jklon(R.ableiten(N.schatten, A.p));
    if (!ops.length) return null;
    if (eintrag) eintrag.ops = R.jklon(R.umkehren(N.schatten, A.p, N.S(), ops)).concat(eintrag.ops || []);
    merke();
    if (getippt && getippt === document.activeElement) ops.forEach((op) => eigene.push(ganz(op)));
    return N.paket(ops, art);
  };
  /* fertige Änderungen (Entscheidung, Zurückholen, Rückgängig) anwenden und A.p nachführen */
  N.paket = (ops, art, auch) => {
    const zusatz = Object.assign(art ? { art } : {}, auch ? { auch } : {});
    let p;
    const grund = GS.Annahme.paket({ ops, ...zusatz });
    if (grund) console.warn('Änderung außerhalb der Regeln: ' + grund, ops);
    if (N.runde) p = N.runde.eigenes({ ops, ...zusatz });
    else { p = B.anhaengen(A.buch, N.fenster, ops, zusatz); B.falten(A.buch); }
    N.melden();
    return p;
  };
  /* Rückgabe: die an A.p nachgeführten Änderungen, zum Zeichnen mit N.zeichnen */
  N.handeln = (ops, o) => {
    N.abgeben(A.undoS[A.undoS.length - 1]);
    const vorS = R.klonStand(N.S()), eintrag = { cur: A.cur, zeit: Date.now(), ops: [] };
    N.paket(R.jklon(ops), o && o.art, o && o.auch);
    const z = N.nachfuehren();
    if (!(o && o.art === 'r')) { eintrag.ops = N.umkehrung(vorS, N.S()); eintrag.eigen = !(o && o.auch); A.undoS.push(eintrag); A.redoS = []; }
    A.setDirty(true); N.melden();
    return z;
  };
  /* A.p auf den gemeinsamen Stand bringen, in den vorhandenen Objekten. Eingearbeitet wird der Unterschied zu dem, was dieses Fenster
     zuletzt gesehen hat; noch nicht abgegebene eigene Eingaben bleiben stehen. halten: Kennung einer Grafik, die unberührt bleibt, '*' = alles */
  const leer = (p) => ({ p, korb: [], fass: {}, abg: {} });
  /* frei (nur mit halten): Prüfung aus N.ruhend, welche Änderungen an der gehaltenen Grafik trotzdem ankommen dürfen */
  N.nachfuehren = (halten, frei) => {
    if (halten === '*') return [];
    const soll = N.S().p, f = document.activeElement, titel = !!(N._t && f && f.closest && f.closest('.tb'));
    const alle = R.jklon(R.ableiten(N.schatten, R.klon(soll))), darf = frei ? frei(alle) : null;
    const ops = alle.filter((op) => {
      if (titel && op[1][0] === 'meta' && op[1][1] === 'titel') { N.rest = true; return false; }
      if (!(halten && op[1][0] === 'grafiken' && (op[1][1] === '#' + halten || (op[0] === 'w' && op[1].length === 1 && op[2] === halten)))) return true;
      if (darf && darf(op)) return true;
      if (darf) N.rest = true;
      return false;
    });
    if (!ops.length) return ops;
    N._marke = N.fokusMerken();                            /* vor der Änderung: Danach zählt dieselbe Zeile anders */
    R.anwenden(leer(A.p), { ops }, null, false);
    R.anwenden(leer(N.schatten), { ops: R.jklon(ops) }, null, false);
    /* Sicherheitsnetz: ohne offene Eingabe muss danach alles gleich sein */
    if (!halten && !titel && !N._t && R.text(R.teilText(A.p)) !== R.text(R.teilText(soll))) { A.p = pAus(N.S(), A.p); merke(); }
    return ops;
  };

  /* ================================================================ Rückgängig und Wiederholen
     Eintrag: { s, cur, gruppe, zeit, ui, ops, fremd, ver }. s ist der Schnappschuss davor; er gilt, solange nichts Fremdes dazukam. */
  const MAX = 100;
  const schnappschuss = () => JSON.stringify(R.packe(A.p));
  const tippt = (o) => { const f = document.activeElement; return !!(o.gruppe && f && /^(INPUT|TEXTAREA)$/.test(f.tagName)); };
  A.undoS = []; A.redoS = [];
  A.commit = (fn, o) => {
    o = o || {};
    const now = Date.now(), last = A.undoS[A.undoS.length - 1];
    let eintrag = last;
    if (!(o.gruppe && last && last.gruppe === o.gruppe && now - last.zeit < 1500)) {
      N.abgeben(last);                                    /* Rest der vorigen Eingabe */
      eintrag = { s: schnappschuss(), cur: A.cur, gruppe: o.gruppe, zeit: now, ui: o.ui, ops: [], fremd: N.fremdZahl, ver: (A.p.versionen || []).slice() };
      A.undoS.push(eintrag);
      if (A.undoS.length > MAX) A.undoS.shift();
      if (A.toastWeg) A.toastWeg();
    } else last.zeit = now;
    A.redoS = [];
    const art = o.ui && o.ui.von !== o.ui.nach ? 'b' : undefined, vorher = o.neuesProjekt && !N.runde ? N.projektMerken() : null;
    fn();
    if (vorher) { eintrag.wechsel = vorher; N.neuesBuch(o.buch); }
    if (tippt(o)) { clearTimeout(N._t); N._t = setTimeout(() => { N.abgeben(eintrag); N.nachholen(); }, N.PAUSE); }
    else N.abgeben(eintrag, art);
    A.setDirty(true);
    A.aktualisieren(o.was || 'grafik', o);
  };
  /* Wer ein Feld verlässt, beginnt danach einen neuen Rückgängig-Schritt, auch wenn es schnell geht */
  document.addEventListener('focusout', (e) => { const l = A.undoS[A.undoS.length - 1]; if (l && l.gruppe && e.target.closest && e.target.closest('.inspektor')) l.gruppe = null; }, true);
  /* beim Verlassen eines Feldes geht die Eingabe sofort hinaus */
  document.addEventListener('focusout', () => { if (N._t) setTimeout(() => { if (N._t) { N.abgeben(A.undoS[A.undoS.length - 1]); } N.nachholen(); }, 0); else setTimeout(() => N.nachholen(), 0); }, true);

  const zurueckholen = (u, ziel) => {
    N.abgeben(null);
    const gegen = { cur: A.cur, ui: u.ui, zeit: Date.now(), fremd: N.fremdZahl, s: schnappschuss(), ver: (A.p.versionen || []).slice(), ops: [] };
    if (u.wechsel) {                                       /* anderes Projekt: Buch und Datei wechseln mit */
      gegen.wechsel = N.projektMerken(); ziel.push(gegen);
      A.p = R.entpacke(JSON.parse(u.s)); merke(); N.projektSetzen(u.wechsel);
      A.cur = A.p.grafiken.some((g) => g.id === u.cur) ? u.cur : ((A.p.grafiken[0] || {}).id || null);
      A.setDirty(true); N.melden(); return;
    }
    const S = N.S(), vor = R.klonStand(S);
    /* Rückgängig einer eigenen Bearbeitung nimmt nur weg, was sie eingefügt hatte; das gilt nicht als „entfernt“ */
    const einfuegenZurueck = (ops) => { if ((u.s || u.eigen) && ziel === A.redoS) ops.forEach((op) => { if (op[0] === 'w') op[4] = 1; }); return ops; };
    let ausgelassen = 0;
    if (u.s && u.fremd === N.fremdZahl && !N.runde) {
      const auf = R.entpacke(JSON.parse(u.s));
      const nurFassungen = (u.ops || []).filter((op) => op[0] === 'h' || op[0] === 'f');
      const ops = R.jklon(R.ableiten(S.p, auf)).concat(nurFassungen);
      A.p = auf; merke();
      if (ops.length) N.paket(einfuegenZurueck(ops), 'r');
    } else {
      const zaehle = (e) => { if (e === 'ausgelassen') ausgelassen++; };
      if ((u.ops || []).length) { const probe = R.klonStand(S); R.anwenden(probe, { ops: u.ops, art: 'r', wer: N.runde ? N.runde.wer : N.fenster }, zaehle); N.paket(einfuegenZurueck(u.ops), 'r'); }
      N.nachfuehren();
      if (u.ver) A.p.versionen = u.ver;
    }
    gegen.ops = N.umkehrung(vor, N.S());
    ziel.push(gegen);
    A.cur = A.p.grafiken.some((g) => g.id === u.cur) ? u.cur : ((A.p.grafiken[0] || {}).id || null);
    A.setDirty(true);
    if (ausgelassen) A.toast(tr('Inzwischen hat jemand anderes dort weitergearbeitet. Das bleibt stehen.'));
  };
  A.undo = () => {
    N.abgeben(A.undoS[A.undoS.length - 1]);
    const u = A.undoS.pop(); if (!u) return A.toast(tr('Nichts rückgängig zu machen'));
    clearTimeout(A._t); A.toastWeg();
    zurueckholen(u, A.redoS);
    A.nachVerlauf(u.ui && u.ui.von);
  };
  A.redo = () => {
    const u = A.redoS.pop(); if (!u) return A.toast(tr('Nichts zu wiederholen'));
    clearTimeout(A._t); A.toastWeg();
    zurueckholen(u, A.undoS);
    A.nachVerlauf(u.ui && u.ui.nach);
  };

  /* ================================================================ Schreibfeld und Ziehen schützen */
  N.ziehen = 0;                   /* laufende Mausbewegungen */
  document.addEventListener('pointerdown', () => { N.ziehen = 1; }, true);
  ['pointerup', 'pointercancel'].forEach((e) => window.addEventListener(e, () => { N.ziehen = 0; setTimeout(() => N.nachholen(), 0); }, true));
  document.addEventListener('input', (e) => { getippt = e.target; letzteTaste = Date.now(); }, true);
  document.addEventListener('focusout', () => { getippt = null; eigene = []; versucht = -1; }, true);
  document.addEventListener('keydown', () => { letzteTaste = Date.now(); }, true);
  /* Zusammengesetzte Eingabe (etwa Japanisch) ist erst am Ende ein Text */
  document.addEventListener('compositionstart', () => { setztZusammen = true; }, true);
  document.addEventListener('compositionend', () => { setztZusammen = false; letzteTaste = Date.now(); }, true);
  /* Was gerade nicht verändert werden darf: die Grafik mit laufender Eingabe, offenem Editor oder Ziehen; bei offenem Dialog oder Menü
     alles ('*'), weil sie sich Stellen und Werte vom Öffnen merken */
  N.gehalten = () => {
    const f = document.activeElement, feld = f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && !f.closest('.runde-zeile');
    if (document.querySelector('.dlg-hg, .menu, .bz-pal-hg')) return '*';
    if ((GS.Buehne && GS.Buehne.ed) || document.querySelector('.direkt') || N.ziehen || N._t) return A.cur;
    /* ein Feld, in das seit dem Betreten getippt wurde, ändert sich bis zum Verlassen nicht; ein nur angeklicktes hält kurz nach der letzten Taste */
    if (feld && f.closest('.inspektor, .bz-panel') && (getippt === f || Date.now() - letzteTaste < 2500)) return A.cur;
    return null;
  };
  /* Ruht die Schreibmarke in einem Feld, dessen Text schon hinausgegangen ist, darf der Rest der Grafik ankommen. Rückgabe: null oder eine
     Prüfung (alle Änderungen) → (Änderung) → darf ankommen. Stehen bleibt, was das Feld selbst betrifft; dort gelten später beide Texte */
  N.ruhend = () => {
    const f = document.activeElement;
    if (!f || getippt !== f || N._t || N.ziehen || setztZusammen || Date.now() - letzteTaste < N.RUHE || !eigene.length) return null;
    if (!f.closest('.inspektor, .bz-blatt') || !f.hasAttribute('data-act-input')) return null;
    if (document.querySelector('.dlg-hg, .menu, .bz-pal-hg, .direkt') || (GS.Buehne && GS.Buehne.ed)) return null;
    const zelle = f.hasAttribute('data-c'), vorn = (a, b) => a.length <= b.length && a.every((x, i) => x === b[i]);
    return (alle) => {
      const hier = alle.filter((op) => op[1][0] === 'grafiken' && op[1][1] === '#' + A.cur), inDaten = (op) => op[1].includes('daten');
      if (hier.some((op) => op[1][op[1].length - 1] === 'modul')) return () => false;       /* neue Form: erst nach dem Verlassen */
      /* Eine Zelle bleibt in ihrer Zeile und Spalte: Verschwindet etwas aus der Tabelle, wartet die Tabelle */
      const tabelle = zelle && hier.some((op) => inDaten(op) && (op[0] === 'w' || op[0] === 'l' || op[1][op[1].length - 1] === 'daten'));
      return (op) => { if (op[1].length < 2 || (tabelle && inDaten(op))) return false; const p = ganz(op); return !eigene.some((q) => vorn(p, q) || vorn(q, p)); };
    };
  };

  /* ================================================================ Fremde Änderungen */
  const betroffen = (ops) => {
    const o = { grafiken: new Set(), liste: false, alles: false, kopf: false };
    ops.forEach((op) => {
      const p = op[1];
      if (p[0] === 'meta') { if (['gestaltung', 'designs', 'sperre', 'sprache', 'klassifizierung', 'vermerk'].includes(p[1])) o.alles = true; else o.kopf = true; return; }
      if (p[0] !== 'grafiken') return;
      if (p.length === 1) { o.liste = true; if (op[2] && typeof op[2] === 'string') o.grafiken.add(op[2]); return; }
      o.grafiken.add(p[1].slice(1));
      if (p.length === 2 || p[2] === 'titel') o.liste = true;
    });
    return o;
  };
  /* Feld mit Schreibmarke merken und nach dem Neuzeichnen wiederfinden, Tabellenzellen über ihre Kennungen */
  N.fokusMerken = () => {
    const f = document.activeElement;
    if (!f || f === document.body) return null;
    const m = { el: f, von: null, bis: null, wert: f.value, getippt: getippt === f, eigene, versucht };
    try { m.von = f.selectionStart; m.bis = f.selectionEnd; } catch (e) { /* Feld ohne Schreibmarke */ }
    m.box = ['.inspektor', '.bz-blatt'].find((s) => f.closest(s)); if (!m.box) return m;
    m.id = f.id;
    m.merk = ['data-act', 'data-act-input', 'data-act-change', 'data-k', 'data-f', 'data-pfad', 'data-r', 'data-c', 'data-i'].map((a) => [a, f.getAttribute(a)]).filter((x) => x[1] != null);
    const g = A.g(), r = f.getAttribute('data-r'), c = f.getAttribute('data-c');
    if (g && g.daten && r != null) m.zeile = (g.daten.zeilen[+r] || {})[R.K];
    if (g && g.daten && c != null) m.spalte = (g.daten.spalten[+c] || {})[R.K];
    return m;
  };
  N.fokusHolen = (m) => {
    if (!m || (m.el.isConnected && document.activeElement === m.el)) return;
    let n = m.el.isConnected ? m.el : null;
    if (!n && m.merk) {
      const g = A.g(), merk = m.merk.map(([a, v]) => {
        if (a === 'data-r' && m.zeile && g && g.daten) return [a, String(g.daten.zeilen.findIndex((z) => z[R.K] === m.zeile))];
        if (a === 'data-c' && m.spalte && g && g.daten) return [a, String(g.daten.spalten.findIndex((s) => s[R.K] === m.spalte))];
        return [a, v];
      });
      n = m.id ? document.getElementById(m.id) : merk.length ? document.querySelector(m.box + ' ' + merk.map(([a, v]) => '[' + a + '="' + CSS.escape(v) + '"]').join('')) : null;
    }
    if (!n || !n.focus) return;
    n.focus({ preventScroll: true });
    /* Der Text im Feld bleibt genau so, wie er getippt wurde, auch „12,“ in einem Zahlenfeld */
    if (m.getippt) { if (n.value !== m.wert) n.value = m.wert; getippt = n; eigene = m.eigene; versucht = m.versucht; }
    if (m.von != null) try { n.setSelectionRange(m.von, m.bis); } catch (e) { /* Feld ohne Schreibmarke */ }
  };
  /* Nach fremden Änderungen nur Betroffenes zeichnen; Folie, Rollstellung und Schreibmarke bleiben */
  N.zeichnen = (ops, frei) => {
    if (!ops.length) return;
    const b = betroffen(ops), vor = N._marke, f = vor && vor.el === document.activeElement ? vor : N.fokusMerken(); N._marke = null; if (f) f.frei = !!frei;
    if (!A.p.grafiken.some((g) => g.id === A.cur)) { A.cur = (A.p.grafiken[0] || {}).id || null; b.grafiken.add(A.cur); }
    if (document.querySelector('.praes')) { N._nachPraes = true; return; }
    if (b.alles) { if (GS.sprache !== undefined && ops.some((op) => op[1][1] === 'sprache')) GS._mcache && GS._mcache.clear(); A.thumbCache.clear(); }
    const liste = document.querySelector('.links .liste'), rolle = liste ? liste.scrollTop : 0;
    if (b.alles || b.liste) { A.listeRendern(); const l2 = document.querySelector('.links .liste'); if (l2) l2.scrollTop = rolle; }
    if (b.alles || b.kopf) { const t = document.activeElement; if (!(t && t.closest && t.closest('.tb'))) A.topRendern(); A.titelSetzen(); }
    b.grafiken.forEach((id) => { if (id !== A.cur) N.vorschau(id); });
    if (b.alles || b.grafiken.has(A.cur)) {
      A.ladeGrafik({ morph: true });
      if (N.gehalten() !== A.cur || f && f.frei) A.inspektorRendern();
      if (f && f.box === '.bz-blatt' && GS.Buehne && ops.some((op) => op[1].includes('daten') && op[0] !== 's' && op[0] !== 'z')) GS.Buehne.blattRendern();
      N.vorschau(A.cur);
    }
    N.fokusHolen(f);
  };
  /* Vorschaubilder nacheinander, jedes für sich (A.thumbAktualisieren kennt nur ein wartendes) */
  const warte = new Set(); let laeuft = false;
  N.vorschau = async (id) => {
    if (id) warte.add(id); if (laeuft) return; laeuft = true;
    while (warte.size) {
      const x = warte.values().next().value; warte.delete(x);
      const g = A.p.grafiken.find((y) => y.id === x); if (!g) continue;
      const svg = await A.thumb(g), n = document.querySelector(A.karteVon(x) + ' .vorschau'); if (n) n.innerHTML = svg;
      await new Promise((r) => setTimeout(r, 30));
    }
    laeuft = false;
  };
  /* Der gemeinsame Stand hat sich durch andere geändert: einarbeiten, was gerade erlaubt ist; der Rest folgt in N.nachholen */
  N.fremdes = () => {
    N.fremdZahl++;
    const halten = N.gehalten(), frei = halten ? N.ruhend() : null;
    N.rest = false;
    const ops = N.nachfuehren(halten, frei);
    if (frei) versucht = N.fremdZahl; else N.rest = N.rest || !!halten;
    N.zeichnen(ops, frei);
    N.melden();
    if (N.rest) { clearTimeout(N._n); N._n = setTimeout(N.nachholen, 600); }
    return ops;
  };
  N.nachholen = () => {
    if (!N.rest) return;
    const halten = N.gehalten(), frei = halten && versucht !== N.fremdZahl ? N.ruhend() : null;
    if (halten && !frei) { clearTimeout(N._n); N._n = setTimeout(N.nachholen, 600); return; }
    N.rest = false;
    if (!frei) N.abgeben(null);
    const ops = N.nachfuehren(halten, frei);
    if (ops.length) N.fremdZahl++;                         /* Schnappschüsse aus der Zeit davor kennen das Fremde nicht */
    if (frei) versucht = N.fremdZahl;
    N.zeichnen(ops, frei);
    N.melden();
    if (N.rest) { clearTimeout(N._n); N._n = setTimeout(N.nachholen, 600); }
  };
})();
