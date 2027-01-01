/* vizfoo · Freie Szene: deklarative Szenensprache, Prüfung und Aufbau
   Die KI-Brücke setzt neue Grafiken aus Bausteinen zusammen. Es wird nie Code ausgeführt:
   Jede Angabe wird gegen eine feste Liste geprüft, Texte werden immer maskiert.
   Dazu die gemeinsamen Hilfen der Übernahme (auch für p&c): Namen zuordnen (Schreibweise, Bezeichnung, deutsch und englisch),
   Zahlen in deutscher oder englischer Schreibweise lesen, Auswahlwerte und Symbole erkennen, Daten in vielen Formen in eine
   Tabelle bringen. Meldungen gehen an add(sev, text, vorlage, werte, art): text in der Sprache der Oberfläche, vorlage und werte
   für Aufträge in der Inhaltssprache (Werte der Form { t, m } werden mit übersetzt), art für die Zusammenfassung
   (name: Name zugeordnet, wert: Wert umgerechnet, form: Form umgewandelt, ignoriert). */
'use strict';

GS.SZENE = {
  TYPEN: {
    knoten: 'Karte mit Titel, Untertitel und Symbol', text: 'Textblock', rechteck: 'Rechteck, optional mit Text', kreis: 'Kreis, optional mit Text', ellipse: 'Ellipse',
    linie: 'Gerade Linie', pfeil: 'Gerader Pfeil', kante: 'Rechtwinkliger Verbinder zwischen zwei Elementen', container: 'Zone, Grenze oder Bereich, der Elemente enthält',
    symbol: 'Symbol der ' + GS.etext('symbolbibliothek', 'Symbolbibliothek'), zaehler: 'Zahl, die beim Erscheinen hochzählt', hinweisfeld: 'Hervorgehobener Hinweis', diagramm: 'Eingebettetes Modul mit Daten', legende: 'Legende'
  },
  LAYOUTS: { frei: 'Positionen in Prozent des Inhaltsbereichs (x, y, b, h von 0 bis 100)', raster: 'Raster aus spalten × zeilen; Elemente mit spalte, zeile, breite, hoehe', graph: 'Automatische Anordnung von Knoten und Kanten (richtung rechts oder unten)', reihe: 'Elemente nebeneinander', spalte: 'Elemente untereinander', kreis: 'Elemente im Kreis um ein Zentrum' },
  EFFEKTE: ['einblenden', 'wachsen', 'zeichnen', 'gleiten', 'aufdecken', 'zaehlen', 'pfad', 'sofort'],
  ARTEN: ['standard', 'fokus', 'extern', 'person', 'datenspeicher', 'kritisch', 'hinweis', 'grenze', 'bereich', 'bahn'],
  GROESSEN: ['titel', 'untertitel', 'text', 'label', 'klein', 'zahl', 'gross']
};
GS.SZENE.ROLLEN = GS.ROLLEN.map((r) => r[0]);

