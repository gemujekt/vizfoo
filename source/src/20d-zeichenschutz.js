/* vizfoo · Zeichenschutz: Obergrenzen unmittelbar vor dem Zeichnen, Platzhalter und Merker gegen Hänger
   Eine Datei kann Zahlen, Tabellen und Texte enthalten, an denen ein Browserfenster minutenlang rechnet (Skalenende 1.000.000,
   5.000 Zeilen in einer Matrix). GS.resolve begrenzt sie hier für das Zeichnen; das gespeicherte Projekt bleibt, wie es ist.
   Drei Stufen, von der Ursache bis zur letzten Absicherung:
     1. Z.begrenze      Zahlen, Texte, Listen und Tabellen einer Grafik; Zahlenfelder zusätzlich nach `grenze: [von, bis]` in der
                        Feldbeschreibung der Form, Zeilen und Listeneinträge nach der Tabelle Z.JE_FORM
     2. GS.ELEMENTE_MAX Baukasten (01-szene.js): Eine Schleife, die trotzdem zu viele Elemente anlegt, bricht mit einem Fehler ab
     3. Z.merken        Merker während des Zeichnens; findet ihn der nächste Start noch vor, zeigt vizfoo diese Grafik erst auf Wunsch
   Gewöhnliche Projekte berührt nichts davon: Z.begrenze gibt dann die Grafik selbst zurück. */
'use strict';