(() => {
  const S = GS.SZENE;
  /* ---------------------------------------------------------------- Meldungen */
  /* Werte { t, m, k }: Bezeichnung t aus dem Wörterbuch von Modul m; in Aufträgen an den Assistenten der Schlüssel k */
  const tw = (p, lang, auftrag) => { if (!p) return p; const o = {}; Object.keys(p).forEach((k) => { const x = p[k]; o[k] = x && typeof x === 'object' ? (auftrag && x.k != null ? x.k : GS.I18N.roh(lang, String(x.t == null ? '' : x.t), x.m, true)) : x; }); return o; };
  S.werteIn = tw;
  S.melde = (add, sev, v, p, art) => { if (add) add(sev, GS.I18N._ip(GS.I18N.roh(GS.sprache, v), tw(p, GS.sprache)), v, p, art); };
  const melde = S.melde;
  /* Beschreibung von Bausteinen und Anordnungen in einer Sprache (Wissensdatei, Aufträge) */
  S.typText = (k, lang) => {
    if (k === 'symbol' && lang && lang !== 'de') { const T = GS.EDITION.texte, e = T[lang] && T[lang].symbolbibliothek; return GS.tl(lang, 'Symbol der {b}', { b: e || GS.tl(lang, T.symbolbibliothek || 'Symbolbibliothek', null, 'szene') }, 'szene'); }
    return GS.tl(lang || 'de', S.TYPEN[k] || '', null, 'szene');
  };
  S.layoutText = (k, lang) => GS.tl(lang || 'de', S.LAYOUTS[k] || '', null, 'szene');

  /* ---------------------------------------------------------------- Namen: Schreibweise, Bezeichnung, Synonyme */
  const norm = S.norm = (s) => String(s == null ? '' : s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');
  const ohneKlammer = (s) => String(s || '').replace(/\s*\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  S.woerter = (s) => String(s == null ? '' : s).replace(/([a-zäöüß0-9])([A-ZÄÖÜ])/g, '$1 $2').split(/[^A-Za-zÄÖÜäöüß0-9]+/).map(norm).filter(Boolean);
  /* Wortschatz für Feld- und Spaltennamen: deutscher Bestandteil ← englische und deutsche Wörter (Reihenfolge = Vorrang) */
  const WORT = {
    titel: 'title heading headline header ueberschrift name label caption thema topic kennzahl metric bezeichnung aussage task aufgabe massnahme action',
    text: 'text title titel ueberschrift name label description desc beschreibung bezeichnung detail details body content inhalt message meldung thema topic item eintrag statement erklaerung explanation caption risiko risk paket package arbeitspaket workpackage aufgabe task massnahme measure action initiative vorhaben',
    name: 'name label title titel bezeichnung item stage phase stufe etappe',
    aussage: 'statement message headline claim point',
    untertext: 'subtext subtitle subheading untertitel description desc beschreibung detail details',
    beschreibung: 'description desc details detail',
    erklaerung: 'explanation description desc',
    kommentar: 'comment comments note notes remark remarks bemerkung anmerkung notiz',
    hinweis: 'hint note tip tooltip',
    wert: 'value val amount betrag anzahl count number zahl score figure menge quantity',
    einheit: 'unit units uom masseinheit',
    dec: 'decimals decimal digits precision nachkommastellen dezimalen dezimalstellen stellen',
    ziel: 'target goal objective zielwert soll sollwert',
    ist: 'actual actuals current aktuell istwert achieved erreicht',
    plan: 'plan planned budget planwert soll',
    soll: 'soll target planned expected',
    delta: 'change delta diff difference variance veraenderung abweichung',
    deltatext: 'comparison compare vergleich vs versus',
    verlauf: 'trend history sparkline series values werte timeline',
    gut: 'good better',
    verantwortlich: 'owner responsible assignee lead accountable verantwortlicher zustaendig who',
    wer: 'owner responsible who verantwortlich',
    termin: 'due deadline duedate date datum frist faellig zeitpunkt when',
    zeit: 'time zeitpunkt date timestamp uhrzeit datum when',
    status: 'status state rag ampel zustand',
    symbol: 'icon symbol emoji glyph piktogramm',
    eltern: 'parent parentid uebergeordnet vater',
    von: 'from source start begin beginn quelle origin',
    nach: 'to target destination dest end ziel',
    bis: 'end until ende finish to',
    id: 'id key code kuerzel kennung identifier ref',
    nr: 'nr no number num id nummer kuerzel',
    w: 'likelihood probability chance wahrscheinlichkeit eintrittswahrscheinlichkeit',
    s: 'impact severity consequence damage schaden auswirkung tragweite schadenshoehe',
    appetit: 'appetite risikoappetit',
    kategorie: 'category categories cat label',
    gruppe: 'group cluster segment',
    farbe: 'color colour',
    groesse: 'size',
    gewicht: 'weight weighting gewichtung',
    art: 'type kind typ sorte',
    schwere: 'severity priority prioritaet schweregrad',
    kacheln: 'tiles cards kpis metrics kennzahlen tile card',
    schritte: 'steps stages schritt step',
    phasen: 'phases stages',
    meilensteine: 'milestones',
    pakete: 'packages workpackages arbeitspakete tasks',
    projekte: 'projects',
    ziele: 'goals targets objectives',
    knoten: 'nodes node',
    kanten: 'edges links connections verbindungen',
    zonen: 'zones',
    ereignisse: 'events',
    eintraege: 'entries items rows',
    risiken: 'risks',
    argumente: 'arguments reasons',
    punkte: 'points markers dots',
    schichten: 'layers',
    fortschritt: 'progress completion',
    gesamt: 'overall total',
    qualitaet: 'quality',
    budget: 'budget cost costs kosten',
    risiko: 'risk',
    trend: 'trend direction tendency',
    strang: 'stream workstream track',
    bahn: 'lane swimlane',
    zeitraum: 'period periods timeframe zeitabschnitte',
    heute: 'today now stichtag',
    achse: 'axis',
    schwelle: 'threshold limit',
    grenze: 'limit threshold boundary',
    mittel: 'mean average mittelwert durchschnitt',
    klassen: 'bins classes buckets',
    sortieren: 'sort sorted sorting',
    stapeln: 'stack stacked gestapelt',
    hebe: 'highlight emphasize hervorheben',
    richtung: 'direction orientation',
    null: 'zero',
    vorher: 'before previous prior',
    nachher: 'after',
    legende: 'legend',
    skala: 'scale',
    empfehlung: 'recommendation recommended',
    komplikation: 'complication',
    frage: 'question',
    antwort: 'answer',
    kernaussage: 'keymessage coremessage mainmessage',
    folgerung: 'conclusion implication',
    beleg: 'evidence proof',
    staerken: 'strengths',
    schwaechen: 'weaknesses',
    chancen: 'opportunities',
    inhalte: 'contents activities',
    ergebnis: 'result outcome deliverable',
    beginn: 'start begin',
    erleben: 'emotion sentiment mood feeling stimmung zufriedenheit experience',
    kennzahl: 'measure metric indicator',
    basis: 'base basecase baseline basiswert basisfall',
    jahre: 'years term laufzeit horizon',
    kennzahlen: 'kpis showkpis metrics showmetrics',
    gewichte: 'weights weighting gewichtung gewichtungen',
    xtitel: 'xaxis xachse xaxistitle',
    ytitel: 'yaxis yachse yaxistitle',
    mittewert: 'mitte center centre',
    haltung: 'attitude stance sentiment einstellung',
    einfluss: 'influence power macht',
    vertrauen: 'confidence zuversicht',
    bei: 'date datum zeitpunkt when',
    meilenstein: 'milestone',
    zieltext: 'zielbeschriftung targetlabel goallabel',
    schwelletext: 'schwellenbeschriftung thresholdlabel',
    vor: 'predecessors predecessor vorgaenger dependson',
    dauer: 'duration length',
    '': 'show is the of a an display zeigen when'
  };
  const SYN = {};
  Object.keys(WORT).forEach((ziel) => WORT[ziel].split(' ').forEach((w) => { (SYN[w] = SYN[w] || []).push(ziel); }));
  S.SYNONYME = SYN;
  /* Bezeichnungen eines Felds oder einer Spalte, normalisiert (deutsch, englisch, ohne Klammerzusatz) */
  const labelsVon = (d, key) => {
    const l = [d.label || ''], en = d.label ? GS.I18N.roh('en', d.label, key, true) : '';
    if (en && en !== d.label) l.push(en);
    return [...new Set(l.concat(l.map(ohneKlammer)).map(norm).filter(Boolean))];
  };
  const kombis = (toks) => {
    let out = [''];
    toks.forEach((t) => { const c = [t].concat(SYN[t] || []); const n = []; out.forEach((a) => c.forEach((b) => { if (n.length < 60) n.push(a + b); })); out = n; });
    return [...new Set(out)].filter(Boolean);
  };
  /* name → { d, art } mit art genau | schreibweise | bezeichnung | synonym | aehnlich.
     Bezeichnungen, die mehrere Felder teilen (ziele: text und ziel heißen „Ziel“), entscheiden nicht; dann gelten die Synonyme. */
  S.feldFinden = (name, defs, key) => {
    if (name == null || !defs || !defs.length) return null;
    const roh = String(name).trim(), n = norm(roh); if (!n) return null;
    let d = defs.find((x) => x.k === roh); if (d) return { d, art: 'genau' };
    d = defs.find((x) => norm(x.k) === n); if (d) return { d, art: 'schreibweise' };
    const zahl = {}; defs.forEach((x) => labelsVon(x, key).forEach((l) => { zahl[l] = (zahl[l] || 0) + 1; }));
    const lab = (x) => labelsVon(x, key).filter((l) => zahl[l] === 1);
    d = defs.find((x) => lab(x).includes(n)); if (d) return { d, art: 'bezeichnung' };
    /* Synonyme je Wort und für zusammengesetzte Namen („base case“ → basecase → basis) */
    const ks = []; kombis(S.woerter(roh)).forEach((c) => [c].concat(SYN[c] || []).forEach((x) => { if (x && !ks.includes(x)) ks.push(x); }));
    for (const c of ks) { d = defs.find((x) => norm(x.k) === c); if (d) return { d, art: 'synonym' }; }
    for (const c of ks) { d = defs.find((x) => lab(x).includes(c)); if (d) return { d, art: 'synonym' }; }
    if (n.length >= 5) {
      const tr = defs.filter((x) => { const k = norm(x.k); return (k.length >= 4 && (k.indexOf(n) === 0 || n.indexOf(k) === 0)) || lab(x).some((l) => l.indexOf(n) === 0); });
      if (tr.length === 1) return { d: tr[0], art: 'aehnlich' };
    }
    /* Name steckt in genau einer Bezeichnung („basecase“ in „Outcome in base case“) */
    if (n.length >= 6) { const tr = defs.filter((x) => lab(x).some((l) => l.indexOf(n) > 0)); if (tr.length === 1) return { d: tr[0], art: 'aehnlich' }; }
    return null;
  };
  /* Wert entspricht der Bezeichnung einer Option (kein Hinweis nötig, etwa „im Plan“ als „im Plan“) */
  S.wieOption = (v, o, key) => { const n = norm(v); return !!n && [o[1], o[1] ? GS.I18N.roh('en', o[1], key, true) : ''].some((x) => x && norm(x) === n); };
  /* Name entspricht der Bezeichnung (kein Hinweis nötig, etwa „Status“ als „Status“) */
  S.wieBezeichnung = (name, d, key) => { const n = norm(name); return !!n && (norm(d.k) === n || labelsVon(d, key).includes(n)); };

  /* ---------------------------------------------------------------- Zahlen */
  /* Schreibweise aus dem Material: 'de' (1.234,5), 'en' (1,234.5) oder null, wenn nichts eindeutig ist.
     Je Wort gezählt, nur Wörter, die im Wesentlichen eine Zahl sind: Datum (31.10.2026), ISO-Datum, Uhrzeit, Version und
     Aufzählungen („Q1, 12 sites“) zählen nicht; „12.500“ und „1,250“ sind mehrdeutig und zählen ebenfalls nicht. */
  const DATUM = /^(\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})?|\d{4}-\d{1,2}(-\d{1,2})?|\d{1,2}\/\d{1,2}(\/\d{2,4})?)$/;
  S.zahlFormat = (liste) => {
    let de = 0, en = 0;
    (liste || []).forEach((v) => {
      if (typeof v !== 'string' || !/\d/.test(v) || v.length > 2000) return;
      v.split(/[\s  ]+/).forEach((w) => {
        const t1 = w.replace(/^[(„“"'«[]+|[)“”"'»,;:!?\]]+$/g, '');
        if (DATUM.test(t1) || (/^v?\d+(\.\d+){2,}$/.test(t1) && !/^\d{1,3}(\.\d{3}){2,}$/.test(t1))) return;
        const t = t1.replace(/\.$/, '');
        if (!/^[+−–-]?(€|\$|£)?\d[\d.,]*\d(%|‰|[A-Za-z]{1,3}\.?)?$/.test(t)) return;
        const z = t.replace(/^\D+|\D+$/g, '');
        if (/^\d{1,3}(\.\d{3})+,\d+$/.test(z) || /^\d+,\d{1,2}$/.test(z) || /^\d+,\d{4,}$/.test(z) || /^0+,\d+$/.test(z) || /^\d{1,3}(\.\d{3}){2,}$/.test(z)) de++;
        else if (/^\d{1,3}(,\d{3})+\.\d+$/.test(z) || /^\d+\.\d{1,2}$/.test(z) || /^\d+\.\d{4,}$/.test(z) || /^0+\.\d+$/.test(z) || /^\d{1,3}(,\d{3}){2,}$/.test(z)) en++;
      });
    });
    return de > en ? 'de' : en > de ? 'en' : null;
  };
  S.stellen = (x) => Math.min(3, (String(x).split('.')[1] || '').length);
  /* „12.500“ oder „1,250“: ein Trennzeichen mit genau drei Ziffern danach; ohne Hinweis aus dem Material mehrdeutig */
  S.mehrdeutig = (v) => typeof v === 'string' && /^[+−–-]?\s*(€|\$|£|EUR|USD)?\s*[1-9]\d{0,2}[.,]\d{3}(?![\d.,])/i.test(v.trim().replace(/^\(/, ''));
  /* Zahl aus Text, auch mit Währung, Prozent, Größenordnung oder Einheit: { n, einheit } oder null */
  const KURZ = /^(m|mn|mio|mrd|bn|b|k|tsd|t|mill|million|millionen|billion|milliarden)\.?$/i;
  S.zahlLesen = (v, fmt) => {
    if (typeof v === 'number') return isFinite(v) ? { n: v, einheit: '' } : null;
    if (typeof v !== 'string') return null;
    let s = v.replace(/[    ]/g, ' ').trim(); if (!s || s.length > 40) return null;
    let neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1).trim(); }
    s = s.replace(/[−–—]/g, '-');
    const m = /^([+-]?)\s*(€|\$|£|EUR|USD|CHF|GBP)?\s*([+-]?)\s*(\d[\d.,'’ ]*\d|\d)\s*(.*)$/i.exec(s);
    if (!m) return null;
    const rest = m[5].trim(), cur = m[2] || '';
    if (/\d/.test(rest) || rest.length > 24 || /^[,.;:]/.test(rest)) return null;
    let z = m[4].replace(/[\s'’]/g, '');
    const p = z.lastIndexOf('.'), c = z.lastIndexOf(',');
    /* mehrere gleiche Trennzeichen müssen Dreiergruppen bilden (12.03.2024 ist keine Zahl); 0.125 und 0,125 sind immer Dezimalzahlen */
    if ((p >= 0) !== (c >= 0) && z.split(/[.,]/).length > 2 && !/^\d{1,3}([.,]\d{3})+$/.test(z)) return null;
    if (p >= 0 && c >= 0) z = p > c ? z.replace(/,/g, '') : z.replace(/\./g, '').replace(',', '.');
    else if (c >= 0) z = (z.split(',').length > 2 || (fmt === 'en' && /^[1-9]\d{0,2}(,\d{3})+$/.test(z))) ? z.replace(/,/g, '') : z.replace(',', '.');
    else if (p >= 0 && (z.split('.').length > 2 || (fmt === 'de' && /^[1-9]\d{0,2}(\.\d{3})+$/.test(z)))) z = z.replace(/\./g, '');
    if (!/^\d+(\.\d+)?$/.test(z)) return null;
    let n = parseFloat(z); if (!isFinite(n)) return null;
    if (neg || m[1] === '-' || m[3] === '-') n = -n;
    let einheit = rest.replace(/\s+/g, ' ');
    if (cur) einheit = einheit ? (fmt === 'en' && /^[€$£]$/.test(cur) && KURZ.test(einheit) ? cur + einheit : einheit + ' ' + cur) : cur;
    return { n, einheit };
  };
  S.bool = (v) => {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    const n = norm(v);
    if (['true', 'ja', 'yes', 'wahr', 'y', 'j', 'x', 'on', 'an', '1', 'richtig', 'aktiv'].includes(n) || /^[✓✔☑]$/.test(String(v).trim())) return true;
    if (['false', 'nein', 'no', 'falsch', 'n', 'off', 'aus', '0', 'inaktiv', 'keine', 'none'].includes(n) || String(v).trim() === '') return false;
    return undefined;
  };
  /* ---------------------------------------------------------------- Platzhalter, Skalen, Stufen */
  /* „-“, „n/a“, „k. A.“, „tbd“: kein Wert; die Zelle bleibt leer, ohne die Spalte zu Text zu machen */
  S.platzhalter = (v) => typeof v === 'string' && /^(-+|–|—|n\/?a|n\.\s?a\.|n\.?\s?v\.?|k\.?\s?a\.?|tbd|tba|null|nil|\?+|…|\.{3})$/i.test(v.trim());
  /* Skala aus der Bezeichnung („Wahrscheinlichkeit 1 bis 5“, „X (0 bis 100)“, „Erleben −2 bis +2“); w2 und s2 erben von w und s */
  S.skalaVon = (d, defs) => {
    if (!d) return null;
    const m = /(?:^|[^\d,.])([+−–-]?\d+)\s*bis\s*([+−–-]?\d+)(?![\d,.])/.exec(d.label || '');
    if (m) { const a = +m[1].replace(/[−–]/, '-'), b = +m[2].replace(/[−–]/, '-'); return b > a ? { min: a, max: b } : null; }
    const basis = /\d$/.test(d.k) && (defs || []).find((x) => x.k === d.k.replace(/\d+$/, '') && x.typ === 'zahl');
    return basis ? S.skalaVon(basis) : null;
  };
  /* Stufenwörter 1 (sehr gering) bis 5 (sehr hoch) */
  const STUFEN = ['sehrgering sehrniedrig sehrklein verylow minimal negligible vernachlaessigbar', 'gering niedrig klein low small minor geringe niedrige kleine schwach weak',
    'mittel medium moderate moderat mid mittlere mittleres average durchschnittlich', 'hoch high gross large major hohe hoher grosse stark strong erheblich significant',
    'sehrhoch veryhigh kritisch critical extrem extreme severe sehrgross sehrhohe sehrstark'].map((z) => new Set(z.split(' ')));
  S.stufe = (v) => { const n = norm(v), i = STUFEN.findIndex((K) => K.has(n)); return i + 1; };
  const rundSk = (x, sk) => (sk.max - sk.min === 4 ? Math.round(x) : Math.round(x * 10) / 10);
  /* Wort oder Bruch („High“, „sehr hoch“, „4/5“, „3 von 5“) auf einer Skala: { n, wie } oder null */
  S.skalaLesen = (v, sk) => {
    if (!sk || v == null || typeof v === 'object') return null;
    const st = S.stufe(v), sp = sk.max - sk.min;
    if (st) return { n: sp === 4 ? sk.min + st - 1 : rundSk(sk.min + [0.1, 0.25, 0.5, 0.75, 0.9][st - 1] * sp, sk), wie: 'wort' };
    const b = /^\s*([+-]?\d+(?:[.,]\d+)?)\s*(?:\/|von|of|out of|aus)\s*(\d+(?:[.,]\d+)?)\s*$/i.exec(String(v));
    if (b) { const z = +b[1].replace(',', '.'), q = +b[2].replace(',', '.'); if (q > 0) return { n: q === sk.max ? z : rundSk(sk.min + z / q * sp, sk), wie: 'bruch' }; }
    return null;
  };
  /* gelesene Zahl an die Skala anpassen: Prozent auf einer Skala, die nicht bis 100 reicht, und Anteile zwischen 0 und 1 */
  S.skalaZahl = (z, sk) => {
    if (!sk || !z) return null;
    if (z.einheit === '%' && sk.max !== 100) return { n: rundSk(sk.min + z.n / 100 * (sk.max - sk.min), sk), wie: 'prozent' };
    if (!z.einheit && sk.min === 0 && sk.max >= 10 && z.n > 0 && z.n < 1) return { n: Math.round(z.n * sk.max * 10) / 10, wie: 'anteil' };
    return null;
  };
  /* Bewertung 0 (nicht erfüllt) bis 4 (vollständig), auch als Harvey Ball */
  const ORDINAL = ['nichterfuellt keine kein none nicht notmet fehlt missing nein no', 'gering niedrig low schwach weak wenig ansatzweise poor',
    'teilweise mittel medium partial partly partially moderat moderate', 'weitgehend hoch high gut good largely mostly stark strong',
    'vollstaendig sehrhoch veryhigh full fully voll sehrgut verygood excellent erfuellt complete ja yes'].map((z) => new Set(z.split(' ')));
  S.ordinal = (v) => { const s = String(v == null ? '' : v).trim(), h = '○◔◑◕●'.indexOf(s); if (h >= 0 && s.length === 1) return h; const n = norm(s), i = ORDINAL.findIndex((K) => K.has(n)); return i < 0 ? null : i; };

  /* ---------------------------------------------------------------- Zeitabschnitte (Roadmap: von, bis, bei, heute) */
  const MONATE = ['jan januar january jaenner', 'feb februar february', 'mar maer maerz march mrz', 'apr april', 'mai may', 'jun juni june', 'jul juli july', 'aug august', 'sep sept september', 'okt oct oktober october', 'nov november', 'dez dec dezember december'].map((z) => z.split(' '));
  const monatVon = (w) => MONATE.findIndex((l) => l.includes(norm(w))) + 1;
  /* Text → { q, j } (Quartal), { h, j } (Halbjahr), { m, j, t } (Monat, Tag) oder { j } (Jahr); j und t können fehlen */
  S.periode = (v) => {
    if (v == null || typeof v === 'object') return null;
    const s = String(v).trim().replace(/\s+/g, ' '), jj = (x) => (x == null ? null : (+x < 100 ? 2000 + +x : +x));
    let r;
    if ((r = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?(?:[T ][\d:.]+Z?)?$/.exec(s))) return { j: +r[1], m: +r[2], t: r[3] ? +r[3] : null };
    if ((r = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s))) return { j: +r[3], m: +r[2], t: +r[1] };
    if ((r = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s))) return { j: +r[3], m: +r[1], t: +r[2] };
    if ((r = /^(\d{1,2})[/.](\d{4})$/.exec(s))) return { j: +r[2], m: +r[1], t: null };
    if ((r = /^(?:q|quartal |quarter )([1-4])(?: ?[/'’-]? ?(\d{4}|\d{2}))?$/i.exec(s)) || (r = /^([1-4])\. ?(?:quartal|q)(?: ?(\d{4}|\d{2}))?$/i.exec(s))) return { q: +r[1], j: jj(r[2]) };
    if ((r = /^(\d{4}) ?[/-]? ?q([1-4])$/i.exec(s))) return { q: +r[2], j: +r[1] };
    if ((r = /^(?:h|hj ?|halbjahr )([12])(?: ?[/'’-]? ?(\d{4}|\d{2}))?$/i.exec(s))) return { h: +r[1], j: jj(r[2]) };
    if ((r = /^([A-Za-zÄÖÜäöü]{3,9})\.?(?: ?[/'’-]? ?(\d{4}|\d{2}))?$/.exec(s)) && monatVon(r[1])) return { m: monatVon(r[1]), j: jj(r[2]), t: null };
    if ((r = /^(\d{4})$/.exec(s))) return { j: +r[1] };
    return null;
  };
  const tageIm = (j, m) => new Date(Date.UTC(j || 2001, m, 0)).getUTCDate();
  /* Position eines Werts auf den Zeitabschnitten zr: von = Anfang, bis = Ende (ganze Zahl = Ende dieses Abschnitts, das Modul
     rechnet bis einschließlich), bei und heute = Mitte des Abschnitts oder genauer Tag. null, wenn nichts passt. */
  S.periodePos = (v, zr, art) => {
    if (!zr || !zr.length || v == null || typeof v === 'object') return null;
    const n = norm(v); if (!n) return null;
    let i = zr.findIndex((z) => norm(z) === n), teil = null;
    const p = i < 0 ? S.periode(v) : null;
    if (p) {
      const pz = zr.map(S.periode), jp = (z) => z.j == null || p.j == null || z.j === p.j;
      const im = (m0, n0, t) => { const dim = tageIm(p.j, p.m); return t ? [(m0 + (t - 1) / dim) / n0, (m0 + t / dim) / n0] : [m0 / n0, (m0 + 1) / n0]; };
      if (pz.every((z) => z && z.q)) { const q = p.q || (p.m ? Math.ceil(p.m / 3) : 0); i = pz.findIndex((z) => z.q === q && jp(z)); if (i >= 0 && p.m) teil = im((p.m - 1) % 3, 3, p.t); }
      else if (pz.every((z) => z && z.h)) { const h = p.h || (p.m ? Math.ceil(p.m / 6) : (p.q ? Math.ceil(p.q / 2) : 0)); i = pz.findIndex((z) => z.h === h && jp(z)); if (i >= 0 && p.m) teil = im((p.m - 1) % 6, 6, p.t); }
      else if (pz.every((z) => z && z.m)) { i = p.m ? pz.findIndex((z) => z.m === p.m && jp(z)) : -1; if (i >= 0 && p.t) teil = im(0, 1, p.t); }
      else if (pz.every((z) => z && z.j && !z.q && !z.m && !z.h)) { i = pz.findIndex((z) => z.j === p.j); if (i >= 0 && p.m) teil = im(p.m - 1, 12, p.t); else if (i >= 0 && p.q) teil = [(p.q - 1) / 4, p.q / 4]; }
    }
    if (i < 0) return null;
    const r2 = (x) => Math.min(Math.round(x * 100) / 100, i + 1.99);
    if (art === 'von') return r2(i + 1 + (teil ? teil[0] : 0));
    if (art === 'bis') return !teil || teil[1] > 0.995 ? i + 1 : r2(i + 1 + teil[1]);
    return r2(i + 1 + (teil ? (p && p.t ? teil[0] : (teil[0] + teil[1]) / 2) : 0.5));
  };

  /* ---------------------------------------------------------------- Auswahlwerte */
  /* Gruppen gleicher Bedeutung; die erste Gruppe, die zu einer Option passt, gewinnt */
  const KLASSEN = [
    'gut green gruen ok okay good ontrack implan done erledigt completed complete achieved erreicht fertig abgeschlossen success erfolgreich healthy',
    'warnung amber yellow gelb orange atrisk gefaehrdet warning warn delayed verzoegert verspaetet late watch beobachten attention',
    'kritisch red rot critical blocked blockiert offtrack failed verfehlt escalated eskaliert severe',
    'unterstuetzend supportive supporter support champion befuerworter befuerwortend promoter advocate unterstuetzer ally sponsor',
    'kritisch sceptical skeptical skeptisch opposed opponent resistant ablehnend gegner widerstand blocker critic',
    'offen open notstarted nichtgestartet planned geplant pending todo tbd new neu grey gray grau unknown unbekannt na nichtbegonnen ausstehend',
    'hoch high critical kritisch severe major schwer hohe veryhigh sehrhoch higher hoeher more mehr',
    'mittel medium moderate moderat mid mittlere',
    'niedrig low minor gering klein small geringe lower niedriger less weniger',
    'auf up improving better besser steigend rising increasing improved verbessert upward',
    'gleich stable same flat unchanged gleichbleibend konstant stabil neutral sideways',
    'ab down worse worsening declining schlechter fallend falling decreasing verschlechtert downward',
    'bestaetigt confirmed verified true yes ja supported proven belegt',
    'widerlegt rejected refuted false no nein disproved falsified verworfen',
    'start initial opening base baseline ausgang ausgangswert anfang begin beginning startwert anfangswert',
    'delta change veraenderung increase decrease plus minus zugang abgang effect effekt',
    'zwischen subtotal zwischensumme intermediate zwischenergebnis',
    'ende total end result ergebnis final summe gesamt endwert closing net netto',
    'person user human actor mensch nutzer benutzer',
    'extern external thirdparty drittanbieter',
    'fokus focus highlight focused imfokus main',
    'datenspeicher database datastore db storage speicher datenbank',
    'standard default normal system component komponente',
    'hinweis note hint info information',
    'grenze boundary trustboundary border vertrauensgrenze',
    'bereich area region zone group',
    'right rechts lefttoright horizontal lr vonlinksnachrechts linksnachrechts',
    'down unten toptobottom vertical tb td vonobennachunten obennachunten',
    'info information event ereignis',
    'alarm alert detection erkennung',
    'massnahme action measure response reaktion',
    'meilenstein milestone',
    'aufgabe task activity aktivitaet',
    'entscheidung decision gateway',
    'verstaerkend reinforcing',
    'ausgleichend balancing',
    'min minimize minimieren minimum',
    'max maximize maximieren maximum',
    'zeit time timeproportional proportional zeitgetreu chronological chronologisch'
  ].map((z) => new Set(z.split(' ')));
  /* Stufenklassen (hoch, mittel, niedrig) gelten nur für Optionen, die selbst eine Stufenskala bilden: „high“ ist keine Haltung „kritisch“ */
  const STUFENKL = new Set(KLASSEN.map((K, i) => ((K.has('hoch') && K.has('high')) || (K.has('mittel') && K.has('medium')) || (K.has('niedrig') && K.has('low')) ? i : -1)).filter((i) => i >= 0)), STUFENOPT = new Set(['hoch', 'high', 'mittel', 'medium', 'niedrig', 'low', 'gering']);
  const STANDARDKL = KLASSEN.findIndex((K) => K.has('standard') && K.has('default'));
  /* Ampel-Emoji zuerst: „🔴 nein“ ist rot, „⚪ offen“ grau */
  const EMOJI = [[/[🟢✅✔☑💚]/u, 'green'], [/[🟡🟠⚠💛🧡]/u, 'amber'], [/[🔴❌⛔🛑❗]/u, 'red'], [/[⚪⚫⬜⬛🔵]/u, 'grey']];
  S.auswahlFinden = (v, opt, key, tiefe) => {
    if (v == null || !opt || !opt.length || typeof v === 'object') return undefined;
    const roh = String(v).trim(), n = norm(roh);
    let o = opt.find((x) => String(x[0]) === roh); if (o) return o[0];
    const em = EMOJI.find((e) => e[0].test(roh));
    if (em && !tiefe) { const a = S.auswahlFinden(em[1], opt, key, 1); if (a !== undefined) return a; }
    if (!n) { o = opt.find((x) => String(x[0]) === roh.replace(/[−–]/g, '-')); return o ? o[0] : undefined; }
    const namen = (x) => { const l = [x[0], x[1]], en = x[1] ? GS.I18N.roh('en', x[1], key, true) : ''; if (en) l.push(en); return [...new Set(l.concat(l.map(ohneKlammer)).map(norm).filter(Boolean))]; };
    const stufen = opt.some((x) => namen(x).some((y) => STUFENOPT.has(y)));
    const klasse = (w) => { for (let i = 0; i < KLASSEN.length; i++) { const K = KLASSEN[i]; if (!K.has(w) || (STUFENKL.has(i) && !stufen)) continue; const t = opt.find((x) => x[0] !== '' && namen(x).some((y) => K.has(y))); if (t) return { o: t[0], i }; } return null; };
    /* „Learning & growth“ wie „Learning and growth“ */
    const nn = [n].concat(/&/.test(roh) ? [norm(roh.replace(/\s*&\s*/g, ' and ')), norm(roh.replace(/\s*&\s*/g, ' und '))] : []);
    for (const x of nn) { o = opt.find((y) => norm(y[0]) === x || namen(y).includes(x)); if (o) return o[0]; }
    const k0 = klasse(n); if (k0) return k0.o;
    if (/^(none|ohne|keine?|kein|leer|empty)$/.test(n)) { o = opt.find((x) => x[0] === ''); if (o) return ''; }
    if (/^[+]$|^plus$|^positive?$|^gleichgerichtet$/.test(roh)) { o = opt.find((x) => x[0] === '+'); if (o) return '+'; }
    if (/^[-−]$|^minus$|^negative?$|^entgegengesetzt$/.test(roh)) { o = opt.find((x) => x[0] === '-'); if (o) return '-'; }
    if (n.length >= 3) { const tr = opt.filter((x) => x[0] !== '' && namen(x).some((y) => y.indexOf(n) === 0)); if (tr.length === 1) return tr[0][0]; }
    /* Wert enthält genau einen Optionsnamen ab 5 Zeichen („Zur Kenntnisnahme“ → Kenntnisnahme), nicht bei Verneinung */
    if (n.length >= 5 && !/^(nicht|kein|not|no|un)/.test(n)) { const tr = opt.filter((x) => x[0] !== '' && namen(x).some((y) => y.length >= 5 && nn.some((z) => z.indexOf(y) >= 0))); if (tr.length === 1) return tr[0][0]; }
    /* einzelne Wörter („external system“ → extern); ein allgemeines Wort wie „system“ tritt hinter ein bestimmtes zurück */
    const ws = S.woerter(roh).filter((w) => w.length >= 3);
    if (ws.length > 1 && !/^(nicht|kein|not|no)$/.test(ws[0])) {
      const tr = []; ws.forEach((w) => { const k = klasse(w); if (k && !tr.some((t) => t.o === k.o)) tr.push(k); });
      const best = tr.length > 1 ? tr.filter((t) => t.i !== STANDARDKL) : tr;
      if (best.length === 1) return best[0].o;
    }
    /* Emoji mit Text, dessen Emoji nicht passte: den Text allein prüfen */
    if (em && !tiefe) { const rest = roh.replace(/[^\p{L}\p{N}\s&+\-−–]/gu, '').trim(); if (rest && rest !== roh) return S.auswahlFinden(rest, opt, key, 1); }
    return undefined;
  };

  /* ---------------------------------------------------------------- Symbole */
  const SYMBOL = {
    mensch: 'user person human customer client kunde kundin employee mitarbeiter mitarbeiterin nutzer nutzerin benutzer people',
    gruppe: 'users team group people gruppe teams staff',
    akteur: 'hacker attacker threatactor adversary angreifer actor mask threat',
    gesperrt: 'lock locked padlock encrypted encryption verschluesselt schloss',
    offen: 'unlock unlocked unprotected ungeschuetzt',
    schutz: 'shield security protection protect sicherheit',
    erfuellt: 'shieldcheck verified check checkmark approved success ok freigabe haken',
    vorfall: 'alert alarm incident siren bell',
    risiko: 'warning risk danger caution triangle gefahr',
    daten: 'database db data storage datastore datenbank',
    server: 'server datacenter rechenzentrum onprem onpremises',
    netz: 'network netzwerk',
    segmentierung: 'firewall wall segmentation',
    geheimnis: 'key secret password credential credentials token schluessel passwort zugangsdaten',
    tresor: 'vault safe kms hsm',
    identitaet: 'fingerprint identity id login sso',
    auth: 'mfa 2fa authentication biometric faceid passkey',
    nhi: 'bot robot serviceaccount machine',
    agent: 'agent aiagent',
    assistent: 'chat assistant chatbot copilot',
    modell: 'brain ai model llm ki',
    anwendungsfall: 'idea lightbulb bulb usecase idee',
    workload: 'container workload kubernetes docker',
    hardware: 'cpu chip hardware processor',
    schichten: 'layers stack',
    architektur: 'architecture blocks components',
    plattform: 'platform grid landingzone',
    lieferkette: 'supplychain boxes package supplier',
    sicht: 'eye visibility view',
    erkennung: 'monitoring detection radar scan',
    hunting: 'hunting magnifier search investigate investigation',
    cti: 'intelligence threatintel threatintelligence binoculars',
    pruefung: 'audit review inspection clipboard',
    zertifikat: 'certificate certification badge award',
    recht: 'law legal justice rules paragraph',
    regulatorik: 'regulation regulatory compliance gesetz',
    aufsicht: 'regulator authority supervisor government behoerde',
    code: 'code developer terminal',
    entwicklung: 'development devops devsecops git',
    automatisierung: 'automation workflowautomation',
    konfiguration: 'settings config configuration gear cog',
    rotation: 'rotate refresh renew sync',
    frist: 'clock time deadline timer hourglass',
    filter: 'filter funnel priority prioritization',
    prozess: 'process workflow flow',
    lebenszyklus: 'lifecycle cycle loop recycle',
    inventar: 'inventory list catalog registry register',
    kennzahl: 'dashboard kpi metric chart gauge analytics',
    werkzeug: 'tool tools wrench hammer',
    schnittstelle: 'api interface plug link connector',
    integration: 'integration puzzle merge',
    protokoll: 'log logs logging file document doc report dokument bericht',
    abschaltung: 'power shutdown off killswitch',
    umkehr: 'restore recovery backup undo rollback',
    resilienz: 'resilience emergency lifebuoy continuity bcm',
    verbot: 'ban forbidden prohibited stop',
    grenze: 'limit threshold',
    abwaegung: 'balance tradeoff scales weigh',
    entscheidung: 'decision decide signpost fork',
    strategie: 'strategy compass chess',
    ampel: 'status trafficlight rag',
    gremium: 'committee board meeting council presentation',
    organisation: 'organization organisation org orgchart hierarchy',
    partner: 'partner vendor provider handshake dienstleister',
    kompetenz: 'training education skill learning school graduation schulung',
    ziel: 'target goal objective aim bullseye',
    roadmap: 'roadmap route map',
    meilenstein: 'milestone flag',
    tiefe: 'defenseindepth depth',
    merksatz: 'quote memo',
    geld: 'money cost costs euro dollar budget finance coins price',
    organisation_haus: 'company building enterprise office headquarters unternehmen',
    download: 'download export',
    lokal: 'local offline laptop device computer desktop',
    pruefsumme: 'checksum hash integrity',
    schatten: 'shadowit shadow',
    schwachstelle: 'vulnerability bug weakness flaw cve',
    multicloud: 'multicloud hybridcloud',
    isolation: 'isolation airgap'
  };
  const SYMSYN = {};
  Object.keys(SYMBOL).forEach((b) => SYMBOL[b].split(' ').forEach((w) => { if (!SYMSYN[w]) SYMSYN[w] = b; }));
  let symNamen = null;
  const symbolNamen = () => {
    if (symNamen) return symNamen;
    symNamen = {};
    const B = GS.EDITION.symbole.begriffe || {};
    Object.keys(B).forEach((b) => { const t = String(B[b] || ''); [t, GS.I18N.roh('en', t, null, true)].forEach((x) => [x].concat(x.split(',')).forEach((y) => { const n = norm(y); if (n && !symNamen[n]) symNamen[n] = b; })); });
    return symNamen;
  };
  /* Symbol → { ref, art } (art genau, begriff, name, synonym, satz) oder null */
  S.symbolFinden = (v) => {
    if (v == null || typeof v === 'object') return null;
    const roh = String(v).trim().slice(0, 80); if (!roh) return null;
    const hat = (b) => GS._begriffSet.has(b);
    if (hat(roh)) return { ref: roh, art: 'genau' };
    if (/^[A-Za-z0-9_-]+:.+$/.test(roh) && GS.iconBekannt(roh)) return { ref: roh, art: 'genau' };
    const n = norm(roh), lo = roh.toLowerCase();
    const b0 = GS.BEGRIFFE.find((b) => norm(b) === n); if (b0) return { ref: b0, art: 'begriff' };
    for (const id of GS.SATZ_ORDER) { const b = GS.begriffVon(id, roh) || GS.begriffVon(id, lo); if (b && hat(b)) return { ref: b, art: 'satz' }; }
    const nm = symbolNamen()[n]; if (nm) return { ref: nm, art: 'name' };
    const ws = S.woerter(roh);
    const kand = [n].concat(ws, ws.length > 1 ? [ws.join('')] : []);
    for (const w of kand) { const b = SYMSYN[w]; if (b && hat(b)) return { ref: b, art: 'synonym' }; }
    for (const w of ws) { const b = symbolNamen()[w]; if (b) return { ref: b, art: 'name' }; }
    if (GS.iconBekannt(roh)) return { ref: roh, art: 'genau' };
    return null;
  };

  /* ---------------------------------------------------------------- Daten in eine Tabelle bringen */
  S.FORMEN = { objekte: 'Liste von Objekten', markdown: 'Markdown-Tabelle', csv: 'CSV-Text', paare: 'Bezeichnungen und Werte', reihen: 'Kategorien und Reihen', spaltenweise: 'Spalten als Listen', namewert: 'Paare aus Name und Wert', werte: 'Liste von Werten', liste: 'Liste von Zeilen', zeilenobjekte: 'Zeilen in Objektform', knotenkanten: 'Knoten und Verbindungen', gruppen: 'Datensätze nach Gruppen' };
  const SCHL = {
    spalten: 'spalten columns cols headers header kopf kopfzeile spaltennamen',
    zeilen: 'zeilen rows records datensaetze eintraege entries items body',
    labels: 'labels kategorien categories category kategorie x xwerte xvalues namen names keys achse zeitpunkte',
    werte: 'values werte y data daten yvalues wert value',
    reihen: 'reihen series datasets datenreihen serien',
    text: 'csv tsv markdown md text tabelle table'
  };
  Object.keys(SCHL).forEach((k) => { SCHL[k] = SCHL[k].split(' '); });
  const prim = (x) => x == null || typeof x !== 'object';
  const km = (o) => { const m = {}; Object.keys(o).forEach((k) => { const n = norm(k); if (!(n in m)) m[n] = { k, v: o[k] }; }); return m; };
  const nimm = (m, namen) => { for (const n of namen) if (m[n] && m[n].v != null) return m[n]; return null; };
  const teile = (z, d) => { const out = []; let cur = '', q = false; for (let i = 0; i < z.length; i++) { const ch = z[i]; if (ch === '"') { if (q && z[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (ch === d && !q) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; };
  S.textTabelle = (s) => {
    const zeilen = String(s).replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
    if (zeilen.length < 2) return null;
    const md = zeilen.filter((l) => /^\|/.test(l) || (l.match(/\|/g) || []).length >= 2);
    if (md.length >= 2) {
      const rows = md.filter((l) => !/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(l)).map((l) => l.replace(/^\||\|$/g, '').split('|').map((x) => x.trim()));
      if (rows.length < 2) return null;
      return { spalten: rows[0].map((h) => ({ label: h })), zeilen: rows.slice(1), form: 'markdown' };
    }
    for (const d of ['\t', ';', ',']) {
      const n = zeilen.map((l) => teile(l, d).length), k = n[0];
      if (k < 2 || n.filter((x) => x === k).length < Math.max(2, Math.ceil(zeilen.length * 0.8))) continue;
      const rows = zeilen.map((l) => teile(l, d));
      return { spalten: rows[0].map((h) => ({ label: h })), zeilen: rows.slice(1).filter((r) => r.length >= 2), form: 'csv' };
    }
    return null;
  };
  const spalteVon = (s, i) => {
    if (s == null) return { label: 'c' + (i + 1) };
    if (typeof s !== 'object') return { label: String(s) };
    const m = km(s), k = nimm(m, ['k', 'key', 'id', 'field', 'feld', 'schluessel', 'name']), l = nimm(m, ['label', 'title', 'titel', 'header', 'bezeichnung', 'name', 'k', 'key']), t = nimm(m, ['typ', 'type', 'datatype', 'datentyp', 'format']), o = nimm(m, ['opt']);
    return { k: k ? String(k.v) : undefined, label: l ? String(l.v) : (k ? String(k.v) : 'c' + (i + 1)), typ: t ? String(t.v) : undefined, opt: o && Array.isArray(o.v) ? o.v : undefined };
  };
  const zeileAusObjekt = (sp, r) => {
    const m = km(r), out = sp.map((s) => { let x = s.k != null && r[s.k] !== undefined ? { k: s.k, v: r[s.k] } : (s.k != null && m[norm(s.k)]) || m[norm(s.label)] || null; if (x) x.benutzt = true; return x ? x.v : ''; });
    return { out, rest: Object.keys(m).filter((n) => !m[n].benutzt).map((n) => m[n]) };
  };
  /* beliebige Form → { spalten: [{ k?, label, typ? }], zeilen: [[…]], form } oder null */
  S.tabelle = (d, tiefe) => {
    tiefe = tiefe || 0;
    if (d == null) return null;
    if (typeof d === 'string') return S.textTabelle(d);
    if (Array.isArray(d)) {
      const arr = d.filter((x) => x != null && x !== '');
      if (!arr.length) return { spalten: [], zeilen: [], form: 'tabelle' };
      if (arr.every((x) => typeof x === 'object' && !Array.isArray(x))) {
        const keys = []; arr.forEach((r) => Object.keys(r).forEach((k) => { if (!keys.includes(k) && keys.length < 40) keys.push(k); }));
        return { spalten: keys.map((k) => ({ label: k })), zeilen: arr.map((r) => keys.map((k) => r[k])), form: 'objekte' };
      }
      if (arr.every((x) => Array.isArray(x))) {
        const kopf = arr.length > 1 && arr[0].every((x) => typeof x === 'string' && x.trim() && !S.zahlLesen(x)) && arr.slice(1).some((r) => r.some((x) => typeof x === 'number' || (typeof x === 'string' && S.zahlLesen(x))));
        const n = Math.max(...arr.map((r) => r.length));
        return kopf ? { spalten: arr[0].map((h) => ({ label: String(h) })), zeilen: arr.slice(1), form: 'liste' } : { spalten: GS.range(n).map((i) => ({ label: 'c' + (i + 1), roh: true })), zeilen: arr, form: 'liste' };
      }
      if (arr.every(prim)) return { spalten: [{ k: 'wert', label: 'wert', roh: true }], zeilen: arr.map((v) => [v]), form: 'werte' };
      return S.tabelle(arr.map((x) => (prim(x) ? [x] : x)).filter((x) => Array.isArray(x)), tiefe + 1);
    }
    if (typeof d !== 'object') return null;
    const m = km(d), sp = nimm(m, SCHL.spalten), zl = nimm(m, SCHL.zeilen);
    /* Knoten und Verbindungen (d3, Plotly): { nodes: [{ name }], links: [{ source: 0, target: 2, value }] } → Quelle, Ziel, Wert */
    const nd = nimm(m, ['nodes', 'knoten', 'vertices']), ln = nimm(m, ['links', 'edges', 'kanten', 'verbindungen', 'flows', 'fluesse']);
    if (nd && ln && Array.isArray(nd.v) && Array.isArray(ln.v)) {
      const name = (x, i) => { if (prim(x)) return x == null ? '' : String(x); const t = nimm(km(x), ['name', 'label', 'titel', 'title', 'bezeichnung', 'id', 'key']); return t && prim(t.v) ? String(t.v) : 'n' + (i + 1); };
      const namen = nd.v.map(name), ids = new Map();
      nd.v.forEach((x, i) => { if (x && typeof x === 'object') { const t = nimm(km(x), ['id', 'key', 'kennung']); if (t && prim(t.v)) ids.set(String(t.v), namen[i]); } });
      const ref = (v) => (v == null ? '' : (typeof v === 'object' ? name(v, 0) : (ids.has(String(v)) ? ids.get(String(v)) : ((typeof v === 'number' || /^\d+$/.test(String(v))) && namen[+v] != null ? namen[+v] : String(v)))));
      const zeilen = ln.v.filter((x) => x && typeof x === 'object' && !Array.isArray(x)).slice(0, 2000).map((x) => { const q = km(x), a = nimm(q, ['source', 'von', 'from', 'quelle', 'start']), b = nimm(q, ['target', 'nach', 'to', 'ziel', 'end']), w = nimm(q, ['value', 'wert', 'weight', 'amount', 'betrag', 'menge', 'flow', 'size']); return [ref(a && a.v), ref(b && b.v), w && prim(w.v) ? w.v : '']; });
      return { spalten: [{ label: 'source' }, { label: 'target' }, { label: 'value' }], zeilen, form: 'knotenkanten' };
    }
    if (zl && (Array.isArray(zl.v) || typeof zl.v === 'string')) {
      if (typeof zl.v === 'string') { const t = S.textTabelle(zl.v); if (t && sp && Array.isArray(sp.v) && sp.v.length === t.spalten.length) t.spalten = sp.v.map(spalteVon); return t; }
      let spalten = sp && Array.isArray(sp.v) ? sp.v.slice(0, 40).map(spalteVon) : null;
      const rows = zl.v.filter((x) => x != null);
      if (!spalten) { const t = S.tabelle(rows, tiefe + 1); if (t && t.form === 'liste') t.form = 'tabelle'; return t; }
      let form = 'tabelle';
      const zeilen = rows.map((r) => {
        if (Array.isArray(r)) return r;
        if (r && typeof r === 'object') {
          form = 'zeilenobjekte'; const z = zeileAusObjekt(spalten, r);
          z.rest.forEach((x) => { if (spalten.length < 40 && !spalten.some((s) => s.label === x.k)) spalten.push({ label: x.k }); });
          return spalten.map((s, i) => (i < z.out.length ? z.out[i] : (r[s.k] !== undefined ? r[s.k] : '')));
        }
        return [r];
      });
      return { spalten, zeilen, form };
    }
    const lb = nimm(m, SCHL.labels), rh = nimm(m, SCHL.reihen), wt = nimm(m, SCHL.werte);
    if (lb && Array.isArray(lb.v) && lb.v.every(prim) && ((rh && Array.isArray(rh.v)) || (wt && (Array.isArray(wt.v) || (wt.v && typeof wt.v === 'object'))))) {
      const L = lb.v, spalten = [{ label: '', technisch: true }], reihen = [];
      if (rh && Array.isArray(rh.v)) rh.v.forEach((r, i) => {
        if (!r || typeof r !== 'object') return;
        if (Array.isArray(r)) { reihen.push({ name: GS.tg('Reihe {n}', { n: i + 1 }), w: r }); return; }
        const q = km(r), nm = nimm(q, ['name', 'label', 'titel', 'title', 'key', 'bezeichnung', 'reihe', 'serie']), w = nimm(q, ['werte', 'values', 'data', 'daten', 'y', 'wert']);
        if (w && Array.isArray(w.v)) reihen.push({ name: nm ? String(nm.v) : GS.tg('Reihe {n}', { n: i + 1 }), w: w.v });
      });
      else if (Array.isArray(wt.v)) reihen.push({ name: wt.k, w: wt.v, einzel: true });
      else Object.keys(wt.v).forEach((k) => { if (Array.isArray(wt.v[k])) reihen.push({ name: k, w: wt.v[k] }); });
      reihen.slice(0, 30).forEach((r) => spalten.push(r.einzel ? { label: '', technisch: true } : { label: r.name }));
      return { spalten, zeilen: L.map((x, i) => [x].concat(reihen.slice(0, 30).map((r) => (r.w[i] === undefined ? '' : r.w[i])))), form: rh ? 'reihen' : 'paare' };
    }
    const tx = nimm(m, SCHL.text); if (tx && typeof tx.v === 'string') return S.textTabelle(tx.v);
    const ks = Object.keys(d);
    if (ks.length && ks.every((k) => Array.isArray(d[k]) && d[k].every(prim))) {
      const n = Math.max(...ks.map((k) => d[k].length)); if (!n) return null;
      return { spalten: ks.slice(0, 40).map((k) => ({ label: k })), zeilen: GS.range(Math.min(n, 2000)).map((i) => ks.slice(0, 40).map((k) => (d[k][i] === undefined ? '' : d[k][i]))), form: 'spaltenweise' };
    }
    if (ks.length >= 2 && ks.every((k) => prim(d[k])) && ks.filter((k) => typeof d[k] === 'number' || S.zahlLesen(d[k])).length >= ks.length / 2) return { spalten: [{ label: '', technisch: true }, { label: '', technisch: true }], zeilen: ks.map((k) => [k, d[k]]), form: 'namewert' };
    if (ks.length >= 2 && ks.every((k) => d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && Object.keys(d[k]).every((x) => prim(d[k][x])))) {
      const t = S.tabelle(ks.map((k) => Object.assign({ ['\u0000']: k }, d[k])), tiefe + 1);
      if (t) { t.spalten[0] = { label: '', technisch: true }; t.form = 'objekte'; return t; }
    }
    /* Datensätze nach Gruppen: { "Political": [{ factor, impact }], "Economic": [...] } → erste Spalte ist die Gruppe */
    if (ks.length >= 2 && ks.every((k) => Array.isArray(d[k]) && d[k].length && d[k].every((x) => x && typeof x === 'object' && !Array.isArray(x)))) {
      const t = S.tabelle([].concat(...ks.map((k) => d[k].map((x) => Object.assign({ ['\u0000']: k }, x)))), tiefe + 1);
      if (t) { t.spalten[0] = { label: '', technisch: true }; t.form = 'gruppen'; return t; }
    }
    if (tiefe < 2) { const inner = ks.filter((k) => d[k] && typeof d[k] === 'object'); if (inner.length === 1) return S.tabelle(d[inner[0]], tiefe + 1); }
    return null;
  };
  const TYP = { zahl: 'zahl number numeric num float int integer decimal double wert value betrag prozent percent percentage currency waehrung amount', text: 'text string str category kategorie label name char date datum time zeit', periode: 'periode period zeitregler', auswahl: 'auswahl choice select enum option status' };
  const TYPSYN = {}; Object.keys(TYP).forEach((t) => TYP[t].split(' ').forEach((w) => { TYPSYN[w] = t; }));
  const ZEITWORT = /jahr|year|periode|period|zeit|time|datum|date|monat|month|quartal|quarter|woche|week|tag|day|kw/;
  const einheitVon = (liste) => { const e = liste.filter((x) => x && x.einheit).map((x) => x.einheit); return e.length && e.length === liste.filter(Boolean).length && e.every((x) => x === e[0]) ? e[0] : ''; };
  const slugK = (s, i) => (GS.slug(String(s == null ? '' : s)).replace(/-/g, '_').slice(0, 30) || 'c' + (i + 1));
  const zelleText = (v) => (v == null ? '' : (typeof v === 'object' ? '' : GS.ohneTags(v).slice(0, 300)));

  /* Daten eines Moduls lesen: jede Form, Spalten nach Schlüssel, Bezeichnung, Synonym und Typ zuordnen, Zahlen nach der
     Schreibweise des Materials lesen. Namenstreffer gehen vor Typtreffern; Platzhalter („-“, „n/a“) bleiben leer; Wörter,
     Brüche und Prozent auf Skalenspalten („1 bis 5“, „0 bis 100“) und Bewertungswörter in Punktspalten werden umgerechnet.
     opt: { key, format, sprache, felder (bereits gelesene Felder), einheit (Rückgabe: gemeinsame Einheit der Zahlen), stat } */
  GS.SZENE.reinigeDaten = (m, d, add, opt) => {
    opt = opt || {};
    if (!m.daten) return null;
    const key = opt.key || m.key, req = m.daten.spalten || [], stat = opt.stat || {}, lang = GS.I18N.gueltig(opt.sprache) ? opt.sprache : GS.inhalt;
    const tl = (s) => GS.I18N.roh(lang, s, key, true);
    const leer = () => ({ spalten: GS.clone(req).map((s) => ({ k: s.k, label: tl(s.label), typ: s.typ || 'text' })), zeilen: [] });
    if (d == null || d === '') return leer();
    let tab = null; try { tab = S.tabelle(d); } catch (e) { tab = null; }
    if (!tab || !tab.spalten) { melde(add, 'warnung', 'Die Daten haben keine lesbare Form und wurden nicht übernommen'); return leer(); }
    if (tab.form && tab.form !== 'tabelle') { melde(add, 'hinweis', 'Daten als {form} geliefert, in eine Tabelle umgewandelt', { form: { t: S.FORMEN[tab.form] } }, 'form'); stat.form = (stat.form || 0) + 1; }
    const roh = tab.spalten.slice(0, 40), zeilenRoh = (tab.zeilen || []).filter((z) => Array.isArray(z)); opt.rohZeilen = zeilenRoh.length;
    const texte = []; zeilenRoh.forEach((z) => z.forEach((v) => { if (typeof v === 'string') texte.push(v); }));
    /* Schreibweise: aus der Tabelle, sonst aus der übrigen Antwort, sonst nach der Sprache; ohne Beleg in der Tabelle Warnung bei „12.500“ */
    const fmt0 = S.zahlFormat(texte), fmt = fmt0 || opt.format || opt.sprache || GS.inhalt;
    /* Bewertungsmodule (Punkte je Kriterium): Wörter wie „hoch“ oder ◑ zählen als Punkte bis zum Höchstwert der Skala */
    const bew = m.daten.frei === 'zahl' && (m.felder || []).some((f) => ['gewichte', 'max', 'skala'].includes(f.k));
    const fv = opt.felder || {}, fmax = (m.felder || []).find((f) => f.k === 'max' || f.k === 'skala'), smax = GS.num(fv.max) || GS.num(fv.skala) || (fmax ? GS.num(fmax.std) : 0) || 4;
    /* Typ je Spalte */
    const cols = roh.map((s, i) => {
      const vals = zeilenRoh.map((z) => z[i]).filter((v) => v !== '' && v != null && !S.platzhalter(v)), zahlen = vals.map((v) => S.zahlLesen(v, fmt));
      const gegeben = s.typ ? TYPSYN[norm(s.typ)] : undefined;
      let typ = gegeben || (vals.length && zahlen.every(Boolean) ? 'zahl' : 'text'), ordinal = false;
      if (!gegeben && typ === 'zahl' && zahlen.every((z) => Number.isInteger(z.n) && z.n >= 1800 && z.n <= 2200) && (i === 0 || ZEITWORT.test(norm(s.label)))) typ = 'text';
      if (!gegeben && typ === 'text' && bew && i > 0 && vals.length && vals.every((v, j) => zahlen[j] || S.ordinal(v) != null)) { typ = 'zahl'; ordinal = true; }
      return { s, i, typ, gegeben, ordinal, vals, zahlen, einheit: typ === 'zahl' ? einheitVon(zahlen) : '' };
    });
    /* Zuordnung zu den Spalten des Moduls: zuerst nach Namen, dann nach Typ (ohne Spalten, deren Name schon passte) */
    const zu = new Map(), belegt = new Map();
    const passt = (c, r) => (r.typ === 'zahl' ? c.typ === 'zahl' : !(c.typ === 'zahl' && c.gegeben));
    cols.forEach((c) => {
      if (c.s.roh || c.s.technisch) return;
      const h = (c.s.k != null && S.feldFinden(c.s.k, req, key)) || S.feldFinden(c.s.label, req, key);
      if (!h) return;
      c.treffer = h.d.k;
      if (belegt.has(h.d.k)) return;
      /* Wörter oder Brüche in einer Zahlenspalte mit Skala („high“, „4/5“); Zahl, wenn höchstens jede fünfte Zelle nicht passt */
      if (h.d.typ === 'zahl' && c.typ !== 'zahl' && !c.gegeben && c.vals.length) {
        const sk = S.skalaVon(h.d, req), ok = c.vals.filter((v, j) => c.zahlen[j] || S.skalaLesen(v, sk)).length;
        if (ok && ok >= 0.8 * c.vals.length) c.typ = 'zahl';
      }
      if (h.art !== 'genau' && h.art !== 'schreibweise' && !passt(c, h.d)) return;
      zu.set(c.i, { r: h.d, art: h.art }); belegt.set(h.d.k, c.i);
    });
    const frei = (x, r) => !zu.has(x.i) && !(x.treffer && x.treffer !== r.k);
    req.forEach((r, ri) => {
      if (belegt.has(r.k)) return;
      let c = cols.find((x) => frei(x, r) && (r.typ === 'zahl' ? x.typ === 'zahl' : x.typ !== 'zahl'));
      if (!c && r.typ !== 'zahl' && ri === 0 && cols[0] && frei(cols[0], r)) c = cols[0];
      if (c) { zu.set(c.i, { r, art: 'typ' }); belegt.set(r.k, c.i); }
    });
    /* Spalten der Ausgabe */
    const keys = new Set(req.map((r) => r.k)), benutzt = new Set(); let ohneNr = 0;
    const spalten = cols.map((c) => {
      const z = zu.get(c.i);
      const lab = c.s.roh || c.s.technisch || !c.s.label || /^c\d+$/.test(c.s.label) ? '' : String(c.s.label).slice(0, 80);
      if (z) {
        benutzt.add(z.r.k);
        const typ = z.r.typ === 'zahl' ? 'zahl' : (['periode', 'auswahl'].includes(z.r.typ) ? z.r.typ : (c.gegeben === 'periode' ? 'periode' : 'text'));
        const von = String(c.s.k != null && c.s.k !== c.s.label && !lab ? c.s.k : (lab || c.s.k || ''));
        if (z.art !== 'genau' && !(z.art === 'typ' && (c.s.k === z.r.k || (!c.s.k && !lab))) && !S.wieBezeichnung(von, z.r, key)) { melde(add, 'hinweis', 'Spalte „{von}“ als „{nach}“ verwendet', { von: von.slice(0, 40), nach: { t: z.r.label || z.r.k, m: key, k: z.r.k } }, 'name'); stat.namen = (stat.namen || 0) + 1; }
        return { k: z.r.k, label: lab || tl(z.r.label || z.r.k), typ, opt: z.r.opt, sk: typ === 'zahl' ? S.skalaVon(z.r, req) : null, ord: c.ordinal };
      }
      const ohneName = !lab && (c.s.k == null || c.s.roh || c.s.technisch);
      if (ohneName && c.typ === 'zahl') { ohneNr++; }
      let k = c.s.k != null && /^[A-Za-z0-9_]{1,30}$/.test(String(c.s.k)) && !c.s.roh ? String(c.s.k) : (ohneName && c.typ === 'zahl' ? 'reihe' + ohneNr : slugK(lab || c.s.k, c.i));
      while (benutzt.has(k) || (keys.has(k) && !zu.has(c.i))) k += '_2';
      benutzt.add(k);
      if (!c.s.roh && m.daten.frei === 'zahl' && c.typ !== 'zahl' && c.vals.length) { melde(add, 'warnung', 'Spalte „{s}“ enthält keine Zahlen und erscheint nicht in der Grafik', { s: lab || k }, 'ignoriert'); stat.ignoriert = (stat.ignoriert || 0) + 1; }
      else if (!m.daten.frei && !c.s.roh) { melde(add, 'hinweis', 'Spalte „{s}“ zeigt dieses Modul nicht; sie bleibt in der Tabelle', { s: lab || k }, 'ignoriert'); stat.ignoriert = (stat.ignoriert || 0) + 1; }
      return { k, label: lab || (ohneName && c.typ === 'zahl' ? GS.tl(lang, 'Reihe {n}', { n: ohneNr }) : k), typ: c.gegeben === 'periode' ? 'periode' : (c.typ === 'zahl' ? 'zahl' : (c.gegeben === 'auswahl' ? 'auswahl' : 'text')), opt: c.s.opt, frei: true, ord: c.ordinal };
    });
    req.forEach((r) => { if (!belegt.has(r.k)) melde(add, /optional/i.test(r.label || '') ? 'hinweis' : 'warnung', 'Pflichtspalte „{s}“ fehlt', { s: { t: r.label || r.k, m: key, k: r.k } }); });
    /* Werte auf einer Achse 0 bis 100, die nur bis 10 (oder bis 1) reichen: auf die Achse umrechnen */
    spalten.forEach((sp, i) => {
      if (sp.typ !== 'zahl' || !sp.sk || sp.sk.min !== 0 || sp.sk.max !== 100) return;
      const zs = cols[i].zahlen.filter(Boolean); if (zs.length < 2 || zs.some((z) => z.einheit === '%' || z.n < 0)) return;
      const mx = GS.max(zs.map((z) => z.n));
      sp.faktor = mx <= 1 && zs.some((z) => !Number.isInteger(z.n)) ? 100 : (mx > 1 && mx <= 10 ? 10 : 0);
      if (sp.faktor) { melde(add, 'hinweis', 'Werte in Spalte „{s}“ reichen nur bis {m}; mit {f} auf die Skala 0 bis 100 umgerechnet', { s: sp.label, m: GS.fmtL(mx, S.stellen(mx), GS.sprache), f: sp.faktor }, 'wert'); stat.werte = (stat.werte || 0) + zs.length; }
    });
    /* Zeilen */
    let ausText = 0, leerZ = 0, platz = 0, platzV = ''; const falsch = {}, gewaehlt = {}, umger = {}, aussen = {}, mehr = {}, fremd = {};
    const zaehle = (o, s, v, x) => { const e = o[s] || (o[s] = { n: 0, v: String(v).trim().slice(0, 30), x }); e.n++; };
    const zeilen = [];
    zeilenRoh.slice(0, 2000).forEach((z) => {
      const row = spalten.map((sp, i) => {
        const v = z[i];
        if (sp.typ === 'zahl') {
          if (v === '' || v == null) return '';
          if (S.platzhalter(v)) { platz++; platzV = platzV || String(v).trim(); return ''; }
          let r = S.zahlLesen(v, fmt), wie = '';
          if (r && sp.sk) { const a = S.skalaZahl(r, sp.sk); if (a) { r = a; wie = a.wie; } }
          if (!r && sp.sk) { r = S.skalaLesen(v, sp.sk); wie = r ? r.wie : ''; }
          if (!r && sp.ord) { const o = S.ordinal(v); if (o != null) { r = { n: Math.round(o / 4 * smax * 100) / 100 }; wie = 'ordinal'; } }
          if (!r) { falsch[sp.label] = (falsch[sp.label] || 0) + 1; return ''; }
          if (wie) zaehle(umger, sp.label, v); else if (typeof v === 'string') ausText++;
          if (typeof v === 'string' && !wie && !fmt0 && S.mehrdeutig(v)) zaehle(mehr, sp.label, v, r.n);
          const n = sp.faktor ? Math.round(r.n * sp.faktor * 1000) / 1000 : r.n;
          if (sp.sk && (n < sp.sk.min || n > sp.sk.max)) zaehle(aussen, sp.label, v, sp.sk);
          return n;
        }
        if (sp.typ === 'auswahl') {
          const o = sp.opt || (req.find((x) => x.k === sp.k) || {}).opt;
          if (o) { const a = S.auswahlFinden(v, o, key); if (a !== undefined) { if (String(a) !== String(v)) gewaehlt[sp.label] = (gewaehlt[sp.label] || 0) + 1; return a; } if (v !== '' && v != null && !S.platzhalter(v)) zaehle(fremd, sp.label, v, o); }
        }
        return zelleText(v);
      });
      if (row.every((x) => x === '' || x == null)) { leerZ++; return; }
      zeilen.push(row);
    });
    /* eigene Auswahl einer freien Spalte bleibt (Schlüssel und Beschriftung, etwa [['kritisch', 'hoch']]) */
    spalten.forEach((s) => { const eigen = s.frei && Array.isArray(s.opt) && s.opt.length && s.opt.length <= 12 && s.opt.every((o) => Array.isArray(o) && o.length >= 2 && typeof o[0] === 'string' && typeof o[1] === 'string'); if (eigen) s.opt = s.opt.map((o) => [o[0].slice(0, 40), o[1].slice(0, 40)]); else delete s.opt; delete s.frei; delete s.sk; delete s.ord; delete s.faktor; });
    if (zeilenRoh.length > 2000) melde(add, 'warnung', 'Nur die ersten {n} Zeilen übernommen', { n: GS.fmt(2000, 0) });
    if (ausText) { melde(add, 'hinweis', ausText === 1 ? '1 Zahl aus Text gelesen (Schreibweise {f})' : '{n} Zahlen aus Text gelesen (Schreibweise {f})', { n: GS.fmt(ausText, 0), f: fmt === 'en' ? '1,234.5' : '1.234,5' }, 'wert'); stat.werte = (stat.werte || 0) + ausText; }
    if (platz) melde(add, 'hinweis', platz === 1 ? 'Platzhalter „{v}“ als leerer Wert übernommen' : '{n} Platzhalter wie „{v}“ als leere Werte übernommen', { n: GS.fmt(platz, 0), v: platzV.slice(0, 12) }, 'wert');
    Object.keys(umger).forEach((s) => { const e = umger[s]; melde(add, 'hinweis', e.n === 1 ? 'Wert „{v}“ in Spalte „{s}“ in eine Zahl umgerechnet' : '{n} Werte in Spalte „{s}“ in Zahlen umgerechnet (etwa „{v}“)', { n: GS.fmt(e.n, 0), s, v: e.v }, 'wert'); stat.werte = (stat.werte || 0) + e.n; });
    Object.keys(gewaehlt).forEach((s) => { melde(add, 'hinweis', gewaehlt[s] === 1 ? '1 Auswahlwert in Spalte „{s}“ zugeordnet' : '{n} Auswahlwerte in Spalte „{s}“ zugeordnet', { n: GS.fmt(gewaehlt[s], 0), s }, 'wert'); stat.werte = (stat.werte || 0) + gewaehlt[s]; });
    Object.keys(falsch).forEach((s) => melde(add, 'warnung', falsch[s] === 1 ? '1 Wert in Spalte „{s}“ ist keine Zahl und bleibt leer' : '{n} Werte in Spalte „{s}“ sind keine Zahlen und bleiben leer', { n: GS.fmt(falsch[s], 0), s }));
    Object.keys(fremd).forEach((s) => { const e = fremd[s]; melde(add, 'warnung', e.n === 1 ? 'Wert „{v}“ in Spalte „{s}“ passt zu keiner Auswahl ({o})' : '{n} Werte in Spalte „{s}“ passen zu keiner Auswahl ({o}), etwa „{v}“', { n: GS.fmt(e.n, 0), s, v: e.v, o: e.x.map((x) => x[0]).filter(Boolean).join(', ') }); });
    Object.keys(aussen).forEach((s) => { const e = aussen[s]; melde(add, 'warnung', e.n === 1 ? 'Wert „{v}“ in Spalte „{s}“ liegt außerhalb der Skala {a} bis {b}' : '{n} Werte in Spalte „{s}“ liegen außerhalb der Skala {a} bis {b}, etwa „{v}“', { n: GS.fmt(e.n, 0), s, v: e.v, a: e.x.min, b: e.x.max }); });
    Object.keys(mehr).forEach((s) => { const e = mehr[s]; melde(add, 'warnung', e.n === 1 ? 'Schreibweise von „{v}“ in Spalte „{s}“ ist mehrdeutig, als {z} gelesen' : 'Schreibweise von {n} Werten in Spalte „{s}“ ist mehrdeutig, etwa „{v}“ als {z} gelesen', { n: GS.fmt(e.n, 0), s, v: e.v, z: GS.fmtL(e.x, S.stellen(e.x), GS.sprache) }); });
    if (leerZ && zeilen.length) melde(add, 'hinweis', leerZ === 1 ? '1 leere Zeile übersprungen' : '{n} leere Zeilen übersprungen', { n: GS.fmt(leerZ, 0) });
    const nz = cols.filter((c, i) => spalten[i].typ === 'zahl'); opt.einheit = nz.length && nz.every((c) => c.einheit && c.einheit === nz[0].einheit) ? nz[0].einheit : '';
    stat.zeilen = zeilen.length; stat.spalten = spalten.length;
    return { spalten, zeilen };
  };

  /* ---------------------------------------------------------------- Felder */
  const RANG = { genau: 0, schreibweise: 1, bezeichnung: 2, synonym: 3, aehnlich: 4, umgehaengt: 4.5, liste: 5 };
  const istTextDef = (d) => !d.typ || d.typ === 'text' || d.typ === 'area';
  const ersterText = (defs) => (defs || []).find(istTextDef);
  /* Haupttext eines Eintrags (text, titel oder name, sonst das erste Textfeld) und Hauptwert (wert, sonst die erste Zahl) */
  const hauptText = (defs) => (defs || []).find((d) => ['text', 'titel', 'name'].includes(d.k) && istTextDef(d)) || ersterText(defs);
  const hauptZahl = (defs) => (defs || []).find((d) => d.k === 'wert' && d.typ === 'zahl') || (defs || []).find((d) => d.typ === 'zahl');
  const PERIODE = new Set(['von', 'bis', 'bei', 'heute']);
  const einheitGleich = (a, b) => { const x = (s) => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ''); return x(a) === x(b) || (x(b) === '%' && /^(pp\.?|pkt\.?|prozentpunkte?|percentagepoints?)$/.test(x(a))); };
  /* Quellenmarken der Assistenten: [1], [^1^], ([2]), 【4:0†source】 */
  S.marken = 0;
  S.ohneMarken = (s) => { const t = String(s).replace(/\s*\(\[\d{1,3}\]\)/g, '').replace(/\s*【[^】]{0,80}】/g, '').replace(/\s*\[\^?\d{1,3}(?:\s*[,–-]\s*\d{1,3})*\^?\](?!\()/g, ''); if (t !== s) S.marken++; return t; };
  /* Kommaliste in Feldern „(; getrennt)“: „41, 40.5, 41“ → „41;40.5;41“, „Core, Involved“ → „Core;Involved“ */
  const kommaListe = (d, s, fmt) => {
    if (!/;\s*getrennt|\(;/.test(d.label || '') || s.indexOf(';') >= 0 || s.indexOf('\n') >= 0 || s.indexOf(',') < 0) return null;
    const t = /,\s/.test(s) ? s.split(/\s*,\s+/) : (/\d/.test(s) ? null : s.split(/\s*,\s*/));
    if (!t || t.length < 2 || t.some((x) => !x.trim() || x.length > 80)) return null;
    const z = t.map((x) => S.zahlLesen(x.trim(), fmt));
    return t.map((x, i) => (z.every(Boolean) ? String(z[i].n) : x.trim())).join(';');
  };
  /* Felder eines Moduls lesen: Namen nach Schreibweise, Bezeichnung und Synonym zuordnen, Werte nach Typ prüfen,
     Listen mit eigenen Unterschlüsseln, Auswahlwerte und Symbole erkennen. Text auf einem Zahlenfeld wandert in den freien
     Haupttext, Zeitangaben („Q1 2026“, „2027-03-31“) werden den Zeitabschnitten zugeordnet, Skalenwörter umgerechnet.
     opt: { key, format, stat }; „12.500“ und „1,250“ werden immer als mehrdeutig gemeldet */
  GS.SZENE.reinigeFelder = (m, f, add, opt) => {
    opt = opt || {};
    const key = opt.key || m.key, fmt = opt.format || GS.inhalt, stat = opt.stat || {};
    const sammel = new Map(); let ausText = 0;
    /* gleiche Meldungen aus vielen Listeneinträgen einmal melden; v = [Einzahl, Mehrzahl mit {n}] */
    const sm = (id, sev, v, p, art) => { const x = sammel.get(id); if (x) x.n++; else sammel.set(id, { sev, v, p, art, n: 1 }); };
    const lab = (d) => ({ t: d.label || d.k, m: key, k: d.k });
    const werte = (n) => { stat.werte = (stat.werte || 0) + n; };
    const kurz = (v) => String(typeof v === 'object' ? JSON.stringify(v) : v).slice(0, 40);
    /* Zeitabschnitte für von, bis, bei und heute (Roadmap): aus dem gelieferten Feld zeitraum, sonst aus der Vorgabe */
    const zdef = (m.felder || []).find((d) => d.k === 'zeitraum' && d.typ === 'strs');
    let perioden = null;
    if (zdef) {
      const gk = f && typeof f === 'object' ? Object.keys(f).find((k) => { const h = S.feldFinden(k, m.felder, key); return h && h.d === zdef; }) : undefined;
      const v = gk !== undefined ? f[gk] : zdef.std;
      perioden = Array.isArray(v) ? v.filter((x) => prim(x) && x !== '').map((x) => String(x).trim()) : GS.strs(typeof v === 'string' ? kommaListe(zdef, v, fmt) || v : '');
    }
    const wert = (d, v, ort, eb) => {
      if (v === undefined || v === null) return undefined;
      switch (d.typ) {
        case 'liste': {
          let arr = v;
          if (!Array.isArray(arr)) {
            if (typeof v === 'object' && Object.keys(v).every((k) => v[k] && typeof v[k] === 'object')) arr = Object.values(v);
            else if (typeof v === 'object' && Object.keys(v).length && Object.keys(v).every((k) => prim(v[k]))) {
              const t0 = ersterText(d.sub), w0 = (d.sub || []).find((x) => x !== t0 && (x.typ === 'auswahl' || x.typ === 'zahl')) || (d.sub || []).find((x) => x !== t0);
              if (!t0 || !w0) { melde(add, 'warnung', 'Feld „{f}“ erwartet eine Liste, ignoriert', { f: lab(d) }); return undefined; }
              arr = Object.keys(v).map((k) => ({ [t0.k]: k, [w0.k]: v[k] }));
              melde(add, 'hinweis', '„{l}“ als Zuordnung aus Name und Wert geliefert, als Einträge übernommen', { l: lab(d) }, 'form'); stat.form = (stat.form || 0) + 1;
            }
            else if (typeof v === 'string' && v.trim()) arr = GS.strs(v);
            else { melde(add, 'warnung', 'Feld „{f}“ erwartet eine Liste, ignoriert', { f: lab(d) }); return undefined; }
          }
          const t = ersterText(d.sub); let ausTexten = 0;
          const items = arr.slice(0, 100).map((it) => {
            if (it == null) return null;
            if (Array.isArray(it)) { const o = {}; (d.sub || []).forEach((s, i) => { if (it[i] !== undefined) o[s.k] = it[i]; }); ausTexten++; return walk(d.sub, o, { d }); }
            if (typeof it === 'object') return walk(d.sub, it, { d });
            if (!t) return null;
            ausTexten++; return walk(d.sub, { [t.k]: it }, { d });
          }).filter(Boolean);
          if (ausTexten) { melde(add, 'hinweis', '„{l}“ als Liste von Texten geliefert, als Einträge übernommen', { l: lab(d) }, 'form'); stat.form = (stat.form || 0) + 1; }
          if (arr.length > 100) melde(add, 'warnung', 'Nur die ersten {n} Einträge von „{l}“ übernommen', { n: 100, l: lab(d) });
          stat.eintraege = (stat.eintraege || 0) + items.length;
          return items;
        }
        case 'zahl': {
          if (v === '') return '';
          const sk = S.skalaVon(d, eb.defs), ok = ort ? 'In „{l}“: ' : '', o0 = ort ? lab(ort.d) : '';
          const aussen = (n) => { if (sk && (n < sk.min || n > sk.max)) sm('aus|' + o0.k + '|' + d.k, 'warnung', [ok + '„{v}“ für {f} liegt außerhalb der Skala {a} bis {b}', ok + '{n} Werte für {f} liegen außerhalb der Skala {a} bis {b} (etwa „{v}“)'], { v: kurz(v), f: lab(d), l: o0, a: sk.min, b: sk.max }); };
          if (typeof v === 'number') { if (!isFinite(v)) return undefined; aussen(v); return v; }
          if (typeof v === 'string' && S.platzhalter(v)) { sm('platz|' + d.k, 'hinweis', ['Platzhalter „{v}“ für {f} als leerer Wert übernommen', '{n} Platzhalter für {f} als leere Werte übernommen'], { v: kurz(v.trim()), f: lab(d) }, 'wert'); return ''; }
          let z = typeof v === 'string' ? S.zahlLesen(v, fmt) : null, wie = '';
          if (z && sk) { const a = S.skalaZahl(z, sk); if (a) { z = { n: a.n, einheit: '' }; wie = 'skala'; } }
          if (!z && sk) { const a = S.skalaLesen(v, sk); if (a) { z = { n: a.n, einheit: '' }; wie = 'skala'; } }
          if (!z && perioden && PERIODE.has(d.k) && typeof v === 'string') { const p = S.periodePos(v, perioden, d.k); if (p != null) { z = { n: p, einheit: '' }; wie = 'periode'; } }
          if (z) {
            if (wie === 'periode') { sm('per|' + d.k, 'hinweis', ['Zeitangabe „{v}“ für {f} dem Zeitabschnitt zugeordnet', '{n} Zeitangaben für {f} den Zeitabschnitten zugeordnet (etwa „{v}“)'], { v: kurz(v), f: lab(d) }, 'wert'); werte(1); }
            else if (wie) { sm('skala|' + d.k, 'hinweis', ['„{v}“ für {f} auf die Skala {a} bis {b} umgerechnet', '{n} Werte für {f} auf die Skala {a} bis {b} umgerechnet (etwa „{v}“)'], { v: kurz(v), f: lab(d), a: sk.min, b: sk.max }, 'wert'); werte(1); }
            else ausText++;
            if (!wie && S.mehrdeutig(v)) sm('mehr|' + d.k, 'warnung', ['Schreibweise von „{v}“ für {f} ist mehrdeutig, als {z} gelesen', 'Schreibweise von {n} Werten für {f} ist mehrdeutig, etwa „{v}“ als {z} gelesen'], { v: kurz(v), f: lab(d), z: GS.fmtL(z.n, S.stellen(z.n), GS.sprache) });
            if (z.einheit) eb.einheiten[d.k] = z.einheit;
            aussen(z.n);
            return z.n;
          }
          sm('kz|' + o0.k + '|' + d.k, 'warnung', [ok + '„{v}“ für {f} ist keine Zahl und bleibt leer', ok + '{n} Werte für {f} sind keine Zahlen und bleiben leer (etwa „{v}“)'], { v: kurz(v), f: lab(d), l: o0 });
          return '';
        }
        case 'bool': {
          const b = S.bool(v); if (b !== undefined) { if (typeof v !== 'boolean') ausText++; return b; }
          sm('bool|' + d.k, 'warnung', ['Wert „{v}“ für {f} ist weder ja noch nein, ignoriert', '{n} Werte für {f} sind weder ja noch nein, ignoriert (etwa „{v}“)'], { v: kurz(v), f: lab(d) });
          return undefined;
        }
        case 'symbol': {
          if (v === '') return '';
          const s = S.symbolFinden(v);
          if (s) { if (s.ref !== String(v).trim()) { sm('sym|' + v + '|' + s.ref, 'hinweis', ['Symbol „{v}“ als „{b}“ gelesen', 'Symbol „{v}“ als „{b}“ gelesen ({n}-mal)'], { v: String(v).slice(0, 40), b: s.ref }, 'wert'); werte(1); } return s.ref; }
          /* ein Begriff, den diese Edition nicht kennt, bleibt eingetragen (andere Editionen zeigen ihn); sonst weglassen */
          if (/^[A-Za-z0-9_:-]{1,60}$/.test(String(v).trim())) { sm('symk|' + v, 'hinweis', ['Symbol „{v}“ ist hier unbekannt; es bleibt eingetragen, wird aber nicht gezeigt', 'Symbol „{v}“ ist hier unbekannt; es bleibt eingetragen, wird aber nicht gezeigt ({n}-mal)'], { v: String(v).slice(0, 40) }); return String(v).trim(); }
          sm('symx|' + v, 'hinweis', ['Symbol „{v}“ unbekannt, weggelassen', 'Symbol „{v}“ unbekannt, {n}-mal weggelassen'], { v: String(v).slice(0, 40) });
          return '';
        }
        case 'auswahl': {
          if (typeof v !== 'object' && String(v).trim() === '') return d.std !== undefined ? GS.clone(d.std) : undefined;
          const a = S.auswahlFinden(v, d.opt, key);
          if (a !== undefined) {
            const o = (d.opt || []).find((x) => x[0] === a);
            if (String(a) !== String(v) && !(o && S.wieOption(v, o, key))) { sm('opt|' + d.k + '|' + v + '|' + a, 'hinweis', ['Wert „{v}“ für {f} als „{o}“ gelesen', '{n}-mal „{v}“ für {f} als „{o}“ gelesen'], { v: String(v).slice(0, 40), f: lab(d), o: { t: o ? o[1] || o[0] : a, m: key, k: a } }, 'wert'); werte(1); }
            return a;
          }
          /* ein genannter Wert wird ersetzt: Warnung, damit die Bedeutung nicht unbemerkt kippt */
          sm('optx|' + d.k + '|' + v, 'warnung', ['Wert „{v}“ für {f} unbekannt, Standard gesetzt', 'Wert „{v}“ für {f} unbekannt, {n}-mal Standard gesetzt'], { v: String(typeof v === 'object' ? '…' : v).slice(0, 40), f: lab(d) });
          return d.std !== undefined ? GS.clone(d.std) : undefined;
        }
        case 'strs': {
          if (Array.isArray(v)) return S.ohneMarken(v.filter(prim).map((x) => GS.ohneTags(x).trim()).filter(Boolean).join(';')).slice(0, 2000);
          if (typeof v === 'object') return undefined;
          const s = GS.ohneTags(v), k = kommaListe(d, s, fmt);
          if (k) sm('komma|' + d.k, 'hinweis', ['Kommaliste in „{f}“ mit ; getrennt', 'Kommaliste in „{f}“ mit ; getrennt ({n}-mal)'], { f: lab(d) }, 'form');
          return S.ohneMarken(k || s).slice(0, 2000);
        }
        case 'area': return Array.isArray(v) ? S.ohneMarken(GS.ohneTags(v.filter(prim).map((x) => String(x == null ? '' : x)).join('\n'))).slice(0, 2000) : (typeof v === 'object' ? undefined : S.ohneMarken(GS.ohneTags(v)).slice(0, 2000));
        default: {
          if (typeof v === 'object') {
            if (Array.isArray(v) && v.every(prim)) return GS.ohneTags(v.map((x) => String(x == null ? '' : x)).join(v.every((x) => typeof x === 'number') ? ';' : '; ')).slice(0, 2000);
            melde(add, 'warnung', 'Feld „{f}“ enthält eine Struktur statt Text, ignoriert', { f: lab(d) });
            return undefined;
          }
          let s = S.ohneMarken(GS.ohneTags(v));
          const k = kommaListe(d, s, fmt); if (k) { s = k; sm('komma|' + d.k, 'hinweis', ['Kommaliste in „{f}“ mit ; getrennt', 'Kommaliste in „{f}“ mit ; getrennt ({n}-mal)'], { f: lab(d) }, 'form'); }
          if (s.length > 2000) melde(add, 'hinweis', 'Text in „{f}“ auf 2.000 Zeichen gekürzt', { f: lab(d) });
          return s.slice(0, 2000);
        }
      }
    };
    const istText = (v) => typeof v === 'string' && /[A-Za-zÄÖÜäöüß]{2}/.test(v) && !S.zahlLesen(v, fmt) && !S.platzhalter(v);
    const walk = (defs, src, ort) => {
      const out = {}; if (!src || typeof src !== 'object' || Array.isArray(src)) return out;
      const listen = (defs || []).filter((d) => d.typ === 'liste'), vergeben = new Map(), unbekannt = [], kand = [], eb = { einheiten: {}, defs };
      Object.keys(src).forEach((gk) => {
        const v = src[gk];
        let h = S.feldFinden(gk, defs, key);
        if (!h && Array.isArray(v) && v.length && listen.length === 1 && !(listen[0].k in src)) h = { d: listen[0], art: 'liste' };
        /* Angabe als Objekt, deren Teile mit ihrem Namen Felder ergeben: „after“: { likelihood, impact } → likelihood after, impact after */
        if (!h && v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length && Object.keys(v).length <= 12 && Object.keys(v).every((k) => prim(v[k]))) {
          const teile = Object.keys(v).map((k) => [k, S.feldFinden(k + ' ' + gk, defs, key) || S.feldFinden(gk + ' ' + k, defs, key)]);
          if (teile.every((t) => t[1] && t[1].d.typ !== 'liste')) {
            teile.forEach(([k, h2]) => kand.push({ gk: gk + '.' + k, v: v[k], h: { d: h2.d, art: 'aehnlich' }, ord: kand.length }));
            sm('flach|' + (ort ? ort.d.k : '') + '|' + gk, 'hinweis', ['„{f}“ als einzelne Angaben gelesen', '„{f}“ als einzelne Angaben gelesen ({n} Einträge)'], { f: gk }, 'form');
            return;
          }
        }
        if (!h) { if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) unbekannt.push(gk); return; }
        kand.push({ gk, v, h, ord: kand.length });
      });
      /* Text auf einem Zahlenfeld („goal“ ist Synonym von ziel, trägt aber den Namen des Ziels): in den freien Haupttext */
      const ht = hauptText(defs);
      if (ht && !kand.some((c) => c.h.d === ht)) {
        const c = kand.find((x) => x.h.d.typ === 'zahl' && x.h.art !== 'genau' && x.h.art !== 'schreibweise' && istText(x.v) && !S.skalaLesen(x.v, S.skalaVon(x.h.d, defs)) && !(perioden && PERIODE.has(x.h.d.k) && S.periodePos(x.v, perioden, x.h.d.k) != null));
        if (c) c.h = { d: ht, art: 'umgehaengt' };
      }
      kand.slice().sort((a, b) => RANG[a.h.art] - RANG[b.h.art]).forEach((c) => {
        if (vergeben.has(c.h.d.k)) { unbekannt.push(c.gk); return; }
        vergeben.set(c.h.d.k, { gk: c.gk, art: c.h.art, d: c.h.d, v: c.v, ord: c.ord });
      });
      /* Haupttext unter einem unbekannten Namen („Paket“, „Maßnahme“): die erste freie Textangabe des Eintrags */
      if (ort && ht && !vergeben.has(ht.k)) {
        const gk = unbekannt.find((k) => Object.prototype.hasOwnProperty.call(src, k) && istText(src[k]));
        if (gk) { unbekannt.splice(unbekannt.indexOf(gk), 1); vergeben.set(ht.k, { gk, art: 'umgehaengt', d: ht, v: src[gk], ord: Object.keys(src).indexOf(gk) - 0.5 }); }
      }
      /* Werte in der Reihenfolge der Antwort lesen und ablegen */
      [...vergeben.values()].sort((a, b) => a.ord - b.ord).forEach(({ gk, art, d, v }) => {
        if (art !== 'genau' && !S.wieBezeichnung(gk, d, key)) {
          if (ort) sm('name|' + ort.d.k + '|' + gk + '|' + d.k, 'hinweis', ['In „{l}“: „{von}“ als „{nach}“ gelesen', 'In „{l}“: „{von}“ als „{nach}“ gelesen ({n} Einträge)'], { l: lab(ort.d), von: gk, nach: lab(d) }, 'name');
          else melde(add, 'hinweis', 'Feld „{von}“ als „{nach}“ gelesen', { von: gk, nach: lab(d) }, 'name');
          stat.namen = (stat.namen || 0) + 1;
        }
        const r = wert(d, v, ort, eb);
        if (r !== undefined) { out[d.k] = r; if (!ort) stat.felder = (stat.felder || 0) + 1; }
      });
      /* Einheit aus dem Hauptwert („12,5 %“, „€4.2bn“) übernehmen, wenn die Ebene ein leeres Feld einheit hat */
      const ed = (defs || []).find((d) => d.k === 'einheit' && (!d.typ || d.typ === 'text')), hz = hauptZahl(defs), eH = hz ? eb.einheiten[hz.k] : null;
      if (ed && eH && (out.einheit == null || out.einheit === '')) { out.einheit = eH; sm('einh|' + (ort ? ort.d.k : '') + '|' + eH, 'hinweis', ['Einheit „{e}“ aus den Werten übernommen', 'Einheit „{e}“ aus den Werten übernommen ({n}-mal)'], { e: eH }, 'wert'); }
      /* Veränderung mit anderer Einheit als der Wert (+105 % bei €bn): als Text unter „Vergleich“, die Zahl entfällt */
      const dd = vergeben.get('delta');
      if (dd && dd.d.typ === 'zahl' && hz && hz.k !== 'delta' && typeof out.delta === 'number' && eb.einheiten.delta != null && !einheitGleich(eb.einheiten.delta, out.einheit != null && out.einheit !== '' ? out.einheit : eH || '')) {
        const dt = (defs || []).find((x) => x.k === 'deltaText'), frei = dt && (out.deltaText == null || out.deltaText === ''), vl = GS.nums(typeof out.verlauf === 'string' ? out.verlauf : '').length > 1;
        if (frei) out.deltaText = String(dd.v).trim().slice(0, 40);
        out.delta = '';
        const l0 = ort ? 'In „{l}“: ' : '', p0 = { l: ort ? lab(ort.d) : '', v: kurz(dd.v), t: dt ? lab(dt) : '' };
        if (frei && vl) sm('dE|' + (ort ? ort.d.k : ''), 'hinweis', [l0 + 'Veränderung „{v}“ hat eine andere Einheit als der Wert und steht als Text unter „{t}“', l0 + '{n} Veränderungen haben eine andere Einheit als der Wert und stehen als Text unter „{t}“ (etwa „{v}“)'], p0, 'wert');
        else sm('dEx|' + (ort ? ort.d.k : ''), 'warnung', [l0 + 'Veränderung „{v}“ hat eine andere Einheit als der Wert und erscheint nicht; tragen Sie sie in der Einheit des Werts ein', l0 + '{n} Veränderungen haben eine andere Einheit als der Wert und erscheinen nicht (etwa „{v}“); tragen Sie sie in der Einheit des Werts ein'], p0);
      }
      unbekannt.forEach((gk) => {
        stat.ignoriert = (stat.ignoriert || 0) + 1;
        if (ort) {
          /* ignorierter Text, während der Haupttext des Eintrags leer bleibt: Warnung */
          const leer = ht && (out[ht.k] == null || out[ht.k] === '') && src[gk] != null && src[gk] !== '';
          sm('unb|' + ort.d.k + '|' + gk + (leer ? '|!' : ''), leer ? 'warnung' : 'hinweis', ['In „{l}“: Angabe „{f}“ unbekannt, ignoriert', 'In „{l}“: Angabe „{f}“ unbekannt, in {n} Einträgen ignoriert'], { l: lab(ort.d), f: gk }, 'ignoriert');
        } else melde(add, 'hinweis', 'Feld „{f}“ gibt es im Modul {m} nicht, ignoriert', { f: gk, m: { t: m.name, m: key } }, 'ignoriert');
      });
      return out;
    };
    const out = walk(m.felder, f || {}, null);
    /* Achsentitel, die zur anderen Achse passen („x axis: Likelihood“, das Modul zeigt die Wahrscheinlichkeit senkrecht): tauschen */
    const klassen = (s) => { const o = new Set(); S.woerter(s).forEach((w) => { o.add(w); (SYN[w] || []).forEach((x) => o.add(x)); }); return o; };
    const fk = new Set(); const sammle = (defs) => (defs || []).forEach((d) => { fk.add(norm(d.k)); sammle(d.sub); }); sammle(m.felder); ((m.daten && m.daten.spalten) || []).forEach((d) => fk.add(norm(d.k)));
    [['xTitel', 'yTitel'], ['xAchse', 'yAchse']].forEach(([a, b]) => {
      const da = (m.felder || []).find((d) => d.k === a), db = (m.felder || []).find((d) => d.k === b);
      if (!da || !db || typeof out[a] !== 'string' || typeof out[b] !== 'string' || !out[a] || !out[b]) return;
      const std = (d) => { const s = new Set(); [d.std, GS.I18N.roh('en', String(d.std || ''), key, true)].forEach((t) => klassen(t || '').forEach((x) => s.add(x))); return s; };
      const sa = std(da), sb = std(db), ka = klassen(out[a]), kb = klassen(out[b]), hat = (p, q) => [...p].some((x) => q.has(x) && fk.has(x));
      if (hat(ka, sb) && !hat(ka, sa) && hat(kb, sa) && !hat(kb, sb)) {
        const t = out[a]; out[a] = out[b]; out[b] = t;
        melde(add, 'hinweis', 'Achsentitel getauscht: „{x}“ steht waagerecht, „{y}“ senkrecht, wie das Modul die Werte zeigt', { x: out[a].slice(0, 30), y: out[b].slice(0, 30) }, 'wert');
      }
    });
    sammel.forEach((x) => melde(add, x.sev, x.n > 1 ? x.v[1] : x.v[0], Object.assign({ n: GS.fmt(x.n, 0) }, x.p), x.art));
    if (ausText) { melde(add, 'hinweis', ausText === 1 ? '1 Angabe aus Text gelesen (Zahl oder Ja/Nein)' : '{n} Angaben aus Text gelesen (Zahl oder Ja/Nein)', { n: GS.fmt(ausText, 0) }, 'wert'); werte(ausText); }
    return out;
  };

  /* ---------------------------------------------------------------- Prüfung der Szene */
  const TYPWORT = {
    knoten: 'knoten node card karte box kasten entity system service komponente component',
    text: 'text label beschriftung textblock paragraph absatz heading',
    rechteck: 'rechteck rect rectangle flaeche panel block',
    kreis: 'kreis circle dot punkt',
    ellipse: 'ellipse oval',
    linie: 'linie line',
    pfeil: 'pfeil arrow pfeillinie',
    kante: 'kante edge connector verbinder verbindung link connection',
    container: 'container zone bereich grenze group gruppe boundary region area cluster frame rahmen',
    symbol: 'symbol icon piktogramm',
    zaehler: 'zaehler counter zahl number kpi metric count',
    hinweisfeld: 'hinweisfeld hinweis callout note notiz infobox',
    diagramm: 'diagramm chart diagram grafik modul module',
    legende: 'legende legend'
  };
  const wort = (tab) => { const o = {}; Object.keys(tab).forEach((k) => tab[k].split(' ').forEach((w) => { if (!o[w]) o[w] = k; })); return o; };
  const TYPEN = wort(TYPWORT);
  const ARTEN = wort({ standard: 'standard default normal', fokus: 'fokus focus highlight main primary', extern: 'extern external thirdparty', person: 'person user human actor mensch', datenspeicher: 'datenspeicher database datastore db storage datenbank speicher', kritisch: 'kritisch critical danger alert', hinweis: 'hinweis note hint info', grenze: 'grenze boundary border trust', bereich: 'bereich area region zone group', bahn: 'bahn lane swimlane' });
  const GROESSEN = wort({ titel: 'titel title heading h1', untertitel: 'untertitel subtitle h2', text: 'text body normal standard medium', label: 'label caption', klein: 'klein small xs', zahl: 'zahl number kpi figure', gross: 'gross large big huge xl hero' });
  const EFFEKTE = wort({ einblenden: 'einblenden fade fadein appear erscheinen', wachsen: 'wachsen grow scale zoom', zeichnen: 'zeichnen draw stroke', gleiten: 'gleiten slide fly flyin move', aufdecken: 'aufdecken reveal wipe unveil', zaehlen: 'zaehlen count countup', pfad: 'pfad path motion', sofort: 'sofort instant none immediately cut' });
  const LAYOUT = wort({ frei: 'frei free absolute manual', raster: 'raster grid tabelle table matrix', graph: 'graph flow network auto dag diagram flowchart', reihe: 'reihe row horizontal', spalte: 'spalte column vertical stack', kreis: 'kreis circle radial ring' });
  const FARBWORT = wort({ gut: 'green gruen gut', warnung: 'amber yellow gelb orange', kritisch: 'red rot', muted: 'grey gray grau muted', primary: 'primary leitfarbe blue blau', accent: 'accent akzent' });
  GS.SZENE.pruefen = (roh) => {
    const issues = []; const add = (sev, msg, v, p, art) => issues.push({ sev, msg, v: v || msg, p, art });
    const txt = (v, max) => { if (v == null) return ''; let s = typeof v === 'string' ? v : (typeof v === 'number' ? String(v) : (Array.isArray(v) ? v.filter(prim).join('\n') : '')); s = GS.ohneTags(s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')); if (s.length > (max || 600)) { s = s.slice(0, max || 600); melde(add, 'hinweis', 'Text gekürzt'); } return s; };
    const num = (v, lo, hi, std) => { if (v == null || v === '') return std; const z = S.zahlLesen(v, 'en'); const n = z ? z.n : GS.num(v); return isFinite(n) ? GS.clamp(n, lo, hi) : std; };
    const id = (v, i) => { const s = String(v == null || typeof v === 'object' ? '' : v).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40); return s || 'e' + (i + 1); };
    const farbe = (v) => {
      if (v == null || v === '' || typeof v === 'object') return undefined;
      const s = String(v).trim(); if (S.ROLLEN.includes(s) || /^reihe[1-8]$/.test(s) || /^stufe[0-5]$/.test(s)) return s;
      const n = norm(s), r = (n.match(/^(?:reihe|serie|series)([1-8])$/) || [])[1], st = (n.match(/^(?:stufe|level|step)([0-5])$/) || [])[1];
      if (r) return 'reihe' + r; if (st) return 'stufe' + st;
      const rolle = GS.ROLLEN.find((x) => norm(x[0]) === n || norm(x[1]) === n || norm(GS.I18N.roh('en', x[1], null, true)) === n);
      const w = rolle ? rolle[0] : FARBWORT[n];
      if (w) { melde(add, 'hinweis', 'Farbe „{f}“ als Farbrolle „{r}“ gelesen', { f: s.slice(0, 20), r: w }, 'wert'); return w; }
      melde(add, 'hinweis', 'Farbe „{f}“ ist keine Farbrolle, ersetzt durch Leitfarbe', { f: s.slice(0, 20) }); return 'primary';
    };
    const sym = (v) => { if (!v) return undefined; const r = S.symbolFinden(v); if (r) { if (r.ref !== String(v).trim()) melde(add, 'hinweis', 'Symbol „{v}“ als „{b}“ gelesen', { v: String(v).slice(0, 40), b: r.ref }, 'wert'); return r.ref; } melde(add, 'hinweis', 'Symbol „{s}“ unbekannt, weggelassen', { s: String(v).trim().slice(0, 60) }); return undefined; };
    const ids = (v) => (Array.isArray(v) ? v : (v == null ? [] : String(v).split(/[;,\s]+/))).filter(prim).map((x) => String(x).replace(/[^A-Za-z0-9_-]/g, '')).filter(Boolean).slice(0, 200);
    const nachWort = (v, tab, std, was) => { if (v == null || v === '' || typeof v === 'object') return std; const n = norm(v); if (tab[n]) { return tab[n]; } if (was) melde(add, 'hinweis', was, { a: String(v).slice(0, 30) }); return std; };
    if (!roh || typeof roh !== 'object' || Array.isArray(roh)) { const e = new Error(GS.t('Die Szene ist kein Objekt.')); e.vorlage = 'Die Szene ist kein Objekt.'; throw e; }
    const out = { layout: {}, elemente: [], schritte: [] };
    const R = km(roh), hol = (m, namen) => { const x = nimm(m, namen); return x ? x.v : undefined; };
    let L = hol(R, ['layout', 'anordnung', 'arrangement']); L = L == null ? {} : L;
    const LM = typeof L === 'object' && !Array.isArray(L) ? km(L) : {};
    const artRoh = String(typeof L === 'string' ? L : (hol(LM, ['art', 'typ', 'type', 'kind', 'mode']) || 'frei'));
    const art = artRoh.toLowerCase(), artN = LAYOUT[norm(artRoh)];
    if (S.LAYOUTS[art]) out.layout.art = art;
    else if (artN) { out.layout.art = artN; melde(add, 'hinweis', 'Anordnung „{a}“ als „{b}“ gelesen', { a: artRoh.slice(0, 30), b: artN }, 'wert'); }
    else { out.layout.art = 'frei'; melde(add, 'hinweis', 'Unbekannte Anordnung „{a}“, frei verwendet', { a: art.slice(0, 30) }); }
    out.layout.richtung = /unten|down|vertikal|vertical|tb|td/i.test(String(hol(LM, ['richtung', 'direction', 'dir', 'orientation']) || '')) ? 'unten' : 'rechts';
    out.layout.spalten = num(hol(LM, ['spalten', 'columns', 'cols']), 1, 24, 3); out.layout.zeilen = num(hol(LM, ['zeilen', 'rows']), 1, 24, 2);
    const zen = hol(LM, ['zentrum', 'center', 'centre', 'hub']); out.layout.zentrum = zen ? id(zen, 0) : undefined; out.layout.abstand = num(hol(LM, ['abstand', 'gap', 'spacing']), 0, 200, 30);
    const elsRoh = hol(R, ['elemente', 'elements', 'items', 'nodes', 'bausteine']);
    const els = Array.isArray(elsRoh) ? elsRoh : [];
    if (!els.length) melde(add, 'warnung', 'Die Szene enthält keine Elemente.');
    const seen = new Set();
    els.slice(0, 400).forEach((e, i) => {
      if (!e || typeof e !== 'object' || Array.isArray(e)) return;
      const E = km(e), h = (namen) => hol(E, namen);
      const typRoh = String(h(['typ', 'type', 'baustein']) || 'text');
      let typ = typRoh.toLowerCase();
      if (!S.TYPEN[typ]) typ = TYPEN[norm(typRoh)] || typ.replace('zone', 'container').replace('bereich', 'container').replace('grenze', 'container').replace('pfeillinie', 'pfeil').replace('verbinder', 'kante').replace('icon', 'symbol').replace('karte', 'knoten');
      if (!S.TYPEN[typ]) { melde(add, 'hinweis', 'Baustein „{t}“ unbekannt, als Text übernommen', { t: typRoh.slice(0, 30) }); typ = 'text'; }
      let eid = id(h(['id', 'kennung', 'key']), i); while (seen.has(eid)) eid += '_'; seen.add(eid);
      const o = { id: eid, typ };
      const t1 = h(['text', 'label', 'beschriftung', 'title', 'titel_', 'name']); if (t1 != null) o.text = txt(t1);
      const t2 = h(['untertext', 'subtext', 'subtitle', 'untertitel', 'description', 'beschreibung', 'detail']); if (t2 != null) o.untertext = txt(t2);
      [['titel', ['titel']], ['praefix', ['praefix', 'prefix', 'vorsatz']], ['suffix', ['suffix', 'nachsatz', 'unit', 'einheit']], ['hinweis', ['hinweis', 'tooltip', 'tip', 'hint']]].forEach(([k, namen]) => { const x = h(namen); if (x != null) o[k] = txt(x); });
      ['x', 'y', 'b', 'h', 'x2', 'y2'].forEach((k) => { if (e[k] != null) o[k] = num(e[k], -20, 120, 0); });
      const br = h(['breite', 'width', 'colspan', 'span', 'w']), ho = h(['hoehe', 'height', 'rowspan']);
      if (br != null && o.b == null && out.layout.art === 'frei') o.b = num(br, 0, 120, 20);
      if (ho != null && o.h == null && out.layout.art === 'frei') o.h = num(ho, 0, 120, 10);
      const sp = h(['spalte', 'column', 'col']), ze = h(['zeile', 'row']);
      if (sp != null) o.spalte = num(sp, 1, 24, 1); if (ze != null) o.zeile = num(ze, 1, 24, 1);
      o.breite = num(br, 1, 24, 1); o.hoehe = num(ho, 1, 24, 1);
      const fa = h(['farbe', 'color', 'colour', 'fill']); if (fa != null) o.farbe = farbe(fa);
      const ra = h(['rand', 'border', 'stroke', 'outline']); if (ra != null) o.rand = farbe(ra);
      const sy = h(['symbol', 'icon']); if (sy) o.symbol = sym(sy);
      const ar = h(['art', 'kind', 'variante', 'variant', 'style']); if (ar) { const a = String(ar).toLowerCase(); o.art = S.ARTEN.includes(a) ? a : nachWort(ar, ARTEN, 'standard', 'Art „{a}“ unbekannt, Standard verwendet'); }
      const gr = h(['groesse', 'size']); if (gr) { const g = String(gr).toLowerCase(); o.groesse = S.GROESSEN.includes(g) ? g : nachWort(gr, GROESSEN, 'text'); }
      const fe = h(['fett', 'bold']); if (fe != null) o.fett = S.bool(fe) !== undefined ? S.bool(fe) : !!fe;
      const au = h(['ausrichtung', 'align', 'alignment']); if (au) o.ausrichtung = /mitte|center|centre/i.test(au) ? 'center' : /rechts|right/i.test(au) ? 'right' : 'left';
      const st = h(['strich', 'dash', 'linestyle', 'linienart']); if (st) o.strich = /punkt|dot/i.test(st) ? 'dot' : /fein/i.test(st) ? 'fein' : /gestrichelt|dash/i.test(st) ? 'dash' : undefined;
      const vo = h(['von', 'from', 'source', 'start']), na = h(['nach', 'to', 'target', 'end', 'ziel']);
      if (vo) o.von = id(vo, 0); if (na) o.nach = id(na, 0);
      const en = h(['enthaelt', 'contains', 'children', 'members', 'kinder']); if (en) o.enthaelt = ids(en);
      const el = h(['eltern', 'parent']); if (el) o.eltern = id(el, 0);
      const an = h(['animation', 'effekt', 'effect']); if (an) { const a = String(an).toLowerCase(); o.animation = S.EFFEKTE.includes(a) ? a : nachWort(an, EFFEKTE, undefined); }
      const we = h(['wert', 'value', 'zahl']); if (we != null && typeof we !== 'object') o.wert = num(we, -1e15, 1e15, 0);
      const de = h(['dezimalen', 'decimals', 'dec']); if (de != null) o.dezimalen = num(de, 0, 4, 0);
      if (typ === 'diagramm') {
        const mk = String(h(['modul', 'module']) || '').trim(); const m = GS.MODULE[mk];
        if (!m || mk === 'szene' || mk === 'lagebild') { melde(add, 'warnung', 'Diagramm mit unbekanntem Modul „{m}“ weggelassen', { m: mk.slice(0, 30) }); seen.delete(eid); return; }
        o.modul = mk; o.felder = GS.SZENE.reinigeFelder(m, h(['felder', 'fields']) || {}, add); o.daten = GS.SZENE.reinigeDaten(m, h(['daten', 'data']), add);
      }
      if (typ === 'legende') { const le = h(['eintraege', 'entries', 'items']); o.eintraege = (Array.isArray(le) ? le : []).slice(0, 12).map((x) => ({ text: txt(x && (x.text || x.label), 80), farbe: farbe(x && (x.farbe || x.color)) || 'primary' })); }
      out.elemente.push(o);
    });
    const known = new Set(out.elemente.map((e) => e.id));
    out.elemente.forEach((e) => {
      if ((e.typ === 'kante' || ((e.typ === 'linie' || e.typ === 'pfeil') && (e.von || e.nach))) && (!known.has(e.von) || !known.has(e.nach))) { if (e.typ === 'kante') melde(add, 'warnung', 'Kante „{k}“ verweist auf unbekannte Elemente', { k: e.id }); else melde(add, 'hinweis', 'Pfeil „{k}“ verweist auf unbekannte Elemente und wird nicht gezeichnet', { k: e.id }); }
      if (e.enthaelt) e.enthaelt = e.enthaelt.filter((x) => known.has(x));
    });
    const stRoh = hol(R, ['schritte', 'steps']);
    const st = Array.isArray(stRoh) ? stRoh : [];
    st.slice(0, 40).forEach((s, i) => {
      if (!s || typeof s !== 'object' || Array.isArray(s)) { if (typeof s === 'string') out.schritte.push({ titel: GS.tmg('szene', 'Schritt {n}', { n: i + 1 }), text: txt(s, 500), zeige: [], verberge: [], hebe: [] }); return; }
      const Q = km(s), q = (namen) => hol(Q, namen);
      const o = { titel: txt(q(['titel', 'title', 'heading', 'name', 'ueberschrift']), 160) || GS.tmg('szene', 'Schritt {n}', { n: i + 1 }), text: txt(q(['text', 'caption', 'bildunterschrift', 'description', 'beschreibung', 'narration']), 500), zeige: ids(q(['zeige', 'show', 'reveal', 'einblenden', 'add'])).filter((x) => known.has(x)), verberge: ids(q(['verberge', 'hide', 'remove', 'ausblenden'])).filter((x) => known.has(x)), hebe: ids(q(['hebe', 'highlight', 'emphasize', 'hervorheben', 'focus'])).filter((x) => known.has(x)) };
      const an = q(['animation', 'effekt', 'effect']); if (an) { const a = String(an).toLowerCase(); if (S.EFFEKTE.includes(a)) o.animation = a; else { const b = nachWort(an, EFFEKTE, undefined); if (b) o.animation = b; } }
      const ka = q(['kamera', 'camera', 'zoom']);
      if (ka) { if (typeof ka === 'string') o.kamera = /^(voll|full|all|gesamt|overview|alles|total)$/i.test(ka.trim()) ? 'voll' : (known.has(id(ka, 0)) ? id(ka, 0) : undefined); else if (typeof ka === 'object') o.kamera = { x: num(ka.x, 0, 100, 0), y: num(ka.y, 0, 100, 0), b: num(ka.b != null ? ka.b : ka.w, 5, 100, 100), h: num(ka.h, 5, 100, 100) }; }
      const be = q(['bewege', 'move', 'verschiebe']);
      if (Array.isArray(be)) o.bewege = be.slice(0, 50).filter((b) => b && known.has(id(b.id, 0))).map((b) => ({ id: id(b.id, 0), x: num(b.x, -20, 120, 0), y: num(b.y, -20, 120, 0) }));
      out.schritte.push(o);
    });
    return { szene: out, issues };
  };
})();

/* ---------------------------------------------------------------- Aufbau */
GS.modul({
  key: 'szene', gruppe: 'frei', name: 'Freie Szene (Szenensprache)', symbol: 'architektur',
  kurz: 'Neue Darstellung aus Bausteinen der Szenensprache; ' + GS.ASSISTENT + ' kann sie direkt liefern.',
  felder: [],
  plaene: [['std', 'Schritte der Szene'], ['alles', 'Alles auf einmal']],
  beispiel: {
    titel: 'Ein Agent erhält nur die Rechte, die der Auftrag braucht, und verliert sie danach', untertitel: 'Freie Szene: Lebenszyklus der Rechte eines KI-Agenten', quelle: 'Beispiel der Szenensprache',
    szene: {
      layout: { art: 'raster', spalten: 4, zeilen: 2 },
      elemente: [
        { id: 'auftrag', typ: 'knoten', text: 'Auftrag', untertext: 'Nutzerin beauftragt den Agenten', symbol: 'mensch', spalte: 1, zeile: 1 },
        { id: 'pruef', typ: 'knoten', text: 'Richtlinie prüft', untertext: 'Welche Werkzeuge, welche Daten?', symbol: 'pruefung', spalte: 2, zeile: 1 },
        { id: 'token', typ: 'knoten', text: 'Rechte auf Zeit', untertext: 'Token für 5 Minuten', symbol: 'geheimnis', art: 'fokus', spalte: 3, zeile: 1 },
        { id: 'arbeit', typ: 'knoten', text: 'Agent arbeitet', untertext: 'jede Aktion protokolliert', symbol: 'agent', spalte: 4, zeile: 1 },
        { id: 'entzug', typ: 'knoten', text: 'Rechte erlöschen', untertext: 'automatisch, ohne Zutun', symbol: 'gesperrt', art: 'kritisch', spalte: 4, zeile: 2 },
        { id: 'zaehl', typ: 'zaehler', wert: 0, text: '0', praefix: 'Dauerhafte Rechte: ', spalte: 1, zeile: 2, breite: 2, groesse: 'untertitel' },
        { id: 'k1', typ: 'kante', von: 'auftrag', nach: 'pruef' }, { id: 'k2', typ: 'kante', von: 'pruef', nach: 'token' }, { id: 'k3', typ: 'kante', von: 'token', nach: 'arbeit' }, { id: 'k4', typ: 'kante', von: 'arbeit', nach: 'entzug', text: 'nach Ablauf' }
      ],
      schritte: [
        { titel: 'Auftrag', zeige: ['auftrag'] }, { titel: 'Prüfung', zeige: ['k1', 'pruef'], hebe: ['pruef'] }, { titel: 'Rechte auf Zeit', zeige: ['k2', 'token'], hebe: ['token'] },
        { titel: 'Arbeit', zeige: ['k3', 'arbeit'] }, { titel: 'Entzug', zeige: ['k4', 'entzug', 'zaehl'], hebe: ['entzug', 'zaehl'], kamera: 'voll' }
      ]
    }
  },
  async build(g, B) {
    if (!g.szene) return B.warnung('Keine Szene hinterlegt.');
    let r; try { r = GS.SZENE.pruefen(g.szene); } catch (e) { return B.warnung(e.vorlage || e.message); }
    r.issues.filter((x) => x.sev === 'warnung').forEach((x) => B.warnung(x.v || x.msg, GS.SZENE.werteIn(x.p, GS.sprache)));
    await GS.SZENE.bauen(r.szene, B);
  }
});

GS.SZENE.bauen = async (S, B) => {
  const T = B.T, box = B.box, lab = B.fs('label');
  const els = S.elemente, byId = new Map(els.map((e) => [e.id, e]));
  const L = S.layout, R = new Map();
  const pct = (e) => ({ x: box.x + (e.x || 0) / 100 * box.w, y: box.y + (e.y || 0) / 100 * box.h, w: (e.b != null ? e.b : 20) / 100 * box.w, h: (e.h != null ? e.h : 10) / 100 * box.h });
  const nonEdge = els.filter((e) => e.typ !== 'kante' && !((e.typ === 'linie' || e.typ === 'pfeil') && e.von));
  const inCont = new Set(); els.filter((e) => e.typ === 'container').forEach((c) => (c.enthaelt || []).forEach((x) => inCont.add(x)));
  const nodeSize = (e) => {
    if (e.typ === 'knoten') return GS.knotenMass(B, e, { w: GS.clamp(GS.textW(e.text || '', lab, 700, T) + 60 + (e.symbol ? 54 : 0), 200, 300) });
    if (e.typ === 'kreis') return { w: 120, h: 120 }; if (e.typ === 'symbol') return { w: 72, h: 72 };
    if (e.typ === 'zaehler') return { w: 360, h: GS.FS.zahl * 1.5 };
    const w = Math.min(420, GS.textW(e.text || '', lab, 400, T) + 50); return { w: Math.max(160, w), h: B.mass(e.text || '', lab, 400, Math.max(160, w) - 40).h + 40 };
  };
  if (L.art === 'frei') nonEdge.forEach((e) => R.set(e.id, pct(e)));
  else if (L.art === 'raster') {
    const C = L.spalten, Rr = L.zeilen, gap = L.abstand || 30, cw = (box.w - gap * (C - 1)) / C, ch = (box.h - gap * (Rr - 1)) / Rr;
    let auto = 0;
    nonEdge.forEach((e) => {
      if (e.typ === 'container' && !e.spalte) return;
      const c = (e.spalte || (auto % C) + 1) - 1, r = (e.zeile || Math.floor(auto / C) + 1) - 1; if (!e.spalte) auto++;
      const x = box.x + c * (cw + gap), y = box.y + r * (ch + gap), w = e.breite * cw + (e.breite - 1) * gap, h = e.hoehe * ch + (e.hoehe - 1) * gap;
      const sz = nodeSize(e), fullH = e.typ === 'container' || e.typ === 'diagramm' || e.typ === 'rechteck' || e.typ === 'hinweisfeld';
      R.set(e.id, fullH ? { x, y, w, h } : { x, y: y + (h - Math.min(h, sz.h)) / 2, w, h: Math.min(h, Math.max(sz.h, 60)) });
    });
  } else if (L.art === 'reihe' || L.art === 'spalte') {
    const list = nonEdge.filter((e) => e.typ !== 'container' && e.typ !== 'legende'), n = Math.max(1, list.length), gap = L.abstand || 40;
    list.forEach((e, i) => { if (L.art === 'reihe') { const w = (box.w - gap * (n - 1)) / n, sz = nodeSize(e); R.set(e.id, { x: box.x + i * (w + gap), y: box.y + (box.h - sz.h) / 2, w, h: e.typ === 'diagramm' ? box.h : sz.h }); } else { const h = (box.h - gap * (n - 1)) / n; R.set(e.id, { x: box.x + box.w * 0.1, y: box.y + i * (h + gap), w: box.w * 0.8, h }); } });
  } else if (L.art === 'kreis') {
    const z = L.zentrum && byId.has(L.zentrum) ? L.zentrum : (nonEdge[0] || {}).id;
    const ring = nonEdge.filter((e) => e.id !== z && e.typ !== 'container' && e.typ !== 'legende'), n = Math.max(1, ring.length);
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    if (z) { const sz = nodeSize(byId.get(z)); R.set(z, { x: cx - sz.w / 2, y: cy - sz.h / 2, w: sz.w, h: sz.h }); }
    ring.forEach((e, i) => { const a = i / n * 2 * Math.PI - Math.PI / 2, sz = nodeSize(e); R.set(e.id, { x: cx + Math.cos(a) * (box.w / 2 - sz.w / 2 - 10) - sz.w / 2, y: cy + Math.sin(a) * (box.h / 2 - sz.h / 2 - 4) - sz.h / 2, w: sz.w, h: sz.h }); });
  } else if (L.art === 'graph') {
    const nodes = nonEdge.filter((e) => e.typ !== 'container' && e.typ !== 'legende');
    const contOf = new Map(); els.filter((e) => e.typ === 'container').forEach((c) => (c.enthaelt || []).forEach((x) => contOf.set(x, c.id)));
    const spec = { richtung: L.richtung === 'unten' ? 'DOWN' : 'RIGHT', abstand: 46, ebenenAbstand: 90,
      knoten: nodes.map((e) => Object.assign({ id: e.id, parent: contOf.get(e.id) || null }, nodeSize(e))),
      kanten: els.filter((e) => (e.typ === 'kante' || e.typ === 'pfeil' || e.typ === 'linie') && byId.has(e.von) && byId.has(e.nach)).map((e) => ({ id: e.id, von: e.von, nach: e.nach, label: GS.kantenLabel(B, e.text, 150) })),
      gruppen: els.filter((e) => e.typ === 'container').map((c) => ({ id: c.id, kopf: 60, parent: contOf.get(c.id) || null })) };
    const lay = await GS.graphLayoutPasst(spec, box, { richtungFrei: true });
    const LL = GS.einpassen(lay, box);
    LL.nodes.forEach((r, k) => R.set(k, r)); LL.groups.forEach((r, k) => R.set(k, r));
    S._kanten = LL.edges;
  }
  /* Container ohne eigene Lage: Hülle um Inhalt */
  els.filter((e) => e.typ === 'container' && !R.has(e.id)).forEach((c) => {
    const m = (c.enthaelt || []).map((x) => R.get(x)).filter(Boolean); if (!m.length) return;
    const x0 = GS.min(m.map((r) => r.x)) - 24, y0 = GS.min(m.map((r) => r.y)) - 56, x1 = GS.max(m.map((r) => r.x + r.w)) + 24, y1 = GS.max(m.map((r) => r.y + r.h)) + 24;
    R.set(c.id, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  });
  /* Schrittzuordnung */
  const stOf = new Map(), ausOf = new Map(), efStep = new Map();
  (S.schritte || []).forEach((s, i) => { s.zeige.forEach((x) => { if (!stOf.has(x)) { stOf.set(x, i); if (s.animation) efStep.set(x, s.animation); } }); s.verberge.forEach((x) => { if (!ausOf.has(x)) ausOf.set(x, i); }); B.schritt(i, s.titel); if (s.hebe.length) B.hebe(i, s.hebe.map((x) => 'el:' + x)); });
  const hatSchritte = (S.schritte || []).length > 0;
  const order = els.slice().sort((a, b) => (a.typ === 'container' ? -1 : 0) - (b.typ === 'container' ? -1 : 0) || ((a.typ === 'kante' ? 1 : 0) - (b.typ === 'kante' ? 1 : 0)));
  for (const e of order) {
    const i0 = B.root.els.length, sub = B.sub(box, 'el:' + e.id + '/');
    const r = R.get(e.id);
    const fill = e.farbe, base = { st: 0 };
    const tip = e.hinweis ? GS.tip(e.hinweis, []) : undefined;
    switch (e.typ) {
      case 'knoten': if (r) GS.knotenZeichnen(sub, { id: e.id, text: e.text, untertext: e.untertext, symbol: e.symbol, art: e.art || 'standard', tip }, r, base, { align: e.ausrichtung }); break;
      case 'text': if (r) sub.text({ id: 't', x: r.x, y: r.y, w: r.w, h: r.h, text: e.text || '', size: B.fs(e.groesse || 'text'), weight: e.fett || e.groesse === 'titel' ? 700 : 400, color: fill || (e.groesse === 'titel' ? 'title' : 'text'), align: e.ausrichtung || 'left', tip }); break;
      case 'rechteck': case 'hinweisfeld': if (r) {
        const f = e.typ === 'hinweisfeld' ? (fill || 'hinweis') : (fill || 'flaeche');
        sub.rect({ id: 'f', x: r.x, y: r.y, w: r.w, h: r.h, fill: f, stroke: e.rand, sw: e.rand ? 3 : 0, dash: e.strich, rx: 6, tip });
        if (e.text) sub.text({ id: 't', x: r.x + 18, y: r.y + 14, w: r.w - 36, h: r.h - 28, text: e.text, size: B.fs(e.groesse || 'label'), color: GS.auf(GS.farbe(T, f) || T.c.bg, T), weight: e.fett ? 700 : 400, align: e.ausrichtung || 'left', va: 'middle' });
      } break;
      case 'kreis': case 'ellipse': if (r) {
        const f = fill || 'primary';
        if (e.typ === 'kreis') sub.circle({ id: 'f', cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: Math.min(r.w, r.h) / 2, fill: f, stroke: e.rand, sw: e.rand ? 3 : 0, tip }); else sub.ellipse({ id: 'f', cx: r.x + r.w / 2, cy: r.y + r.h / 2, rx: r.w / 2, ry: r.h / 2, fill: f, stroke: e.rand, sw: e.rand ? 3 : 0, tip });
        if (e.text) sub.text({ id: 't', x: r.x + r.w * 0.15, y: r.y, w: r.w * 0.7, h: r.h, text: e.text, size: B.fs(e.groesse || 'label'), weight: 700, color: GS.auf(GS.farbe(T, f), T), align: 'center', va: 'middle' });
      } break;
      case 'symbol': if (r) sub.icon({ id: 'i', x: r.x + (r.w - Math.min(r.w, r.h)) / 2, y: r.y + (r.h - Math.min(r.w, r.h)) / 2, s: Math.min(r.w, r.h), ref: e.symbol || 'ziel', color: fill, tip }); break;
      case 'zaehler': if (r) sub.text({ id: 't', x: r.x, y: r.y, w: r.w, h: r.h, text: (e.praefix || '') + GS.fmt(e.wert || 0, e.dezimalen || 0) + (e.suffix || ''), size: B.fs(e.groesse || 'zahl'), weight: 700, color: fill || 'title', align: e.ausrichtung || 'left', va: 'middle', zahl: { wert: e.wert || 0, dec: e.dezimalen || 0, praefix: e.praefix || '', suffix: e.suffix || '' }, ef: 'zaehlen', tip }); break;
      case 'container': if (r) {
        const gr = e.art !== 'bereich' && e.art !== 'bahn';
        sub.rect({ id: 'f', x: r.x, y: r.y, w: r.w, h: r.h, fill: gr ? null : (fill || 'panel3'), stroke: gr ? (e.rand || fill || 'grenze') : (e.rand || 'line'), sw: gr ? 3 : 2, dash: gr ? (e.strich || 'dash') : e.strich, rx: 8, dim: false, sem: { kind: 'container', id: e.id, text: e.text }, tip });
        if (e.text) sub.text({ id: 't', x: r.x + 18, y: r.y + 12, w: r.w - 36, text: e.text, size: lab, weight: 700, color: gr ? GS.textFarbe(GS.farbe(T, e.rand || fill || 'grenze'), T) : 'muted', maxLines: 1, dim: false });
      } break;
      case 'diagramm': if (r) {
        const m = GS.MODULE[e.modul]; const g2 = { id: 'szene-' + e.id, modul: e.modul, felder: e.felder || {}, daten: e.daten || null };
        if (m) { (m.felder || []).forEach((f) => { if (g2.felder[f.k] === undefined && f.std !== undefined) g2.felder[f.k] = GS.clone(f.std); }); const sb = B.sub(r, 'el:' + e.id + '/', g2, GS.clamp(Math.min(r.w / 1700, r.h / 800) * 1.3, 0.75, 1)); sb.plan = 'alles'; try { await m.build(GS.Zeichenschutz.begrenze(g2).g, sb); } catch (err) { B.warnung('Diagramm {id}: {f}', { id: e.id, f: err.message }); } }
        else GS.Zeichenschutz.kasten(B.sub(r, 'el:' + e.id + '/', g2, 1), r, GS.tg(GS.Zeichenschutz.TEXTE.unbekannt));
      } break;
      case 'legende': if (r) { let lx = r.x; (e.eintraege || []).forEach((it, j) => { const c = GS.farbe(T, it.farbe); sub.rect({ id: 'm' + j, x: lx, y: r.y + 6, w: 22, h: 22, fill: c }); const t = sub.text({ id: 't' + j, x: lx + 30, y: r.y + 4, text: it.text, size: B.fs('label'), color: 'muted' }); lx += 30 + t.w + 36; }); } break;
      case 'linie': case 'pfeil': case 'kante': {
        const a = R.get(e.von), b = R.get(e.nach);
        let pts = null, label = null;
        if (S._kanten && S._kanten.get(e.id)) { const k = S._kanten.get(e.id); pts = k.pts; label = k.label; }
        else if (a && b) pts = e.typ === 'kante' ? GS.route(a, b, {}) : (() => { const ca = [a.x + a.w / 2, a.y + a.h / 2], cb = [b.x + b.w / 2, b.y + b.h / 2]; return GS.route(a, b, { mode: Math.abs(cb[0] - ca[0]) > Math.abs(cb[1] - ca[1]) ? 'h' : 'v' }); })();
        else if (e.x != null && e.x2 != null) pts = [[box.x + e.x / 100 * box.w, box.y + (e.y || 0) / 100 * box.h], [box.x + e.x2 / 100 * box.w, box.y + (e.y2 != null ? e.y2 : e.y || 0) / 100 * box.h]];
        if (!pts) break;
        if (e.text && !label) {
          const m = GS.polyPunkt(pts, 0.5), lw = GS.kantenLabel(B, e.text, 150);
          const horiz = pts.length === 2 && Math.abs(pts[0][1] - pts[1][1]) < 4;
          let ly = m[1] - lw.h - 4;
          if (horiz && a && b && Math.abs(pts[1][0] - pts[0][0]) < lw.w + 16) {
            const oben = Math.min(a.y, b.y) - lw.h - 8;
            const x0 = m[0] - lw.w / 2 - 4, x1 = m[0] + lw.w / 2 + 4, y0 = oben, y1 = oben + lw.h;
            const trifft = (q) => x0 < q.x + q.w && x1 > q.x && y0 < q.y + q.h && y1 > q.y;
            const blockiert = els.some((o) => {
              if (o.id === e.von || o.id === e.nach || o.id === e.id) return false;
              const q = R.get(o.id); if (!q) return false;
              if (o.typ === 'container') return !!o.text && trifft({ x: q.x + 18, y: q.y + 12, w: Math.min(Math.max(0, q.w - 36), GS.textW(o.text, lab, 700, T)), h: lab * T.font.lh });
              return trifft(q);
            });
            ly = blockiert ? Math.max(a.y + a.h, b.y + b.h) + 8 : oben;
          }
          label = { x: m[0] - lw.w / 2, y: ly, w: lw.w, h: lw.h };
        }
        GS.kanteZeichnen(sub, { id: e.id, von: e.von, nach: e.nach, text: e.text, dash: e.strich }, { pts, label }, base, { stroke: fill || 'lineStrong', arrow: e.typ === 'linie' ? null : 'end' });
      } break;
    }
    const st = hatSchritte ? (stOf.has(e.id) ? stOf.get(e.id) : 0) : 0, ef = e.animation || efStep.get(e.id);
    B.root.els.slice(i0).forEach((x, j) => { x.st = st; x.ord = j * 0.01 + (e.typ === 'kante' ? 1 : 0); if (ef && (!x.ef || x.ef === 'einblenden' || ef === 'sofort')) x.ef = ef; if (ausOf.has(e.id)) x.aus = ausOf.get(e.id); x.sz = e.id; });
  }
  /* Bewegungen und Kamera */
  (S.schritte || []).forEach((s, i) => {
    (s.bewege || []).forEach((b) => {
      const r = R.get(b.id); if (!r) return;
      const nx = box.x + b.x / 100 * box.w, ny = box.y + b.y / 100 * box.h, dx = nx - r.x, dy = ny - r.y;
      B.root.els.filter((x) => x.sz === b.id).forEach((x) => { const c = GS.clone(x); delete c.zv; GS.verschieben(c, dx, dy); const keys = { rect: ['x', 'y'], text: ['x', 'y'], icon: ['x', 'y'], image: ['x', 'y'], circle: ['cx', 'cy'], ellipse: ['cx', 'cy'], line: ['x1', 'y1', 'x2', 'y2'], poly: ['pts'], path: ['segs'] }[x.t] || []; x.zv = x.zv || {}; x.zv[i] = Object.fromEntries(keys.map((k) => [k, c[k]])); });
      r.x = nx; r.y = ny;
    });
    if (s.kamera) {
      let k = null;
      if (s.kamera === 'voll') k = 'voll';
      else if (typeof s.kamera === 'string') { const r = R.get(s.kamera); if (r) { const w = Math.max(r.w * 1.6, 400), h = w * B.H / B.W; k = { x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h }; } }
      else { const w = s.kamera.b / 100 * box.w, h = w * B.H / B.W; k = { x: box.x + s.kamera.x / 100 * box.w, y: box.y + s.kamera.y / 100 * box.h, w, h }; }
      if (k) B.root.stepKamera[i] = k;
    }
  });
  (S.schritte || []).forEach((s, i) => { if (s.text) { /* Bildunterschrift je Schritt */ B.root.stepText = B.root.stepText || {}; B.root.stepText[i] = s.text; } });
};