(() => {
  const Z = GS.Zeichenschutz = {
    ZAHL: 1e15,        /* darüber rechnet JavaScript nicht mehr genau, und Summen laufen gegen unendlich */
    TEXT: 600,         /* Zeichen in einem einzeiligen Feld oder einer Tabellenzelle */
    ABSATZ: 10000,     /* Zeichen in einem mehrzeiligen Feld */
    TEILE: 500,        /* Begriffe in einem Feld mit mehreren Begriffen (Zeilen oder Strichpunkte) */
    SPALTEN: 200, ZEILEN: 5000, LISTE: 1000, SCHRITTE: 500
  };
  /* Formen, deren Aufbau mit der Zahl der Zeilen (z) oder Listeneinträge (l) stark wächst. Gemessen: Die Grenze ist die größte Zahl,
     mit der eine Zeichnung deutlich unter einer halben Sekunde bleibt; tests/teil-schutz.js prüft alle Formen dagegen. */
  Z.JE_FORM = GS.nachschlagewerk({
    abdeckung: { z: 2000 }, abhaengigkeit: { l: 400 }, aehnlichkeit: { z: 150 }, alter: { z: 2000 }, alterung: { z: 2000 }, angriffsablauf: { l: 200 },
    angriffspfad: { l: 600 }, annahmen: { z: 1000 }, anteil: { z: 2000 }, anteilkarte: { z: 2000 }, attack: { z: 600 }, bahnen: { l: 600 },
    benchmark: { z: 2000 }, bestandsklassen: { z: 400 }, bilanz: { z: 2000 }, bivariat: { z: 2000 }, blasenleiste: { z: 1000 }, bogen: { z: 1000 },
    boxplot: { z: 1000 }, bullet: { z: 2000 }, c4: { l: 400 }, capabilitymap: { z: 600 }, chord: { z: 2000 }, clustermatrix: { z: 400 },
    datenfluss: { l: 300 }, dreieck: { z: 600 }, durchlaufzeit: { z: 2000 }, effizienz: { z: 2000 }, einsatzreihenfolge: { z: 100 },
    energiesignatur: { z: 1000 }, entfernung: { z: 1000 }, ereignisbaum: { l: 200 }, faehigkeiten: { l: 600 }, fehlermoeglichkeiten: { z: 2000 },
    flaechenkarte: { z: 2000 }, fuellform: { z: 2000 }, gebaeudepfad: { z: 400 }, hebelrampe: { z: 2000 }, herleitung: { l: 200 },
    hoehenvergleich: { z: 1000 }, kamm: { z: 1000 }, kano: { z: 2000 }, kernbotschaft: { l: 150 }, kipppunkt: { z: 2000 }, kohorte: { z: 2000 },
    kokriterien: { z: 1000 }, konversion: { z: 2000 }, kostennutzen: { z: 2000 }, kpi: { l: 600 }, kreiskarte: { z: 2000 }, kreispackung: { z: 2000 },
    kundenreise: { l: 600 }, leistungskurve: { z: 2000 }, likert: { z: 2000 }, logskala: { z: 1000 }, mekko: { z: 600 }, mengenkarte: { z: 2000 },
    minderungspfad: { z: 600 }, mta: { z: 2000 }, netzzonen: { l: 400 }, nutzwert: { z: 1000 }, okr: { z: 200 }, optionen: { z: 2000 },
    optionsrisiken: { z: 1000 }, optionssteckbrief: { z: 2000 }, pareto: { z: 2000 }, pfadstreuung: { z: 1000 }, phasen: { l: 200 },
    planist: { z: 2000 }, portfolio: { z: 2000 }, prinzip: { l: 200 }, profitpool: { z: 2000 }, prognosen: { z: 1000 }, punktmatrix: { z: 1000 },
    raci: { z: 2000 }, randverteilung: { z: 1000 }, rangverlauf: { z: 2000 }, rechenweg: { l: 600 }, renditedreieck: { z: 200 },
    risikoappetit: { z: 2000 }, robustheit: { z: 1000 }, saeulen: { z: 2000 }, sankey: { z: 2000 }, schwarm: { z: 600 }, sensitivitaet: { z: 2000 },
    sequenz: { l: 600 }, skala: { l: 300 }, skurve: { z: 600 }, spannen: { z: 2000 }, sparktabelle: { z: 2000 }, stakeholder: { z: 2000 },
    strategiehaus: { l: 200 }, strategiekaskade: { l: 300 }, strategielandkarte: { z: 2000 }, sunburst: { z: 2000 }, tabelle: { z: 2000 },
    tagesuhr: { z: 2000 }, takt: { z: 2000 }, taktabstimmung: { z: 2000 }, technologieradar: { z: 2000 }, technologiestandards: { z: 1000 },
    ticker: { l: 600 }, topo: { z: 2000 }, treemap: { z: 1000 }, umfeld: { z: 600 }, upset: { z: 2000 }, verlaufkarte: { z: 2000 },
    verweildauer: { z: 1000 }, verzug: { z: 2000 }, vielfache: { z: 1000 }, violine: { z: 600 }, wachstumsbilanz: { z: 2000 }, waffel: { l: 300 },
    warteschlange: { z: 600 }, wasserfall: { z: 1000 }, wertkette: { l: 300 }, wertkurve: { z: 1000 }, wertstrom: { z: 600 },
    wesentlichkeit: { z: 100 }, wirkung: { l: 400 }, zeitstrahl: { l: 600 }, zielarchitektur: { z: 2000 }, zitat: { l: 400 }, zustand: { l: 200 },
    zweiwege: { z: 2000 }, zyklus: { z: 2000 }
  });
  Z.zeilenMax = (key) => (Z.JE_FORM[key] && Z.JE_FORM[key].z) || Z.ZEILEN;
  Z.listenMax = (key) => (Z.JE_FORM[key] && Z.JE_FORM[key].l) || Z.LISTE;

  /* ---------------------------------------------------------------- Begrenzen
     n sammelt, was gekürzt wurde: { zahl, text, zeilen: [gezeigt, vorhanden], liste: [gezeigt, vorhanden] } */
  const zahl = (v, d, n) => {
    if (!isFinite(v)) { n.zahl = true; return ''; }
    const lo = d && d.grenze ? d.grenze[0] : -Z.ZAHL, hi = d && d.grenze ? d.grenze[1] : Z.ZAHL;
    if (v >= lo && v <= hi) return v;
    n.zahl = true; return GS.clamp(v, lo, hi);
  };
  const text = (v, max, n) => {
    /* eingebettete Bilder sind lang, aber kein Text */
    if (v.length <= max || /^data:/i.test(v)) return v;
    n.text = true; return v.slice(0, max) + '…';
  };
  const begriffe = (v, n) => {
    let ab = -1; for (let i = 0, k = 0; i < v.length; i++) { const c = v.charCodeAt(i); if ((c === 10 || c === 59) && ++k >= Z.TEILE) { ab = i; break; } }
    if (ab < 0) return v;
    n.text = true; return v.slice(0, ab);
  };
  /* Kopie nur, wenn sich etwas ändert: sonst bleibt es dasselbe Objekt */
  const jeEintrag = (o, fn) => {
    let neu = null;
    Object.keys(o).forEach((k) => { const w = fn(o[k], k); if (w !== o[k]) { if (!neu) neu = Array.isArray(o) ? o.slice() : Object.assign({}, o); neu[k] = w; } });
    return neu || o;
  };
  const wert = (v, d, n, listeMax, tiefe) => {
    const typ = d && d.typ;
    if (typeof v === 'number') return zahl(v, typ === 'zahl' ? d : null, n);
    if (typeof v === 'string') {
      if (typ === 'zahl') { const x = v.length > 400 ? null : GS.zahlLesen(v); if (x == null) return text(v, Z.TEXT, n); const y = zahl(x, d, n); return y === x ? v : y; }
      const t = text(v, typ === 'text' ? Z.TEXT : Z.ABSATZ, n);
      return typ === 'strs' ? begriffe(t, n) : t;
    }
    if (!v || typeof v !== 'object' || tiefe > 12) return v;
    if (Array.isArray(v)) {
      let l = v; const max = typ === 'strs' ? Z.TEILE : listeMax;
      if (l.length > max) { n.liste = n.liste || [max, l.length]; l = l.slice(0, max); }
      return jeEintrag(l, (x) => (typ === 'liste' && x && typeof x === 'object' && !Array.isArray(x) ? eintrag(x, d.sub, n, listeMax, tiefe + 1) : wert(x, typ === 'strs' ? { typ: 'text' } : null, n, listeMax, tiefe + 1)));
    }
    return jeEintrag(v, (x) => wert(x, null, n, listeMax, tiefe + 1));
  };
  const eintrag = (o, defs, n, listeMax, tiefe) => jeEintrag(o, (v, k) => wert(v, (defs || []).find((f) => f.k === k), n, listeMax, tiefe));
  const daten = (d, m, key, n) => {
    if (!d || typeof d !== 'object') return d;
    let sp = Array.isArray(d.spalten) ? d.spalten : [], ze = Array.isArray(d.zeilen) ? d.zeilen : [];
    if (sp.length > Z.SPALTEN) { n.text = true; sp = sp.slice(0, Z.SPALTEN); }
    const max = Z.zeilenMax(key);
    if (ze.length > max) { n.zeilen = [max, ze.length]; ze = ze.slice(0, max); }
    const def = sp.map((s) => { const f = s && ((m && m.daten && m.daten.spalten) || []).find((q) => q.k === s.k); return { typ: s && s.typ === 'zahl' ? 'zahl' : 'text', grenze: f && f.grenze }; }), ohne = { typ: 'text' };
    sp = jeEintrag(sp, (s) => (s && typeof s === 'object' ? jeEintrag(s, (v) => (typeof v === 'string' ? text(v, Z.TEXT, n) : v)) : s));
    ze = jeEintrag(ze, (z) => {
      if (!Array.isArray(z)) return z;
      const y = z.length > Z.SPALTEN ? z.slice(0, Z.SPALTEN) : z;
      return jeEintrag(y, (v, i) => wert(v, def[i] || ohne, n, Z.LISTE, 1));
    });
    return sp === d.spalten && ze === d.zeilen ? d : Object.assign({}, d, { spalten: sp, zeilen: ze });
  };
  /* Schrittnummern aus Anpassungen, Zusätzen und der freien Szene: Jede Nummer verlängert die Schrittleiste */
  const schrittNr = (o) => (o && typeof o === 'object' && Math.abs(+o.schritt) > Z.SCHRITTE ? Object.assign({}, o, { schritt: o.schritt > 0 ? Z.SCHRITTE : 0 }) : o);
  /* Fassung einer Grafik für das Zeichnen: { g, n }; ohne Anlass ist g die Grafik selbst */
  Z.begrenze = (g) => {
    const n = {}, m = GS.MODULE[g.modul], lm = Z.listenMax(g.modul);
    const neu = jeEintrag(g, (v, k) => {
      switch (k) {
        case 'id': case 'modul': case 'notiz': return v;
        case 'titel': case 'untertitel': case 'quelle': case 'fussnote': return typeof v === 'string' ? text(v, Z.TEXT, n) : v;
        case 'felder': return v && typeof v === 'object' ? eintrag(v, m && m.felder, n, lm, 0) : v;
        case 'daten': return daten(v, m, g.modul, n);
        case 'teile': return Array.isArray(v) ? jeEintrag(v, (t) => { if (!t || typeof t !== 'object') return t; const r = Z.begrenze(t); Object.assign(n, r.n); return r.g; }) : v;
        case 'schritte': return Array.isArray(v) && v.length > Z.SCHRITTE ? v.slice(0, Z.SCHRITTE) : v;
        case 'extras': return Array.isArray(v) ? jeEintrag(wert(v, null, n, Z.LISTE, 1), schrittNr) : v;
        case 'anpassungen': return v && typeof v === 'object' ? jeEintrag(v, (a) => schrittNr(wert(a, null, n, Z.LISTE, 1))) : v;
        case 'szene': return wert(v, null, n, lm, 0);
        default: return v;
      }
    });
    return { g: neu, n };
  };
  Z.meldungen = (n) => {
    const o = [], f = (x) => GS.fmtL(x, 0, GS.sprache);
    if (n.zeilen) o.push(GS.t('Gezeichnet sind die ersten {a} von {b} Zeilen; mehr zeigt diese Darstellung nicht.', { a: f(n.zeilen[0]), b: f(n.zeilen[1]) }));
    if (n.liste) o.push(GS.t('Gezeichnet sind die ersten {a} von {b} Einträgen; mehr zeigt diese Darstellung nicht.', { a: f(n.liste[0]), b: f(n.liste[1]) }));
    if (n.zahl) o.push(GS.t('Eine Zahl liegt weit außerhalb des Darstellbaren und ist für die Zeichnung begrenzt.'));
    if (n.text) o.push(GS.t('Ein sehr langer Text ist für die Zeichnung gekürzt.'));
    return o;
  };

  /* ---------------------------------------------------------------- Platzhalter
     Szene mit Titel, Rahmen, Zeichen und einem Satz statt der Zeichnung. art: 'unbekannt' (Vorgabe), 'fehler' oder 'gesperrt' */
  Z.TEXTE = {
    unbekannt: 'Diese Form kennt Ihre Fassung von vizfoo noch nicht.',
    fehler: 'Diese Grafik konnte nicht gezeichnet werden.',
    gesperrt: 'Beim letzten Versuch, diese Grafik zu zeichnen, blieb das Fenster stehen.'
  };
  Z.platzhalter = (g, o) => {
    o = o || {}; g = g && typeof g === 'object' ? g : {};
    const art = Z.TEXTE[o.art] ? o.art : 'unbekannt', satz = GS.tg(Z.TEXTE[art]), kurz = (v) => (typeof v === 'string' ? v.slice(0, Z.TEXT) : '');
    const T = GS.theme(o.theme || (GS.App && GS.App.p && GS.App.p.meta && GS.App.p.meta.gestaltung));
    const h = { id: g.id, modul: '', titel: kurz(g.titel), untertitel: kurz(g.untertitel), quelle: kurz(g.quelle), format: g.format, massstab: g.massstab, platz: g.platz, rahmen: g.rahmen, sperre: g.sperre, felder: {} };
    const dim = GS.formatGr(h), B = new GS.B({ g: h, T, W: dim.w, H: dim.h, ctx: { projekt: o.projekt } });
    let box = null;
    try { box = GS.rahmen(h, B, null); } catch (e) { B.els = []; B.ids = new Set(); }
    box = box || { x: 60, y: 60, w: dim.w - 120, h: dim.h - 120 };
    Z.kasten(B, box, satz, o.zusatz);
    return { W: dim.w, H: dim.h, bg: T.c.bg, theme: T.id, els: B.els, steps: [{ titel: GS.tg('Ausgangslage'), text: '', notiz: '', halten: null, hebe: null, dimm: false, kamera: null }], clips: {}, warn: [satz].concat(o.zusatz ? [o.zusatz] : []),
      legende: null, inhalt: box, gid: g.id, sperre: B.sperrFl && B.sperrFl.length ? B.sperrFl : undefined, platzhalter: art };
  };
  Z.kasten = (B, box, satz, zusatz) => {
    const s = Math.min(88, box.h * 0.2, box.w * 0.2), txt = satz + (zusatz ? '\n' + zusatz : ''), w = box.w * 0.8, th = B.mass(txt, 'text', 400, w).h, y = box.y + Math.max(8, (box.h - th - s - 24) / 2), st = { st: 0, dim: false, role: 'schutz', ef: 'einblenden' };
    B.rect(Object.assign({}, st, { id: 'schutz', x: box.x, y: box.y, w: box.w, h: box.h, fill: 'panel3', stroke: 'lineStrong', sw: 2, dash: '8 8', rx: 6 }));
    B.icon(Object.assign({}, st, { id: 'schutz:z', x: box.x + (box.w - s) / 2, y, s, ref: 'warnung_schild' }));
    B.text(Object.assign({}, st, { id: 'schutz:t', x: box.x + (box.w - w) / 2, y: y + s + 24, w, h: Math.max(30, box.y + box.h - y - s - 32), text: txt, size: 'text', align: 'center', color: 'text' }));
  };

  /* ---------------------------------------------------------------- Merker
     Vor dem Zeichnen steht der Fingerabdruck der Grafik in sessionStorage, danach ist er weg. Bleibt das Fenster stehen, überlebt er
     das Neuladen desselben Fensters, denn auch pagehide kommt dann nicht mehr zum Zug. Der Fingerabdruck hängt am Inhalt:
     Sobald jemand die Grafik ändert, gilt sie wieder als unverdächtig. */
  Z.SCHLUESSEL = GS.PRODUKT + '-zeichnet';
  Z.aktiv = new Map(); Z.verdacht = new Set();
  Z.abdruck = (g) => { let s = ''; try { s = JSON.stringify(g) || ''; } catch (e) { /* nicht abbildbar */ } return g.id + '|' + s.length + '|' + GS.hash(s.length > 4e5 ? s.slice(0, 2e5) + s.slice(-2e5) : s); };
  const ablegen = () => { try { if (Z.aktiv.size) sessionStorage.setItem(Z.SCHLUESSEL, JSON.stringify([...Z.aktiv.keys()])); else sessionStorage.removeItem(Z.SCHLUESSEL); } catch (e) { /* ohne Speicher */ } };
  /* Merker setzen; der Rückgabewert nimmt ihn wieder weg */
  Z.merken = (g) => {
    if (!g || typeof g !== 'object') return () => {};
    const k = Z.abdruck(g); let weg = false;
    Z.aktiv.set(k, (Z.aktiv.get(k) || 0) + 1); ablegen();
    return () => { if (weg) return; weg = true; const n = Z.aktiv.get(k) - 1; if (n > 0) Z.aktiv.set(k, n); else Z.aktiv.delete(k); ablegen(); };
  };
  Z.gesperrt = (g) => Z.verdacht.size > 0 && !!g && Z.verdacht.has(Z.abdruck(g));
  Z.freigeben = (g) => { Z.verdacht.delete(Z.abdruck(g)); };
  /* Beim Laden: Was noch dasteht, hat das Fenster beim letzten Mal angehalten */
  try { const l = JSON.parse(sessionStorage.getItem(Z.SCHLUESSEL) || '[]'); if (Array.isArray(l)) l.slice(0, 20).forEach((k) => Z.verdacht.add(String(k))); sessionStorage.removeItem(Z.SCHLUESSEL); } catch (e) { /* ohne Speicher */ }
  /* Gewöhnliches Neuladen oder Schließen mitten im Zeichnen ist kein Hänger */
  window.addEventListener('pagehide', () => { Z.aktiv.clear(); ablegen(); });
})();
