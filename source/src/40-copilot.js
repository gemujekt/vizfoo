/* Vizfoo · KI-Brücke (Anzeigename GS.ASSISTENT, Standard „p&c“)
   Der Assistent liefert Inhalte, Daten und Szenen als JSON, nie Code. Das Studio erzeugt Anweisung, Wissensdatei und Aufträge,
   übernimmt Antworten fehlertolerant, prüft jede Angabe gegen das Modulregister und berichtet, was es angepasst hat.
   Sprachen: Der Dialog folgt der Oberfläche (GS.t). Anweisung, Wissensdatei und Aufträge folgen der Sprache der Grafiken
   (GS.inhalt) und werden erst beim Aufruf erzeugt; die Schlüssel des Formats (modul, titel, felder …) bleiben deutsch.
   Antworten werden in beiden Sprachen gelesen, unabhängig von der Einstellung.
   Keine Netzwerkzugriffe. */
'use strict';

(() => {
  const A = GS.App, esc = GS.esc, S = GS.SZENE, norm = S.norm;
  const CP = GS.CP = {};
  const $ = (s, r) => (r || document).querySelector(s);

  /* ================================================================ Sprache der Aufträge */
  CP.lang = (l) => (GS.I18N.gueltig(l) ? l : GS.inhalt);
  /* Texte für den Assistenten: eigenes Wörterbuch _pc (siehe i18n/en-ui-pc.js), damit allgemeine Einträge anderer Bereiche
     (etwa „Symbol“ in der Oberfläche) die Anweisung nicht verändern; Bezeichnungen der Module über ihren Schlüssel */
  const L = (lang, s, p, key) => GS.tl(lang, s, p, key || '_pc');
  /* Name im Satz in einer festen Sprache (GS.imSatz folgt der Oberfläche) */
  CP.imSatz = (lang, gross) => {
    const T = GS.EDITION.texte;
    const t = lang === 'de' || !lang ? (T.produktImSatz != null ? T.produktImSatz : GS.NAME) : ((T[lang] && T[lang].produktImSatz) || GS.NAME);
    return gross ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  };
  const P = (lang) => ({ produkt: CP.imSatz(lang), Produkt: CP.imSatz(lang, true), name: GS.NAME, assistent: GS.ASSISTENT });
  const mName = (k, lang) => L(lang, GS.MODULE[k].name, null, k);

  /* ================================================================ Beschreibung der Module */
  CP.typ = (f, lang) => {
    lang = CP.lang(lang);
    switch (f.typ) {
      case 'zahl': return L(lang, 'Zahl');
      case 'bool': return 'true|false';
      case 'area': return L(lang, 'Absatz');
      case 'strs': return L(lang, 'Begriffe "A;B;C"');
      case 'symbol': return L(lang, 'Symbol');
      case 'grafik': return L(lang, 'Grafik-id');
      case 'auswahl': return (f.opt || []).map((o) => o[0]).filter((x) => x !== '').join('|');
      default: return '';
    }
  };
  CP.feld = (f, lang) => {
    if (f.typ === 'liste') return f.k + '[]{' + (f.sub || []).map((x) => CP.feld(x, lang)).join(', ') + '}';
    const t = CP.typ(f, lang);
    return f.k + (t ? ':' + t : '');
  };
  CP.spalten = (m, lang) => {
    lang = CP.lang(lang);
    if (!m.daten) return '';
    const sp = (m.daten.spalten || []).map((s) => s.k + (s.typ && s.typ !== 'text' ? ':' + (s.typ === 'auswahl' ? (s.opt || []).map((o) => o[0]).join('|') : s.typ) : ''));
    if (m.daten.frei) sp.push(L(lang, 'weitere Spalten:{t} (je Spalte eine Reihe)', { t: m.daten.frei }));
    return sp.join(', ');
  };
  CP.signatur = (key, lang) => {
    lang = CP.lang(lang);
    const m = GS.MODULE[key]; if (!m) return '';
    if (key === 'szene') return L(lang, 'szene: {layout, elemente[], schritte[]} (siehe Szenensprache)');
    if (key === 'folie') return 'felder: ' + (m.felder || []).map((x) => CP.feld(x, lang)).join('; ') + '  ·  ' + L(lang, 'teile[]: je Feld eine Grafik {feld:1..n, modul, titel (kurze Zwischenüberschrift), felder, daten, massstab:1|0.9|0.8|0.75|0.6|0.5}; Titel, Quelle und Kennzeichnung stehen an der Folie');
    const f = (m.felder || []).map((x) => CP.feld(x, lang)).join('; ');
    const d = CP.spalten(m, lang);
    return (f ? 'felder: ' + f : '') + (f && d ? '  ·  ' : '') + (d ? 'daten.spalten: ' + d : '');
  };
  CP.beispiel = (key, lang) => {
    const m = GS.MODULE[key]; if (!m) return null;
    const b = GS.beispielVon(key, CP.lang(lang)) || {};
    const o = { modul: key, titel: b.titel || '', untertitel: b.untertitel || undefined, quelle: b.quelle || undefined, kennzeichnung: b.kennzeichnung != null ? b.kennzeichnung : 'beispiel' };
    const l2 = CP.lang(lang);
    if (b.felder && Object.keys(b.felder).length) o.felder = b.felder;
    else {
      /* ohne Felder im Beispiel: Vorgaben, in der Sprache des Beispiels (wie GS.neueGrafik) */
      const std = {}; (m.felder || []).forEach((f) => { if (f.std !== undefined && f.std !== '' && f.typ !== 'liste') std[f.k] = GS.clone(f.std); });
      if (l2 !== 'de') GS.I18N.texte(key, { felder: std }, (x) => { const v = GS.I18N.roh(l2, x, key, true); return v === x ? GS.I18N.zahlText(x, l2) : v; });
      if (Object.keys(std).length) o.felder = std;
    }
    if (b.daten) o.daten = b.daten;
    /* Bezeichnungen der Auswahlwerte in Datenspalten in der Sprache des Beispiels (die Werte selbst bleiben Schlüssel) */
    if (b.daten && l2 !== 'de' && (b.daten.spalten || []).some((x) => x && Array.isArray(x.opt))) o.daten = Object.assign({}, b.daten, { spalten: b.daten.spalten.map((x) => (x && Array.isArray(x.opt) ? Object.assign({}, x, { opt: x.opt.map((y) => (Array.isArray(y) && typeof y[1] === 'string' ? [y[0], L(l2, y[1], null, key)].concat(y.slice(2)) : y)) }) : x)) });
    if (b.szene) o.szene = b.szene;
    /* Folie: zwei Teile als Muster (Darstellung links, Textblock rechts) */
    if (key === 'folie') {
      const d = CP.beispiel('balken', lang) || {}, t = CP.beispiel('textblock', lang) || {};
      if (!o.quelle && d.quelle) o.quelle = d.quelle;
      o.teile = [{ feld: 1, modul: 'balken', titel: L(l2, 'Rangfolge'), felder: d.felder, daten: d.daten }, { feld: 2, modul: 'textblock', titel: L(l2, 'Einordnung'), felder: t.felder }];
    }
    return o;
  };

  /* ================================================================ Regeln, Format, Anweisung (Inhaltssprache beim Aufruf) */
  CP.REGELN = [
    'Antworte ausschließlich mit einem einzigen JSON-Codeblock im Format unten, ohne Text davor oder danach.',
    'Du lieferst Inhalt, Daten, Struktur und Animationsschritte; {produkt} übernimmt Gestaltung, Anordnung und Animation. Schreibe nie Programmcode, HTML, SVG oder Farbwerte.',
    'Jede Grafik hat einen Aussage-Titel: ein vollständiger Satz mit der Kernaussage, höchstens 110 Zeichen. "untertitel" sagt, was gezeigt wird (Größe, Einheit, Zeitraum). "quelle" ist Pflicht, sobald Zahlen vorkommen.',
    'Erfinde keine Zahlen und keine Bewertungen. Fehlt Material, setze erkennbar runde Platzhalter (10, 50 %), schreibe im Untertitel "Annahme" und setze "kennzeichnung": "annahme". Werte: beispiel, annahme, vorschlag, einordnung oder leer bei belegten Zahlen.',
    'Zahlen in "daten" und in Feldern vom Typ Zahl als JSON-Zahl mit Punkt (12.5). In Texten deutsche Formate: 1.234,5; 12,5 %; 5,6 Mio. Euro.',
    'Keine Geviertstriche, stattdessen Doppelpunkt, Komma oder Klammer. Keine Wörter in Großbuchstaben außer Abkürzungen. Keine Organisations- oder Personennamen erfinden.',
    'Nutze nur Modulschlüssel, Feldnamen und Auswahlwerte aus dem Katalog. Lass Felder weg, die du nicht sicher füllen kannst; das Studio setzt sinnvolle Standards.',
    'Passt kein Modul, nutze "modul": "szene" mit der Szenensprache. Verbinder sind immer rechtwinklig; mehrere Quellen mit einem Ziel laufen über eine gemeinsame Sammelschiene, das ordnet das Studio selbst an.',
    'Animation: Plane die Schritte so, dass jeder Schritt genau einen Gedanken zeigt. "schritte" enthält je Schritt "titel" und "text" (ein bis zwei Sätze Bildunterschrift für Präsentation, Video und Lesefassung).',
    'Übernimm die Auftragskennung aus dem Auftrag unverändert in das Feld "auftrag".'
  ];
  CP.regeln = (lang) => { lang = CP.lang(lang); return CP.REGELN.map((r) => L(lang, r, P(lang))); };
  CP.format = (lang) => {
    lang = CP.lang(lang); const t = (s) => JSON.stringify(L(lang, s));
    return '{\n  "format": "' + GS.FORMAT + '", "schema": "' + GS.SCHEMA + '", "auftrag": "GS-…",\n  "grafiken": [\n    { "modul": "saeulen", "titel": ' + t('Aussage-Titel als Satz') + ', "untertitel": ' + t('Was, Einheit, Zeitraum') + ',\n      "quelle": "…", "kennzeichnung": "annahme",\n      "felder": { "einheit": "%" },\n      "daten": { "spalten": [{"k":"kategorie","label":' + t('Quartal') + ',"typ":"text"},{"k":"wert","label":' + t('Quote') + ',"typ":"zahl"}],\n                 "zeilen": [["Q1 2026", 42.5], ["Q2 2026", 57]] },\n      "schrittplan": "reihe",\n      "schritte": [{ "titel": ' + t('Ausgangslage') + ', "text": ' + t('Bildunterschrift') + ' }] }\n  ]\n}';
  };
  Object.defineProperty(CP, 'FORMAT', { get: () => CP.format() });
  CP.SZENE_KURZ = (lang) => {
    lang = CP.lang(lang);
    return L(lang, 'Szenensprache ("modul": "szene", Feld "szene"):') + '\n' +
      L(lang, '- layout.art: {arten}; raster mit spalten, zeilen; graph mit richtung rechts|unten; kreis mit zentrum', { arten: Object.keys(S.LAYOUTS).join('|') }) + '\n' +
      L(lang, '- elemente[]: id, typ ({typen}), text, untertext, symbol, art ({arten}), spalte, zeile, breite, hoehe (raster) oder x, y, b, h in Prozent (frei), von, nach (kante), enthaelt[] (container), wert, praefix, suffix (zaehler), groesse ({groessen}), farbe (Farbrolle), animation ({effekte}), modul, felder, daten (diagramm)', { typen: Object.keys(S.TYPEN).join('|'), arten: S.ARTEN.join('|'), groessen: S.GROESSEN.join('|'), effekte: S.EFFEKTE.join('|') }) + '\n' +
      L(lang, '- schritte[]: titel, text, zeige[], verberge[], hebe[], animation, kamera ("voll" oder Element-id), bewege[{id, x, y}]') + '\n' +
      L(lang, '- Farbrollen: {rollen}, reihe1 bis reihe{r} (Datenreihen), stufe0 bis stufe{s} (Abstufung)', CP.farbrollen());
  };
  /* Farbrollen für die Kurzfassung: benannte Rollen ohne die Reihen, dazu so viele Reihen und Stufen, wie jede Gestaltung der Edition
     unterscheidet (die Szenensprache liest reihe1 bis reihe8 und stufe0 bis stufe5; darüber wiederholen sich die Farben) */
  CP.farbrollen = () => {
    const th = Object.values(GS.THEMES), min = (f, std) => (th.length ? Math.min(...th.map((T) => (Array.isArray(T[f]) && T[f].length) || std)) : std);
    return { rollen: S.ROLLEN.filter((r) => !/^reihe\d+$/.test(r)).join(', '), r: GS.clamp(min('series', 6), 1, 8), s: GS.clamp(min('seq', 6) - 1, 0, 5) };
  };
  CP.SYMBOLE = () => GS.BEGRIFFE.slice().sort().join(', ');
  /* Beispielbegriffe für die Anweisung: nur, was die Edition kennt */
  CP.symbolBeispiele = () => ['schutz', 'identitaet', 'cloud', 'daten', 'risiko', 'erkennung', 'gruppe', 'team', 'protokoll', 'dokument', 'server', 'agent'].filter((b) => GS._begriffSet.has(b)).slice(0, 6).join(', ');
  CP.katalogKurz = (lang) => {
    lang = CP.lang(lang);
    return GS.GRUPPEN.map((gr) => {
      const keys = GS.MODUL_ORDER.filter((k) => GS.MODULE[k].gruppe === gr[0]);
      return L(lang, gr[1]) + ': ' + keys.join(', ');
    }).join('\n');
  };
  /* Hinweise zu weniger bekannten Schlüsseln (Schlüssel, kurzer Zweck); neue Module hier ergänzen, Anweisung unter 7.900 Zeichen halten */
  CP.HINWEISE = [['faecher', 'Prognose mit Szenarien'], ['kernbotschaft', 'Pyramidenprinzip'], ['optionen', 'Bewertung'], ['kontrollkarte', 'Regelkarte'], ['umfeld', 'PESTEL'], ['issuetree', 'Problembaum'], ['strategiekaskade', 'wo spielen, wie gewinnen'], ['kostenkurve', 'Kosten je Wirkung'], ['time', 'Anwendungsportfolio'], ['topo', 'Höhenlinien aus x, y, Wert'], ['lorenz', 'Gini'], ['dreieck', 'Ternär'], ['zyklus', 'Radial'], ['index', 'Basis 100'], ['kumuliert', 'CFD'], ['upset', 'Schnittmengen'], ['quantilpunkte', 'Unsicherheit'], ['verweildauer', 'Überlebenskurve'], ['kachelkarte', 'Bundesländer, EU'], ['hops', 'Ausgänge nacheinander'], ['schaetzplot', 'Unterschied mit Intervall'], ['forest', 'Metaanalyse'], ['pfadbuendel', 'Monte-Carlo mit Schwelle'], ['kalibrierung', 'Prognosegüte'], ['roc', 'Modellgüte, AUC'], ['abtest', 'A/B-Test'], ['haeufigkeiten', 'Bayes als Symbolfeld'], ['aehnlichkeit', 'MDS-Karte'], ['zerlegung', 'Trend, Saison, Rest'], ['pvm', 'Preis, Menge, Mix'], ['skalierung', 'Potenzgesetz log-log'], ['sensitivitaet', 'Elastizität je Treiber'], ['wachstumsbilanz', 'Quick Ratio'], ['eventstudie', 'abnormale Rendite'], ['prozessvarianten', 'Prozess-Mining'], ['folie', 'mehrere Teile, s. Katalog'], ['paarvergleich', 'AHP'], ['halbkreis', 'Sitze und Koalitionen'], ['robustheit', 'Szenarien, Bedauern'], ['kerzen', 'OHLC'], ['qqplot', 'Normalverteilung prüfen'], ['rangrennen', 'Bar Chart Race'], ['marey', 'Durchläufe je Station'], ['rose', 'Polarflächen'], ['einflussmatrix', 'Vester-Rollen'], ['netzwerk', 'Gruppen, Brücken'], ['kreiskarte', 'Dorling'], ['fieberkurve', 'Pufferverbrauch'], ['morphkasten', 'Zwicky'], ['prognosen', 'Prognosen gegen Ist'], ['takt', 'Häufigkeit als Takt'], ['eintag', 'Geschichte als ein Tag']];
  CP.hinweisZeile = (lang) => {
    lang = CP.lang(lang);
    return L(lang, 'Wahl des Moduls, Hinweise zu weniger bekannten Schlüsseln:') + ' ' + CP.HINWEISE.filter((h) => GS.MODULE[h[0]]).map((h) => h[0] + (h[1] ? ' (' + L(lang, h[1]) + ')' : '')).join(', ') + '.';
  };
  CP.katalogName = (lang) => L(CP.lang(lang), '{name}-Modulkatalog', { name: GS.NAME });
  CP.anweisung = (lang) => {
    lang = CP.lang(lang); const p = P(lang);
    return L(lang, 'Rolle: Du bereitest Grafiken für {produkt} vor. Das Studio setzt dein JSON in gestaltete, animierte und interaktive Grafiken um und exportiert sie als HTML, Video, PowerPoint, PDF und draw.io.', p) + '\n\n' +
      L(lang, 'Regeln:') + '\n' + CP.regeln(lang).map((r, i) => (i + 1) + '. ' + r).join('\n') + '\n\n' +
      L(lang, 'Format:') + '\n' + CP.format(lang) + '\n\n' +
      L(lang, 'Module (Schlüssel). Zweck, Feldnamen, Datenspalten und Beispiele stehen in der Wissensdatei "{datei}"; lies dort nach, bevor du ein Modul füllst:', { datei: CP.katalogName(lang) }) + '\n' + CP.katalogKurz(lang) + '\n\n' +
      CP.hinweisZeile(lang) + '\n\n' +
      L(lang, 'Feldtypen: ohne Angabe kurzer Text; Zahl als JSON-Zahl; true|false; a|b|c genau einer der Werte; Begriffe als Text "A;B;C"; Symbol als Begriff (zum Beispiel {symbole}).', { symbole: CP.symbolBeispiele() }) + '\n\n' +
      L(lang, 'Ablauf: Wenn Aussage, Zielgruppe oder Material unklar sind, stelle zuerst höchstens drei kurze Rückfragen. Sonst liefere direkt das JSON. Prüfe vor der Ausgabe: Titel ist eine Aussage, Zahlen stammen aus dem Material, Schlüssel stimmen mit dem Katalog überein.');
  };

  CP.wissensdatei = (lang) => {
    lang = CP.lang(lang);
    const plan = (m, k) => (m.plaene || []).map((p) => p[0] + ' (' + L(lang, p[1], null, k) + ')').join(', ');
    let h = '# ' + L(lang, '{name}: Modulkatalog für {assistent}', P(lang)) + '\n\n' +
      L(lang, 'Stand {v}  ·  {n} Module in {g} Gruppen. Diese Datei beschreibt jedes Modul mit Zweck, Feldern, Datenspalten, Animationsplänen und einem vollständigen Beispiel. Verwende genau diese Schlüssel und Feldnamen.', { v: GS.VERSION, n: GS.MODUL_ORDER.length, g: GS.GRUPPEN.length }) + '\n\n' +
      '## ' + L(lang, 'Regeln') + '\n\n' + CP.regeln(lang).map((r, i) => (i + 1) + '. ' + r).join('\n') + '\n\n## ' + L(lang, 'Format') + '\n\n```json\n' + CP.format(lang) + '\n```\n\n' +
      '## ' + L(lang, 'Allgemeine Felder jeder Grafik') + '\n\n' + [
        L(lang, '- `modul`: Schlüssel aus diesem Katalog'), L(lang, '- `titel`: Aussage-Titel als Satz'), L(lang, '- `untertitel`: was gezeigt wird'), L(lang, '- `quelle`: Herkunft der Zahlen'), L(lang, '- `fussnote`: optionale Anmerkung'),
        L(lang, '- `kennzeichnung`: {w}', { w: GS.KENNZEICHNUNG.map((k) => k[0] || L(lang, 'leer')).join(', ') }), '- `format`: ' + Object.keys(GS.FORMATE).join(', '), L(lang, '- `platz`: nur bei Folienanteilen (Format {f}), Platz auf der 16:9-Folie: {p}; `massstab` {m} verkleinert die Inhalte, damit mehr in den Anteil passt', { m: GS.MASSSTAB.join(', '), f: Object.keys(GS.FORMATE).filter((k) => GS.FORMATE[k].folie).join(', '), p: Object.keys(GS.PLATZ).join(', ') }),
        L(lang, '- `schrittplan`: Animationsplan des Moduls (siehe Modul)'), L(lang, '- `schritte[]`: je Schritt `titel` und `text` als Bildunterschrift'), L(lang, '- `anim.tempo`: ruhig, normal, zuegig; `anim.halten`: Sekunden je Schritt'),
        L(lang, '- `perioden.an`: true, wenn die Daten eine Spalte vom Typ periode haben und ein Zeitregler gewünscht ist')].join('\n') + '\n\n' +
      '## ' + L(lang, 'Datenspalten') + '\n\n' + L(lang, '`daten.spalten` ist eine Liste aus `{k, label, typ}` mit typ text, zahl, periode oder auswahl. `daten.zeilen` ist eine Liste von Zeilen in derselben Reihenfolge wie die Spalten. Wo „weitere Spalten: zahl“ steht, wird jede zusätzliche Zahlenspalte eine eigene Reihe mit ihrem `label` als Legende.') + '\n\n' +
      '## ' + L(lang, 'Szenensprache') + '\n\n' + CP.SZENE_KURZ(lang) + '\n\n' + L(lang, 'Bausteine:') + '\n' + Object.keys(S.TYPEN).map((k) => '- `' + k + '`: ' + S.typText(k, lang)).join('\n') + '\n\n' + L(lang, 'Anordnungen:') + '\n' + Object.keys(S.LAYOUTS).map((k) => '- `' + k + '`: ' + S.layoutText(k, lang)).join('\n') + '\n\n' +
      '## ' + L(lang, 'Symbolbegriffe') + '\n\n' + GS.BEGRIFFE.slice().sort().map((b) => { const n = (GS.EDITION.symbole.begriffe || {})[b]; return '- `' + b + '`' + (n && GS.I18N.hat(lang, n) ? ': ' + L(lang, n) : ''); }).join('\n') + '\n\n';
    GS.GRUPPEN.forEach((gr) => {
      const keys = GS.MODUL_ORDER.filter((k) => GS.MODULE[k].gruppe === gr[0]); if (!keys.length) return;
      h += '## ' + L(lang, gr[1]) + '\n\n';
      keys.forEach((k) => {
        const m = GS.MODULE[k];
        h += '### ' + k + ': ' + mName(k, lang) + '\n\n' + (m.kurz ? L(lang, m.kurz, null, k) : '') + '\n\n';
        if ((m.felder || []).length) h += L(lang, 'Felder:') + '\n\n' + m.felder.map(function sub(f, ind) {
          ind = typeof ind === 'string' ? ind : '';
          const t = CP.typ(f, lang);
          let s = ind + '- `' + f.k + '`: ' + (f.label ? L(lang, f.label, null, k) : '') + (t ? ' (' + t + ')' : '') + (f.hilfe ? '; ' + L(lang, f.hilfe, null, k) : '') + '\n';
          if (f.typ === 'liste') s += (f.sub || []).map((x) => sub(x, ind + '  ')).join('');
          return s;
        }).join('') + '\n';
        if (m.daten) h += L(lang, 'Datenspalten: {s}', { s: CP.spalten(m, lang) }) + '\n\n';
        h += L(lang, 'Animationspläne (`schrittplan`): {p}', { p: plan(m, k) }) + '\n\n';
        h += L(lang, 'Beispiel:') + '\n\n```json\n' + JSON.stringify(CP.beispiel(k, lang)) + '\n```\n\n';
      });
    });
    return h;
  };

  /* ================================================================ Auftragsbibliothek
     Reine Daten: Titel, Erklärungen und Feldbezeichnungen erscheinen in der Sprache der Oberfläche, der Auftragstext in der
     Sprache der Grafiken. Vorlage mit {feld}-Platzhaltern; leere Felder erscheinen als [Bezeichnung], damit der Assistent nachfragt.
     {produkt}, {Produkt} und {name} stehen für den Namen der Edition. */
  CP.QUALITAET = [
    'Der Titel allein trägt die Aussage; wer nur ihn liest, kennt das Ergebnis.',
    'Jede Zahl stammt aus dem Material; die Quelle steht in "quelle".',
    'Das Modul passt zur Frage (Verlauf, Vergleich, Anteil, Ablauf, Architektur, Lage).',
    'Jeder Animationsschritt zeigt einen Gedanken und hat eine Bildunterschrift.',
    'Modulschlüssel, Feldnamen und Auswahlwerte stimmen exakt mit dem Katalog überein.'
  ];
  CP.qualitaet = (lang) => CP.QUALITAET.map((q) => L(CP.lang(lang), q));
  CP.AUSGABE_V = 'Ausgabe: genau ein JSON-Codeblock im {name}-Format, ohne Text davor oder danach. Wird die Antwort zu lang, liefere die ersten Grafiken vollständig und nach meinem „weiter“ die übrigen als weiteren Codeblock.';
  CP.ausgabe = (lang) => L(CP.lang(lang), CP.AUSGABE_V, P(lang));
  Object.defineProperty(CP, 'AUSGABE', { get: () => CP.ausgabe() });
  CP.modulOptionen = () => [['auto', GS.t('passendes Modul selbst wählen')]].concat(GS.MODUL_ORDER.filter((k) => k !== 'lagebild').map((k) => [k, GS.tm(k, GS.MODULE[k].name)]));
  CP.AUFTRAEGE = [
    { id: 'daten', gruppe: 'Erstellen', titel: 'Grafik aus einer Tabelle', wann: 'Kennzahlen aus Excel, Bericht oder Auswertung als Diagramm mit Aussage-Titel und Aufbau.', danach: 'Antwort einfügen und übernehmen; Werte im Reiter „Daten“ stichprobenartig prüfen.',
      felder: [['tabelle', 'Tabelle oder Datei', '/Kennzahlen SOC 2026.xlsx, Blatt Monatswerte'], ['frage', 'Frage, die die Grafik beantwortet', 'Werden kritische Vorfälle schneller erkannt?'], ['zielgruppe', 'Zielgruppe', 'Bereichsleitung IT'], ['modul', 'Modul', 'auto', 'modul']],
      text: 'Auftrag: Erstelle aus der Tabelle eine Grafik für {produkt}.\n\nMaterial: {tabelle}\nFrage: {frage}\nZielgruppe: {zielgruppe}\n{modulzeile}\n\nVorgehen:\n1. Lies die Tabelle und bestimme die eine Aussage, die die Frage beantwortet.\n2. Formuliere sie als Aussage-Titel mit der wichtigsten Zahl.\n3. Übernimm nur die Spalten, die die Aussage tragen; Zahlen unverändert und mit Punkt als Dezimaltrenner.\n4. Plane zwei bis fünf Animationsschritte: Ausgangslage, Entwicklung, Kernaussage.' },
    { id: 'schaubild', gruppe: 'Erstellen', titel: 'Schaubild aus einer Beschreibung', wann: 'Architektur, Datenfluss, Prozess oder Zuständigkeiten aus Konzepttext oder Mailverlauf.', danach: 'Knoten und Verbinder im Reiter „Inhalt“ ergänzen; Anordnung macht das Studio.',
      felder: [['material', 'Material', '/Konzept Zugriffsschutz Cloud.docx'], ['art', 'Art des Schaubilds', 'Datenfluss vom Mitarbeitenden bis zur Anwendung mit Prüfpunkten'], ['zielgruppe', 'Zielgruppe', 'Architekturboard'], ['modul', 'Modul', 'auto', 'modul']],
      text: 'Auftrag: Erstelle aus dem Material ein Schaubild für {produkt}.\n\nMaterial: {material}\nGewünschte Darstellung: {art}\nZielgruppe: {zielgruppe}\n{modulzeile}\n\nVorgehen:\n1. Bestimme die Elemente (höchstens 14) und ihre Beziehungen; benenne jedes Element mit zwei bis vier Wörtern.\n2. Gruppiere Elemente in Zonen oder Ebenen, wenn das Material sie nennt.\n3. Beschrifte Verbinder nur, wenn die Beschriftung etwas erklärt (Protokoll, Datenart, Prüfung).\n4. Plane den Aufbau als Schritte, die die Geschichte von links nach rechts oder von oben nach unten erzählen.' },
    { id: 'erklaer', gruppe: 'Erstellen', titel: 'Erklärgrafik mit Animation', wann: 'Ein Prinzip, einen Angriff oder einen Ablauf für Nicht-Fachleute verständlich zeigen.', danach: 'In der Präsentation prüfen, ob jeder Schritt allein verständlich ist; Video exportieren.',
      felder: [['thema', 'Thema', 'Wie eine Phishing-Mail zum Datenabfluss führt und wo wir sie stoppen'], ['zielgruppe', 'Zielgruppe', 'alle Mitarbeitenden'], ['dauer', 'Länge', 'fünf bis sieben Schritte'], ['modul', 'Modul', 'auto', 'modul']],
      text: 'Auftrag: Erstelle eine animierte Erklärgrafik für {produkt}.\n\nThema: {thema}\nZielgruppe: {zielgruppe}\nUmfang: {dauer}\n{modulzeile}\n\nVorgehen:\n1. Erkläre mit Alltagswörtern; Fachbegriffe nur mit kurzer Erklärung im Untertext.\n2. Jeder Schritt zeigt genau einen Gedanken; die Bildunterschrift sagt, was passiert und warum es wichtig ist.\n3. Wenn kein Modul passt, baue eine freie Szene: Knoten mit Symbol, rechtwinklige Kanten, Hervorhebung des entscheidenden Elements im passenden Schritt.\n4. Der letzte Schritt nennt, was die Zielgruppe tun soll.' },
    { id: 'management', gruppe: 'Erstellen', titel: 'Managementvorlage', wann: 'Eine Empfehlung, Entscheidung oder Strategie für Vorstand oder Gremium auf wenigen Seiten begründen.', danach: 'Grafiken übernehmen, Titel hintereinander lesen und als PowerPoint mit Animation oder als PDF exportieren.',
      felder: [['material', 'Material', '/Konzept Ausweichbetrieb Fondsbuchhaltung.docx'], ['botschaft', 'Kernbotschaft oder gewünschte Entscheidung', 'Der Vorstand beschließt den Ausweichbetrieb an einem zweiten Cloud-Standort'], ['gremium', 'Gremium', 'Vorstand']],
      text: 'Auftrag: Erstelle aus dem Material eine Managementvorlage für {produkt} im Stil einer Strategieberatung.\n\nMaterial: {material}\nKernbotschaft oder Entscheidung: {botschaft}\nGremium: {gremium}\n\nVorgehen:\n1. Formuliere die Kernbotschaft als einen Satz (Pyramidenprinzip) und ordne zwei bis vier Argumente darunter, die sich nicht überschneiden und zusammen vollständig sind.\n2. Liefere drei bis fünf Grafiken in dieser Reihenfolge: "kernbotschaft" oder "scqa" für die Argumentation; je nach Material "optionen" (Bewertung), "businesscase", "potenzial" oder "tornado" (Wirkung), "roadmap" oder "phasen" (Umsetzung); zum Schluss "beschluss" mit Beschlussvorschlag.\n3. Jeder Titel ist eine Aussage, die allein trägt; hintereinander gelesen erzählen die Titel die Storyline.\n4. Zahlen nur aus dem Material; fehlende Werte als Annahme kennzeichnen.' },
    { id: 'steuerung', gruppe: 'Erstellen', titel: 'Programm- und Risikosteuerung', wann: 'Status eines Programms, Termin- und Kostenlage oder Risiken gegen den Appetit für Lenkungskreis oder Risikoausschuss aufbereiten.', danach: 'Grafiken übernehmen, Kennzahlen gegen die Quelle prüfen und als PowerPoint mit Animation exportieren.',
      felder: [['material', 'Material', '/Statusbericht Programm Identität September.xlsx'], ['gremium', 'Gremium', 'Lenkungskreis']],
      text: 'Auftrag: Erstelle eine Steuerungsvorlage für {produkt}.\n\nMaterial: {material}\nGremium: {gremium}\n\nLiefere drei bis fünf Grafiken, je nachdem, was das Material hergibt: "programmstatus" (Projekte mit Status je Dimension), "earnedvalue" (Plan, Leistung, Kosten kumuliert), "mta" (Meilensteintrend), "netzplan" (Vorgänge mit Dauer und Vorgängern), "risikoappetit" (Kennzahlen gegen Appetit, Toleranz, Kapazität) oder "bowtie" (Ursachen, Barrieren, Folgen eines Risikos).\nJeder Titel ist eine Aussage; Werte nur aus dem Material, berechnete Kennzahlen überlässt du dem Studio.' },
    { id: 'architektur', gruppe: 'Erstellen', titel: 'Architektur- und Strategiepapier', wann: 'Zielarchitektur, Anwendungsportfolio, Migration oder strategische Stoßrichtung für Architekturboard oder Vorstand begründen.', danach: 'Grafiken übernehmen, Titel als Storyline lesen und als PowerPoint mit Animation exportieren.',
      felder: [['material', 'Material', '/Architekturkonzept Sicherheitsplattform 2028.docx'], ['frage', 'Leitfrage', 'Wie kommen wir bis 2028 zu einer konsolidierten Sicherheitsplattform?'], ['gremium', 'Gremium', 'Architekturboard']],
      text: 'Auftrag: Erstelle eine Vorlage im Stil einer Strategieberatung für {produkt}.\n\nMaterial: {material}\nLeitfrage: {frage}\nGremium: {gremium}\n\nVorgehen:\n1. Beginne mit "issuetree": Leitfrage, überschneidungsfreie Teilfragen, Hypothesen mit Status und Beleg.\n2. Wähle drei bis fünf weitere Grafiken, je nachdem, was das Material hergibt: "capabilitymap" (Lücken), "time" (Anwendungsportfolio), "zielarchitektur" (Veränderung je Baustein), "migrationswellen", "technologiestandards", "betriebsmodell", "priorisierung" oder "hebelrampe".\n3. Jeder Titel ist eine Aussage; hintereinander gelesen ergeben die Titel die Empfehlung.\n4. Werte nur aus dem Material; Annahmen kennzeichnen.' },
    { id: 'lage', gruppe: 'Erstellen', titel: 'Lagebild aus Kennzahlen', wann: 'Regelmäßiges Lagebild mit Kennzahlen, Ampeln, Zielerreichung und Risiken.', danach: 'Im Studio das Modul „Lagebild“ anlegen und die gelieferten Grafiken als Kacheln einsetzen.',
      felder: [['material', 'Material', '/Monatsbericht Informationssicherheit Oktober.pdf'], ['zeitraum', 'Zeitraum', 'Oktober 2026'], ['gremium', 'Gremium', 'Informationssicherheitsausschuss']],
      text: 'Auftrag: Erstelle die Bausteine eines Lagebilds für {produkt}.\n\nMaterial: {material}\nZeitraum: {zeitraum}\nGremium: {gremium}\n\nLiefere drei bis fünf Grafiken in "grafiken":\n1. "kpi" mit vier bis sechs Kennzahlen, Vorperiode und Trend.\n2. "status" mit den Handlungsfeldern und Ampel samt Begründung.\n3. "ziele" oder "risikomatrix", je nachdem, was das Material hergibt.\n4. Optional ein Verlauf ("linie") für die wichtigste Kennzahl.\nJede Grafik hat einen eigenen Aussage-Titel; Werte nur aus dem Material.' },
    { id: 'szene', gruppe: 'Erstellen', titel: 'Neue Darstellung als freie Szene', wann: 'Wenn kein Modul passt: eigene Darstellung aus Bausteinen mit Kamerafahrt und Zählern.', danach: 'Szene im Reiter „Inhalt“ als JSON verfeinern; Prüfung zeigt unbekannte Bausteine.',
      felder: [['idee', 'Idee der Darstellung', 'Drei Verteidigungslinien als Schichten, ein Angriff durchdringt die erste und wird an der zweiten gestoppt'], ['zielgruppe', 'Zielgruppe', 'Vorstand']],
      text: 'Auftrag: Entwirf eine neue Darstellung als freie Szene für {produkt} ("modul": "szene").\n\nIdee: {idee}\nZielgruppe: {zielgruppe}\n\n{szene}\n\nVorgehen:\n1. Wähle die Anordnung (raster für feste Positionen, graph für Abläufe, frei nur wenn nötig).\n2. Höchstens 16 Elemente; jedes mit sprechender id.\n3. Plane vier bis acht Schritte mit zeige, hebe und bei Bedarf kamera auf ein Element.\n4. Nutze zaehler für eine Zahl, die die Aussage trägt.' },
    { id: 'titel', gruppe: 'Verbessern', titel: 'Aussage und Titel schärfen', wann: 'Die aktuelle Grafik hat einen Thementitel oder eine unklare Aussage.', danach: 'Antwort übernehmen und „Aktuelle Grafik ersetzen“ wählen.', aktuell: true,
      felder: [['zielgruppe', 'Zielgruppe', 'Geschäftsführung']],
      text: 'Auftrag: Schärfe Titel, Untertitel und Bildunterschriften der folgenden Grafik für {zielgruppe}. Ändere keine Zahlen und keine Modulstruktur.\n\nGrafik:\n```json\n{grafik}\n```\n\nVorgehen:\n1. Lies die Daten und formuliere die stärkste belegbare Aussage als Titel.\n2. Untertitel: was, Einheit, Zeitraum.\n3. Je Schritt eine Bildunterschrift, die erklärt, warum der Schritt wichtig ist.\nLiefere die vollständige Grafik zurück.' },
    { id: 'animation', gruppe: 'Verbessern', titel: 'Animationsdramaturgie planen', wann: 'Die Grafik soll präsentiert oder als Video verschickt werden.', danach: 'In der Präsentation durchklicken, dann als Video oder als PowerPoint mit Animation exportieren.', aktuell: true,
      felder: [['anlass', 'Anlass', 'Vortrag im Führungskreis, drei Minuten']],
      text: 'Auftrag: Plane die Animation der folgenden Grafik für {anlass}.\n\nGrafik:\n```json\n{grafik}\n```\n\nVerfügbare Animationspläne für dieses Modul: {plaene}\n\nVorgehen:\n1. Wähle den passenden "schrittplan".\n2. Schreibe je Schritt "titel" und "text" (Bildunterschrift, ein bis zwei Sätze, gesprochen etwa zehn Sekunden).\n3. Setze "anim": {"tempo": "ruhig|normal|zuegig", "halten": Sekunden je Schritt}.\nLiefere die vollständige Grafik zurück.' },
    { id: 'storyline', gruppe: 'Verbessern', titel: 'Storyline über alle Grafiken', wann: 'Mehrere Grafiken sollen als Vortrag, Video oder Lagebild eine Geschichte erzählen.', danach: 'Antwort übernehmen und „Texte und Reihenfolge übernehmen“ wählen: Titel und Bildunterschriften gehen in die bestehenden Grafiken, neue Grafiken erscheinen an ihrer Stelle.',
      felder: [['ziel', 'Kernbotschaft des Projekts', 'Die Sicherheitslage hat sich verbessert, zwei Risiken brauchen Entscheidungen'], ['zielgruppe', 'Zielgruppe', 'Geschäftsführung']],
      text: 'Auftrag: Prüfe die Storyline des folgenden Grafikprojekts für {zielgruppe}. Kernbotschaft: {ziel}\n\nGrafiken in der heutigen Reihenfolge, je mit Kennung "ref":\n{projekt}\n\nVorgehen:\n1. Lies nur die Titel hintereinander: Erzählen sie die Kernbotschaft? Ordne die Grafiken so, dass sie Situation, Komplikation und Antwort erzählen.\n2. Schärfe jeden Titel zu einer Aussage; ändere keine Zahlen.\n3. Liefere jede bestehende Grafik in der neuen Reihenfolge nur mit "ref" (unverändert), "titel", "untertitel" und "schritte" (titel und text je Schritt). Lass "modul", "felder" und "daten" weg; sie bleiben in {produkt} erhalten.\n4. Fehlen Grafiken für die Kernbotschaft, ergänze höchstens zwei an der passenden Stelle, vollständig mit "modul", "felder" und "daten", aber ohne "ref".' },
    { id: 'modulwechsel', gruppe: 'Verbessern', titel: 'Bessere Darstellung vorschlagen', wann: 'Die Aussage kommt mit dem gewählten Modul nicht klar heraus.', danach: 'Beide Fassungen im Studio vergleichen; die schwächere löschen.', aktuell: true,
      felder: [['ziel', 'Was die Grafik zeigen soll', 'dass zwei Bereiche das Ziel verfehlen']],
      text: 'Auftrag: Prüfe, ob die folgende Grafik ihre Aussage ({ziel}) mit dem besten Modul zeigt. Schlage höchstens zwei Alternativen vor und liefere sie als vollständige Grafiken mit denselben Daten.\n\nGrafik:\n```json\n{grafik}\n```' },
    { id: 'reparieren', gruppe: 'Reparieren', titel: 'Ungültiges JSON reparieren', wann: 'Das Studio meldet „Das JSON ist fehlerhaft“.', danach: 'Reparierte Antwort erneut einfügen.', json: true,
      felder: [['fehler', 'Fehlermeldung des Studios', 'Unexpected token } in JSON at position 812']],
      text: 'Auftrag: Deine letzte Antwort ist kein gültiges JSON ({fehler}). Gib dieselben Inhalte erneut als genau einen gültigen JSON-Codeblock im {name}-Format aus. Achte auf doppelte Anführungszeichen, keine Kommentare, kein Komma vor schließenden Klammern und maskierte Zeilenumbrüche (\\n).' },
    { id: 'fortsetzen', gruppe: 'Reparieren', titel: 'Abgebrochene Antwort fortsetzen', wann: 'Die Antwort endet mitten im JSON.', danach: 'Beide Antworten hintereinander einfügen; das Studio fügt sie zusammen.', json: true,
      felder: [['letzte', 'Letzte vollständige Grafik', 'Titel der letzten vollständigen Grafik']],
      text: 'Auftrag: Deine Antwort ist abgebrochen. Liefere die restlichen Grafiken ab der Grafik nach „{letzte}“ als neuen, vollständigen JSON-Codeblock im {name}-Format mit derselben Auftragskennung.' },
    { id: 'felder', gruppe: 'Reparieren', titel: 'Feldnamen an den Katalog anpassen', wann: 'Der Übernahmebericht meldet unbekannte Felder oder Module.', danach: 'Erneut übernehmen; der Bericht sollte keine Hinweise mehr zeigen.', json: true,
      felder: [['bericht', 'Hinweise aus dem Übernahmebericht', 'Feld „werte“ gibt es im Modul Säulen nicht']],
      text: 'Auftrag: {Produkt} hat diese Hinweise gemeldet:\n{bericht}\n\nKorrigiere deine letzte Antwort so, dass alle Modulschlüssel, Feldnamen und Auswahlwerte exakt dem Katalog entsprechen. Ändere keine Inhalte.' }
  ];
  CP.GRUPPEN_A = ['Erstellen', 'Verbessern', 'Reparieren'];
  CP.kennung = () => 'GS-' + Date.now().toString(36).slice(-5).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0');
  CP.kompakt = (g) => {
    const o = { modul: g.modul, titel: g.titel, untertitel: g.untertitel || undefined, quelle: g.quelle || undefined, kennzeichnung: g.kennzeichnung || undefined, felder: g.felder, daten: g.daten && g.daten.zeilen.length ? g.daten : undefined, szene: g.szene || undefined, schrittplan: g.schrittplan, schritte: (g.schritte || []).some((s) => s && (s.titel || s.text)) ? g.schritte.map((s) => ({ titel: (s && s.titel) || '', text: (s && s.text) || '' })) : undefined, anim: g.anim };
    return JSON.stringify(o);
  };
  /* Grafiken des Projekts für den Auftrag „Storyline“: je Zeile Kennung (ref), Modul, Titel, Untertitel und vorhandene Bildunterschriften.
     Die Antwort nennt je bestehender Grafik dieselbe Kennung und nur Texte; CP.lesen ordnet sie über CP.bezugVon zu. */
  CP.projektListe = () => A.p.grafiken.map((x, n) => (n + 1) + '. ' + JSON.stringify({ ref: x.id, modul: x.modul, titel: x.titel || '', untertitel: x.untertitel || undefined,
    schritte: (x.schritte || []).some((st) => st && (st.titel || st.text)) ? x.schritte.map((st) => ({ titel: (st && st.titel) || '', text: (st && st.text) || '' })) : undefined })).join('\n');
  CP.auftragText = (a, werte, kennung, lang) => {
    lang = CP.lang(lang); werte = werte || {};
    const g = A.g();
    const v = (k) => { const f = a.felder.find((x) => x[0] === k); const val = werte[k] != null ? String(werte[k]).trim() : ''; return val || (f ? '[' + L(lang, f[1]) + ']' : ''); };
    let t = L(lang, a.text, P(lang)).replace(/\{(\w+)\}/g, (_, k) => {
      if (k === 'grafik') return g ? CP.kompakt(g) : L(lang, '[keine Grafik gewählt]');
      if (k === 'plaene') return g ? (GS.MODULE[g.modul].plaene || []).map((p) => p[0] + ' (' + L(lang, p[1], null, g.modul) + ')').join(', ') : '';
      if (k === 'szene') return CP.SZENE_KURZ(lang);
      if (k === 'projekt') return CP.projektListe();
      if (k === 'modulzeile') {
        const m = werte.modul || 'auto'; if (m === 'auto' || !GS.MODULE[m]) return L(lang, 'Modul: wähle das passende Modul aus dem Katalog.');
        return L(lang, 'Modul: {k} ({n})', { k: m, n: mName(m, lang) }) + '\n' + L(lang, 'Felder und Daten: {s}', { s: CP.signatur(m, lang) }) + '\n' + L(lang, 'Beispiel: {b}', { b: JSON.stringify(CP.beispiel(m, lang)) });
      }
      return v(k);
    });
    if (!a.json) t += '\n\n' + L(lang, 'Qualität vor der Ausgabe prüfen:') + '\n' + CP.qualitaet(lang).map((q) => '- ' + q).join('\n') + '\n\n' + CP.ausgabe(lang);
    t += '\n\n' + L(lang, 'Auftragskennung: {k}', { k: kennung });
    return t;
  };

  /* Befunde der Prüfung als Auftrag: der Assistent korrigiert genau diese Punkte und liefert die Grafik vollständig zurück */
  const SEV = { fehler: 'Fehler', warnung: 'Warnung', hinweis: 'Hinweis' };
  const inSprache = (i, lang) => (i.v ? L(lang, i.v, S.werteIn(i.p, lang, true)) : String(i.msg == null ? '' : i.msg));
  CP.befundAuftrag = (g, befunde, lang) => {
    lang = CP.lang(lang);
    const k = CP.kennung(); CP.zustand.kennung = k;
    return L(lang, 'Auftrag: {Produkt} hat in der folgenden Grafik diese Befunde gemeldet. Behebe sie, ohne Zahlen oder Aussage zu verändern, und liefere die vollständige Grafik zurück.', P(lang)) + '\n\n' + L(lang, 'Befunde:') + '\n' +
      (befunde || []).map((b) => '- ' + L(lang, SEV[b.sev] || 'Hinweis') + ': ' + (b.vorlage ? L(lang, b.vorlage, b.werte) : inSprache(b, lang))).join('\n') + '\n\n' + L(lang, 'Grafik:') + '\n```json\n' + CP.kompakt(g) + '\n```\n\n' + CP.ausgabe(lang) + '\n\n' + L(lang, 'Auftragskennung: {k}', { k });
  };
  CP.reparaturAuftrag = (r, lang) => {
    lang = CP.lang(lang);
    const zeilen = [], RANG = { fehler: 0, warnung: 1, hinweis: 2 };
    const sortiert = (l) => (l || []).slice().sort((a, b) => (RANG[a.sev] || 0) - (RANG[b.sev] || 0));
    sortiert(r.allg).forEach((i) => zeilen.push('- ' + inSprache(i, lang)));
    (r.list || []).forEach((it, n) => sortiert(it.issues).forEach((i) => zeilen.push('- ' + L(lang, 'Grafik {n} ({m}): {t}', { n: n + 1, m: it.g.modul, t: inSprache(i, lang) }))));
    (r.bericht || []).forEach((b) => sortiert(b.issues).forEach((i) => zeilen.push('- ' + inSprache(i, lang))));
    const a = CP.AUFTRAEGE.find((x) => x.id === 'felder');
    return CP.auftragText(a, { bericht: zeilen.slice(0, 60).join('\n') }, r.auftrag || CP.zustand.kennung || CP.kennung(), lang);
  };
  /* passender Reparaturauftrag zu einem Lesefehler: { id, werte } */
  CP.reparaturFuer = (e, lang) => {
    lang = CP.lang(lang);
    if (!e) return null;
    if (e.code === 'offen') return { id: 'fortsetzen', werte: { letzte: e.letzte || '' } };
    if (e.code === 'kein') return { id: 'reparieren', werte: { fehler: L(lang, 'keine JSON-Daten gefunden') } };
    if (e.code === 'fehler') return { id: 'reparieren', werte: { fehler: e.roh || '' } };
    return null;
  };

  /* ================================================================ Antwort lesen (fehlertolerant) */
  const fehler = (code, v, p) => { const e = new Error(GS.t(v, p)); e.code = code; e.vorlage = v; e.werte = p; return e; };
  CP.saeubern = (s) => {
    s = String(s == null ? '' : s).replace(/^﻿/, '').replace(/\r\n?/g, '\n').replace(/[​-‍⁠]/g, '');
    if (s.indexOf('&quot;') >= 0) s = s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    return s;
  };
  CP.maskieren = (s) => {
    let out = '', inStr = false, e = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inStr) {
        if (e) { out += ch; e = false; continue; }
        if (ch === '\\') { out += ch; e = true; continue; }
        if (ch === '"') { inStr = false; out += ch; continue; }
        if (ch === '\n') { out += '\\n'; continue; }
        if (ch === '\t') { out += '\\t'; continue; }
        if (ch < ' ') continue;
        out += ch;
      } else { if (ch === '"') inStr = true; out += ch; }
    }
    return out;
  };
  CP.bereinigen = (s) => {
    let out = '', inStr = false, e = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inStr) { out += ch; if (e) e = false; else if (ch === '\\') e = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') { inStr = true; out += ch; continue; }
      if (ch === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; out += '\n'; continue; }
      if (ch === '/' && s[i + 1] === '*') { const j = s.indexOf('*/', i + 2); i = j < 0 ? s.length : j + 1; continue; }
      if (ch === ',') { let j = i + 1; while (j < s.length && /\s/.test(s[j])) j++; if (s[j] === '}' || s[j] === ']') continue; }
      out += ch;
    }
    return out;
  };
  /* Tolerante Lesart: typografische und einfache Anführungszeichen, Schlüssel ohne Anführungszeichen, True/False/None,
     Kommentare, fehlende und doppelte Kommas, Komma vor schließender Klammer, ungeschützte Anführungszeichen in Texten.
     Ergebnis ist JSON-Text (bei abgebrochener Eingabe offen am Ende). */
  const AUF = '“„‟«”', ZU = '”“‟»"';
  const leer = (c) => c === ' ' || c === '\n' || c === '\t' || c === '\r' || c === ' ' || c === ' ' || c === ' ';
  CP.lockern = (s) => {
    const n = s.length, st = []; let out = '', i = 0, letzt = 'start';
    const naechstes = (j) => { while (j < n && leer(s[j])) j++; return j; };
    const wertEnde = () => (letzt === 'wert' || letzt === 'zu') && st.length > 0;
    const schluesselPos = () => st[st.length - 1] === '{' && (letzt === 'auf' || letzt === 'komma' || wertEnde());
    const vorWert = () => { if (letzt === 'schluessel') out += ':'; else if (wertEnde()) out += ','; };
    const lies = (q) => {
      let txt = ''; i++;
      while (i < n) {
        const c = s[i];
        if (c === '\\' && i + 1 < n) {
          const e = s[i + 1];
          if (e === 'u' && /^[0-9a-fA-F]{4}$/.test(s.slice(i + 2, i + 6))) { txt += String.fromCharCode(parseInt(s.slice(i + 2, i + 6), 16)); i += 6; continue; }
          txt += ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' })[e] || e; i += 2; continue;
        }
        if (q === 's' ? ZU.includes(c) : c === q) {
          const j = naechstes(i + 1), d = s[j], zw = s.slice(i + 1, j);
          if (j >= n || d === ',' || d === ':' || d === '}' || d === ']' || (zw.indexOf('\n') >= 0 && (d === '"' || d === "'" || AUF.includes(d) || /[A-Za-z_{[]/.test(d)))) { i++; return txt; }
        }
        txt += c; i++;
      }
      return txt;
    };
    while (i < n) {
      const c = s[i];
      if (leer(c)) { out += c === '\n' || c === '\t' || c === '\r' ? c : ' '; i++; continue; }
      if (c === '/' && s[i + 1] === '/') { while (i < n && s[i] !== '\n') i++; continue; }
      if (c === '/' && s[i + 1] === '*') { const j = s.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; continue; }
      if (c === '#') { while (i < n && s[i] !== '\n') i++; continue; }
      if (c === '{' || c === '[') { vorWert(); st.push(c); out += c; letzt = 'auf'; i++; continue; }
      if (c === '}' || c === ']') { if (!st.length) { i++; continue; } if (letzt === 'komma') out = out.replace(/,(\s*)$/, '$1'); if (letzt === 'schluessel') out += ':null'; st.pop(); out += c; letzt = 'zu'; i++; continue; }
      if (c === ',') { if (letzt === 'wert' || letzt === 'zu') { out += ','; letzt = 'komma'; } i++; continue; }
      if (c === ':' || c === '=') { if (letzt === 'schluessel') { out += ':'; letzt = 'doppel'; } i++; continue; }
      if (c === '"' || c === "'" || AUF.includes(c)) {
        const key = schluesselPos(); vorWert();
        const t = lies(c === '"' ? '"' : (c === "'" ? "'" : 's'));
        out += JSON.stringify(t); letzt = key ? 'schluessel' : 'wert'; continue;
      }
      let j = i; while (j < n && !leer(s[j]) && ',:{}[]"\''.indexOf(s[j]) < 0 && AUF.indexOf(s[j]) < 0 && s[j] !== '=') j++;
      if (j === i) { i++; continue; }
      const w = s.slice(i, j); i = j;
      const key = schluesselPos() && (s[naechstes(i)] === ':' || s[naechstes(i)] === '=');
      vorWert();
      if (key) { out += JSON.stringify(w); letzt = 'schluessel'; continue; }
      if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(w)) { const z = parseFloat(w); out += isFinite(z) ? String(z) : 'null'; }
      else if (/^(true|True|TRUE)$/.test(w)) out += 'true';
      else if (/^(false|False|FALSE)$/.test(w)) out += 'false';
      else if (/^(null|None|NULL|undefined|NaN|nil|[+-]?Infinity)$/.test(w)) out += 'null';
      else out += JSON.stringify(w);
      letzt = 'wert';
    }
    return out;
  };
  /* ersten Fehler melden (seine Position bezieht sich auf den eingefügten Text) */
  CP.parse = (s) => {
    const q = (x) => x.replace(/[“”„‟«»]/g, '"').replace(/[‘’]/g, "'");
    const tries = [(x) => x, (x) => CP.maskieren(x), (x) => CP.bereinigen(CP.maskieren(x)), (x) => CP.lockern(x), (x) => CP.bereinigen(CP.maskieren(q(x).replace(/ /g, ' ')))];
    let err;
    for (const f of tries) { try { return JSON.parse(f(s)); } catch (e) { if (!err) err = e; } }
    throw err;
  };
  CP.bloecke = (s) => {
    const out = []; let i = 0;
    while (i < s.length) {
      const a = s.indexOf('{', i), b = s.indexOf('[', i);
      const st = a < 0 ? b : (b < 0 ? a : Math.min(a, b));
      if (st < 0) break;
      let depth = 0, inStr = false, e = false, j = st, end = -1;
      for (; j < s.length; j++) {
        const ch = s[j];
        if (inStr) { if (e) e = false; else if (ch === '\\') e = true; else if (ch === '"' || ch === '”' || ch === '“') inStr = false; continue; }
        if (ch === '"' || ch === '“' || ch === '„') inStr = true;
        else if (ch === '{' || ch === '[') depth++;
        else if (ch === '}' || ch === ']') { depth--; if (depth === 0) { end = j; break; } }
      }
      if (end < 0) { const t = s.slice(st); if (t.length > 10 && /["“„”']|[A-Za-z_]\s*:/.test(t)) out.push({ text: t, offen: true }); break; }
      const txt = s.slice(st, end + 1);
      if (txt.length > 10 && /["“„”']|[A-Za-z_]\s*:/.test(txt)) out.push({ text: txt });
      i = end + 1;
    }
    return out;
  };
  /* rettet aus einem abgebrochenen oder fehlerhaften Block alles Vollständige: ganze Grafiken, vollständige Listeneinträge
     und Datenzeilen, Angaben auf Ebene der Grafik. { obj, ganz }: ganz = Zahl der Grafiken, die sicher vollständig sind. */
  CP.retten = (t) => {
    const s = CP.lockern(t), fr = [], kand = [], grenzen = [];
    let inStr = false, e = false, erwartetWert = false, prim = false;
    const bild = () => fr.map((f) => f.c);
    for (let j = 0; j < s.length; j++) {
      const ch = s[j];
      if (inStr) { if (e) e = false; else if (ch === '\\') e = true; else if (ch === '"') { inStr = false; if (erwartetWert || (fr.length && fr[fr.length - 1].c === '[')) prim = true; erwartetWert = false; } continue; }
      if (ch === '"') { inStr = true; continue; }
      if (ch === ':') { erwartetWert = true; prim = false; continue; }
      if (ch === '{' || ch === '[') { fr.push({ c: ch }); erwartetWert = false; prim = false; continue; }
      if (ch === '}' || ch === ']') {
        const f = fr[fr.length - 1];
        if (prim && f && f.c === '{' && fr.length <= 4) kand.push({ pos: j, st: bild() });
        fr.pop(); prim = false; erwartetWert = false;
        const p = fr[fr.length - 1];
        if (p && (p.c === '[' || fr.length <= 4)) kand.push({ pos: j + 1, st: bild() });
        if (ch === '}' && p && p.c === '[' && fr.length <= 3) grenzen.push({ pos: j + 1, st: bild() });
        continue;
      }
      if (ch === ',') { const f = fr[fr.length - 1]; if (prim && f && f.c === '{' && fr.length <= 4) kand.push({ pos: j, st: bild() }); prim = false; erwartetWert = false; continue; }
      if (!leer(ch) && erwartetWert) { prim = true; }
      else if (!leer(ch) && fr.length && fr[fr.length - 1].c === '[') prim = true;
    }
    const versuch = (k) => { if (!k) return null; try { return JSON.parse(s.slice(0, k.pos) + k.st.slice().reverse().map((c) => (c === '[' ? ']' : '}')).join('')); } catch (x) { return null; } };
    let obj = null;
    for (let k = kand.length - 1; k >= 0 && k >= kand.length - 80; k--) { obj = versuch(kand[k]); if (obj) break; }
    if (!obj || typeof obj !== 'object') return null;
    let ganz = 0;
    for (let k = grenzen.length - 1; k >= 0 && k >= grenzen.length - 20; k--) { const o = versuch(grenzen[k]); if (o) { ganz = CP.kandidaten(o).list.length; break; } }
    return { obj, ganz };
  };
  CP.fehlerStelle = (e, block, ganz) => {
    const m = /position (\d+)/i.exec(String((e && e.message) || '')); if (!m || !block) return null;
    const text = ganz && ganz.indexOf(block) >= 0 ? ganz : block, pos = +m[1] + (text === ganz ? ganz.indexOf(block) : 0);
    const vor = text.slice(0, pos), zeile = vor.split('\n').length, spalte = pos - vor.lastIndexOf('\n');
    const zeilen = text.split('\n'), aus = zeilen.slice(Math.max(0, zeile - 2), zeile + 1).map((z) => z.slice(0, 160));
    return { zeile, spalte, auszug: aus.join('\n') };
  };
  CP.extrahieren = (txt) => {
    const s = CP.saeubern(txt);
    if (!s.trim()) throw fehler('leer', 'Das Feld ist leer.');
    const segs = s.split(/```[\w+-]*|~~~[\w+-]*/);
    let bl = []; segs.forEach((seg) => { bl = bl.concat(CP.bloecke(seg)); });
    if (!bl.length) throw fehler('kein', 'In der Antwort steht kein JSON. Beantworten Sie Rückfragen von {a} im Chat oder bitten Sie: „Gib das Ergebnis ausschließlich als JSON-Codeblock im {n}-Format aus.“', { a: GS.ASSISTENT, n: GS.NAME });
    const teile = []; let feh = null, gerettet = 0, repariert = 0, verloren = 0;
    bl.forEach((b) => {
      if (!b.offen) {
        try {
          let o = CP.parse(b.text);
          if (typeof o === 'string' && /^\s*[{[]/.test(o)) o = CP.parse(o);
          if (o && typeof o === 'object') teile.push({ obj: o });
          return;
        } catch (e) { feh = feh || { e, text: b.text }; }
      }
      let r = null; try { r = CP.retten(b.text); } catch (x) { r = null; }
      if (r && CP.kandidaten(r.obj).list.length) { teile.push({ obj: r.obj, ganz: r.ganz, teil: true }); if (b.offen) gerettet++; else repariert++; } else verloren++;
    });
    if (!teile.length) {
      if (bl.some((b) => b.offen)) throw fehler('offen', 'Das JSON ist unvollständig: Die Antwort bricht ab, bevor eine Grafik vollständig ist. Nutzen Sie den Auftrag „Abgebrochene Antwort fortsetzen“ und fügen Sie beide Antworten hintereinander ein.');
      const roh = String((feh && feh.e && feh.e.message) || '').replace(/^JSON\.parse: /, '');
      const e2 = fehler('fehler', 'Das JSON ist fehlerhaft ({f}). Nutzen Sie den Auftrag „Ungültiges JSON reparieren“.', { f: roh });
      e2.roh = roh; e2.stelle = feh ? CP.fehlerStelle(feh.e, feh.text, s) : null; throw e2;
    }
    return { teile, gerettet, repariert, verloren };
  };

  /* ================================================================ Grafiken in der Antwort finden */
  const LISTE = ['grafiken', 'graphics', 'graphiken', 'charts', 'diagramme', 'folien', 'slides', 'visuals', 'figures', 'grafikliste'];
  const EINZELN = ['grafik', 'graphic', 'chart', 'diagramm', 'visual', 'figure', 'folie', 'slide'];
  const HUELLE = ['antwort', 'response', 'result', 'ergebnis', 'output', 'ausgabe', 'projekt', 'project', 'inhalt', 'content', 'payload', 'deck', 'praesentation', 'presentation'];
  const META = new Set(['format', 'schema', 'auftrag', 'version', 'meta', 'kennung', 'id', 'sprache', 'language', 'hinweis', 'notes', 'kommentar', 'comment']);
  const kmap = (o) => { const m = {}; Object.keys(o).forEach((k) => { const n = norm(k); if (!(n in m)) m[n] = k; }); return m; };
  /* { list: [Grafikobjekt], auftrag, meta } */
  CP.kandidaten = (t, tiefe, ziel) => {
    tiefe = tiefe || 0; ziel = ziel || { list: [], auftrag: null, meta: null };
    if (tiefe > 4 || t == null || typeof t !== 'object') return ziel;
    if (Array.isArray(t)) { t.forEach((x) => { if (Array.isArray(x)) CP.kandidaten(x, tiefe + 1, ziel); else ziel.list.push(x); }); return ziel; }
    const m = kmap(t);
    if (m.auftrag && t[m.auftrag] != null) ziel.auftrag = String(t[m.auftrag]).slice(0, 40);
    if (m.meta && t[m.meta] && typeof t[m.meta] === 'object') ziel.meta = t[m.meta];
    const l = LISTE.find((k) => m[k] && Array.isArray(t[m[k]]));
    if (l) { t[m[l]].forEach((x) => ziel.list.push(x)); return ziel; }
    const e = EINZELN.find((k) => m[k] && t[m[k]] && typeof t[m[k]] === 'object' && !Array.isArray(t[m[k]]));
    if (e) { ziel.list.push(t[m[e]]); return ziel; }
    const h = HUELLE.find((k) => m[k] && t[m[k]] && typeof t[m[k]] === 'object');
    if (h) return CP.kandidaten(t[m[h]], tiefe + 1, ziel);
    if (Object.keys(m).every((k) => META.has(k))) return ziel;
    ziel.list.push(t);
    return ziel;
  };

  /* ================================================================ Module erkennen */
  const ALIAS = {
    balken: 'bar bars barchart horizontalbar horizontalbars balkendiagramm',
    saeulen: 'column columns columnchart verticalbar saeulendiagramm saeule stackedcolumn groupedcolumn stackedbar groupedbar',
    linie: 'line lines linechart liniendiagramm timeseries zeitreihe verlauf linien',
    flaeche: 'area areachart stackedarea flaechendiagramm',
    wasserfall: 'waterfall waterfallchart bridge bridgechart ueberleitung bruecke',
    planist: 'planvsactual budgetvsactual planactual sollist ibcs variance',
    streuung: 'scatter scatterplot bubble bubblechart streudiagramm punktwolke blasen blasendiagramm',
    heatmap: 'heatmap heatmatrix farbmatrix',
    sankey: 'sankey sankeydiagram mengenfluss fluesse',
    treemap: 'treemap',
    verteilung: 'histogram histogramm haeufigkeitsverteilung distribution',
    boxplot: 'boxplot box boxwhisker',
    neigung: 'slope slopechart slopegraph steigung',
    hantel: 'dumbbell dumbbellchart barbell',
    bullet: 'bullet bulletchart bulletgraph',
    spinne: 'radar radarchart spider spiderchart netzdiagramm reifegradspinne',
    vielfache: 'smallmultiples multiples',
    donut: 'pie piechart donut donutchart doughnut kreisdiagramm tortendiagramm torte ringdiagramm',
    kpi: 'kpi kpis kennzahlen kennzahl kpitiles kpikacheln kacheln metrics metric tiles',
    status: 'status ampel statusliste trafficlight rag ragstatus ampelliste statuslist trafficlightlist ampelstatus',
    ziele: 'goals targets objectives zielerreichung goalattainment',
    rangliste: 'leaderboard topn top10 ranking',
    risikomatrix: 'riskmatrix riskheatmap risikoheatmap riskmap riskregister risikoregister',
    tabelle: 'table tabelle datatable',
    zeitstrahl: 'timeline zeitleiste chronologie chronology incidenttimeline',
    roadmap: 'roadmap gantt ganttchart umsetzungsplan projectplan projektplan meilensteinplan milestoneplan',
    phasen: 'phases phasenplan vorgehen phasemodel',
    prinzip: 'explainer principle howitworks prinzipbild',
    bahnen: 'swimlane swimlanes swimlanediagram prozessbahnen flowchart processflow prozessablauf ablaufdiagramm flussdiagramm',
    sequenz: 'sequence sequencediagram',
    zustand: 'statemachine statediagram zustandsdiagramm',
    hierarchie: 'orgchart organigramm organisationchart hierarchy',
    themenbaum: 'mindmap topictree',
    schichten: 'layers defenseindepth schichtenmodell onion',
    nabe: 'hub hubandspoke hubspoke',
    matrix: '2x2 quadrant quadrants viererfeld vierfeldermatrix 2x2matrix',
    trichter: 'filtertrichter',
    konversion: 'funnel conversionfunnel konversionstrichter salesfunnel',
    entscheidungsbaum: 'decisiontree',
    kernbotschaft: 'pyramid pyramide keymessage pyramidenprinzip minto',
    scqa: 'storyline',
    zusammenfassung: 'executivesummary managementsummary summary',
    optionen: 'options optionsbewertung harveyballs harvey optionevaluation optionsevaluation optionsassessment',
    werttreiber: 'valuedrivertree drivertree werttreiberbaum',
    mekko: 'marimekko',
    c4: 'systemcontext architecture architektur containerdiagram c4model',
    datenfluss: 'dataflow dataflowdiagram datenflussdiagramm dfd',
    netzzonen: 'networkzones netzzonen',
    szene: 'scene freescene freieszene custom freeform frei szenensprache',
    grosszahl: 'bignumber bignum heronumber grossezahl',
    waffel: 'waffle wafflechart',
    tacho: 'gauge speedometer',
    kalender: 'calendar calendarheatmap',
    programmstatus: 'programstatus portfoliostatus projektstatus projectstatus',
    fischgraete: 'fishbone ishikawa',
    stakeholder: 'stakeholdermap',
    umfeld: 'pestel pest',
    fuenfkraefte: 'fiveforces porter',
    wertkette: 'valuechain',
    geschaeftsmodell: 'businessmodelcanvas bmc',
    netzplan: 'networkplan pert criticalpath criticalpathmethod cpm',
    beschluss: 'beschlussvorlage boarddecision vorstandsvorlage decisionmemo',
    kostennutzen: 'costbenefit kostennutzenanalyse costbenefitanalysis',
    reifegrad: 'maturitymodel reifegradmodell maturity',
    gewinnschwelle: 'breakeven breakevenanalysis',
    sensitivitaet: 'sensitivityanalysis sensitivitaetsanalyse',
    folgeplan: 'actionplan massnahmenplan followupplan nextsteps',
    earnedvalue: 'eva evm',
    mta: 'milestonetrend milestonetrendanalysis',
    technologieradar: 'techradar technologyradar',
    kundenreise: 'customerjourney journey journeymap',
    issuetree: 'logictree problembaum',
    strategiehaus: 'strategyhouse'
  };
  const ALIASE = {}; Object.keys(ALIAS).forEach((k) => ALIAS[k].split(' ').forEach((w) => { if (!ALIASE[w]) ALIASE[w] = k; }));
  const ENDUNG = /(diagramm|diagram|chart|charts|graph|grafik|graphic|plot|darstellung|visualisierung|visualization|ansicht|view)$/;
  const ENDUNG2 = /(analyse|analysis|modell|model|vorlage|template|karte|map|plan|liste|list|uebersicht|overview|bericht|report|matrix)$/;
  const ALLGEMEIN = new Set(['analyse', 'analysis', 'modell', 'model', 'vorlage', 'template', 'diagram', 'diagramm', 'chart', 'plan', 'map', 'karte', 'liste', 'list', 'view', 'the', 'and', 'und', 'der', 'die', 'das', 'mit', 'with', 'for', 'fuer']);
  const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; const d = GS.range(b.length + 1); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
  let namenCache = null;
  const modulNamen = () => {
    if (namenCache) return namenCache;
    namenCache = GS.MODUL_ORDER.map((k) => {
      const m = GS.MODULE[k], en = GS.I18N.roh('en', m.name, k, true), voll = [m.name, en], teil = [];
      voll.forEach((x) => { const kl = /\(([^)]*)\)/.exec(x || ''); if (kl) kl[1].split(/,\s*/).forEach((y) => teil.push(y)); voll.push(String(x || '').replace(/\s*\([^)]*\)/g, '')); });
      return { k, voll: [...new Set(voll.map(norm).filter(Boolean))], teil: [...new Set(teil.map(norm).filter((x) => x.length >= 3))], woerter: [...new Set(voll.concat(teil).join(' ').split(/[^A-Za-zÄÖÜäöüß0-9]+/).map(norm).filter((x) => x.length >= 4))] };
    });
    return namenCache;
  };
  CP.modulVorschlaege = (v) => { const n = norm(v); if (!n) return []; return GS.MODUL_ORDER.map((k) => [k, Math.min(lev(n, k), ...modulNamen().find((x) => x.k === k).voll.map((y) => lev(n, y)))]).filter((x) => x[1] <= 3).sort((a, b) => a[1] - b[1]).slice(0, 3).map((x) => x[0]); };
  CP.modulFinden = (v, tiefe) => {
    if (v == null) return null;
    if (typeof v === 'object') v = v.key || v.modul || v.name || v.id || '';
    const k = String(v).trim(); if (!k) return null;
    if (GS.MODULE[k]) return k;
    const n = norm(k), N = modulNamen(); if (!n) return null;
    let hit = GS.MODUL_ORDER.find((x) => norm(x) === n); if (hit) return hit;
    if (ALIASE[n] && GS.MODULE[ALIASE[n]]) return ALIASE[n];
    hit = N.find((x) => x.voll.includes(n)); if (hit) return hit.k;
    hit = N.find((x) => x.teil.includes(n) && norm(x.k) === n) || N.find((x) => x.teil.includes(n)); if (hit) return hit.k;
    const kurz = n.replace(ENDUNG, '');
    if (kurz !== n && kurz.length >= 2) { const r = CP.modulFinden(kurz); if (r) return r; }
    if (n.length >= 4) { hit = N.find((x) => x.voll.some((y) => y.indexOf(n) === 0)); if (hit) return hit.k; }
    if (n.length >= 4) { const t = GS.MODUL_ORDER.filter((x) => lev(n, x) <= (n.length >= 7 ? 2 : 1)); if (t.length === 1) return t[0]; }
    /* allgemeine Endungen (Kosten-Nutzen-Analyse, Maturity model, Beschlussvorlage) abtrennen und erneut suchen */
    const kurz2 = n.replace(ENDUNG2, '');
    if (kurz2 !== n && kurz2.length >= 4 && !tiefe) { const r = CP.modulFinden(kurz2, 1); if (r) return r; }
    const ws = S.woerter(k).filter((w) => w.length >= 2);
    const treffer = (w) => (GS.MODULE[w] && w !== 'lagebild' ? w : (ALIASE[w] && GS.MODULE[ALIASE[w]] ? ALIASE[w] : null));
    for (const w of ws) { const t = (w.length >= 3 || /\d/.test(w)) && treffer(w); if (t) return t; }
    /* benachbarte Wörter zusammensetzen: kosten + nutzen → kostennutzen, network + plan → networkplan */
    for (let i = 0; i < ws.length - 1; i++) for (let j = Math.min(ws.length, i + 3); j > i + 1; j--) { const t = treffer(ws.slice(i, j).join('')); if (t) return t; }
    const ws4 = ws.filter((w) => w.length >= 3 && !ALLGEMEIN.has(w));
    if (ws4.length >= 2) { const passt = N.filter((x) => ws4.filter((w) => w.length >= 4).every((w) => x.woerter.includes(w))); if (passt.length === 1 && ws4.some((w) => w.length >= 4)) return passt[0].k; }
    return null;
  };
  /* Modul aus den Feldern erschließen, wenn die Angabe fehlt: eindeutiger Treffer über Listenfelder oder mindestens zwei Felder */
  CP.modulAusFeldern = (namen) => {
    if (!namen.length) return null;
    const wert = GS.MODUL_ORDER.filter((k) => k !== 'lagebild' && k !== 'folie' && k !== 'szene').map((k) => {
      const m = GS.MODULE[k]; let p = 0;
      namen.forEach((n) => { const h = S.feldFinden(n, m.felder, k); if (h && ['genau', 'schreibweise', 'bezeichnung'].includes(h.art)) p += h.d.typ === 'liste' ? 3 : 1; });
      return [k, p];
    }).filter((x) => x[1] >= 2).sort((a, b) => b[1] - a[1]);
    return wert.length && (wert.length === 1 || wert[0][1] > wert[1][1]) ? wert[0][0] : null;
  };
  CP.planFinden = (m, v, key) => {
    if (v == null || typeof v === 'object') return null;
    const roh = String(v).trim(), n = norm(roh), pl = m.plaene || []; if (!n) return null;
    let p = pl.find((x) => x[0] === roh || norm(x[0]) === n); if (p) return p[0];
    const namen = (x) => [x[1], GS.I18N.roh('en', x[1], key, true)].map(norm);
    p = pl.find((x) => namen(x).includes(n)); if (p) return p[0];
    if (/^(alles|allatonce|everything|static|statisch|none|keine|ohne|gesamt|einmal|aufeinmal)$/.test(n)) { p = pl.find((x) => x[0] === 'alles'); if (p) return p[0]; }
    const STOP = new Set(['je', 'ein', 'eine', 'einen', 'schritt', 'step', 'steps', 'by', 'per', 'for', 'fuer', 'mit', 'und', 'the', 'a', 'one', 'each', 'dann', 'then', 'auf', 'nach']);
    const toks = (s) => S.woerter(s).filter((w) => !STOP.has(w));
    const gt = new Set(); toks(roh).forEach((w) => { gt.add(w); (S.SYNONYME[w] || []).forEach((x) => gt.add(x)); });
    const EN = { row: 'zeile', rows: 'zeile', series: 'reihe', category: 'kategorie', categories: 'kategorie', bar: 'balken', column: 'spalte', item: 'einzeln', single: 'einzeln', onebyone: 'einzeln', stepbystep: 'einzeln', segment: 'segment', level: 'ebene', layer: 'ebene', milestone: 'meilenstein', phase: 'phase', project: 'projekt', together: 'gemeinsam', joint: 'gemeinsam' };
    toks(roh).forEach((w) => { if (EN[w]) gt.add(EN[w]); });
    if (/schrittfuerschritt|stepbystep|nacheinander|onebyone|einzeln/.test(n)) gt.add('einzeln');
    let best = null, bp = 0;
    pl.forEach((x) => { const t = new Set(toks(x[1]).concat(toks(GS.I18N.roh('en', x[1], key, true))).concat([norm(x[0])])); let s = 0; gt.forEach((w) => { if (t.has(w)) s++; }); if (s > bp) { bp = s; best = x[0]; } });
    return best;
  };

  /* ================================================================ Übernahme einer Grafik */
  const ALLG = {
    modul: ['modul', 'module', 'modulschluessel', 'modulkey', 'typ', 'type', 'charttype', 'chart', 'darstellung', 'visualisierung', 'visualization', 'vorlage', 'template', 'diagrammtyp', 'grafiktyp', 'art', 'kind'],
    titel: ['titel', 'title', 'headline', 'ueberschrift', 'heading', 'aussage', 'actiontitle', 'aussagetitel', 'name'],
    untertitel: ['untertitel', 'subtitle', 'subheading', 'unterzeile', 'subline', 'subtitel', 'dachzeile', 'untertext'],
    quelle: ['quelle', 'source', 'sources', 'quellen', 'datenquelle', 'datasource', 'quellenangabe'],
    fussnote: ['fussnote', 'footnote', 'anmerkung', 'fussnoten', 'footnotes'],
    kennzeichnung: ['kennzeichnung', 'kennzeichen', 'tag', 'marking', 'datenstatus', 'label'],
    format: ['format', 'seitenformat', 'aspectratio', 'aspect'],
    alt: ['alt', 'alttext', 'alternativtext'],
    felder: ['felder', 'fields', 'field', 'parameter', 'parameters', 'params', 'eigenschaften', 'properties', 'props', 'einstellungen', 'settings', 'config'],
    daten: ['daten', 'data', 'tabelle', 'table', 'werte', 'values', 'dataset', 'datensatz', 'datensaetze', 'zahlen', 'records', 'chartdata', 'datasets', 'diagrammdaten'],
    schrittplan: ['schrittplan', 'plan', 'animationsplan', 'animationplan', 'stepplan', 'animationsablauf', 'ablauf', 'aufbau'],
    schritte: ['schritte', 'steps', 'animationsschritte', 'animationsteps', 'bildunterschriften', 'captions'],
    anim: ['anim', 'animation', 'animationen'],
    tempo: ['tempo', 'speed', 'pace'],
    perioden: ['perioden', 'periods', 'zeitregler', 'timeslider'],
    szene: ['szene', 'scene']
  };
  const KZ = { '': 'keine none belegt verified actual actuals real fakten facts gemessen measured confirmed ist leer empty', beispiel: 'beispiel beispielwerte sample samples example examples demo illustrativ illustrative dummy fiktiv fictional samplevalues', annahme: 'annahme annahmen assumption assumptions assumed estimate estimated schaetzung geschaetzt platzhalter placeholder prognose forecast', vorschlag: 'vorschlag proposal proposed suggestion entwurf draft empfehlung recommendation', einordnung: 'einordnung eigeneeinordnung assessment ownassessment opinion bewertung einschaetzung judgement judgment' };
  const KZW = {}; Object.keys(KZ).forEach((k) => KZ[k].split(' ').forEach((w) => { KZW[w] = k; }));
  const TEMPO = { ruhig: 'ruhig langsam slow calm gemaechlich', normal: 'normal medium mittel standard default', zuegig: 'zuegig schnell fast quick rapid flott' };
  const TEMPOW = {}; Object.keys(TEMPO).forEach((k) => TEMPO[k].split(' ').forEach((w) => { TEMPOW[w] = k; }));
  const ST_TITEL = ['titel', 'title', 'heading', 'headline', 'name', 'ueberschrift', 'label', 'schritt', 'step'];
  const ST_TEXT = ['text', 'caption', 'bildunterschrift', 'beschreibung', 'description', 'body', 'narration', 'sprechtext', 'untertitel', 'subtitle', 'erklaerung', 'content', 'inhalt'];
  const ST_NOTIZ = ['notiz', 'notes', 'note', 'speakernotes', 'sprechernotiz'];
  CP.text = (v, max) => {
    if (v == null) return '';
    const s = typeof v === 'string' ? v : (Array.isArray(v) ? v.filter((x) => x == null || typeof x !== 'object').join('\n') : (typeof v === 'number' ? String(v) : ''));
    return S.ohneMarken(s.replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')).slice(0, max || 400).trim();
  };
  /* Statuswert einer Tabellenspalte: Ampelwort, Emoji, ja/teilweise/nein → gut, warnung, kritisch, offen (sonst null) */
  const STATUS = [['gut', 'im Plan'], ['warnung', 'gefährdet'], ['kritisch', 'kritisch'], ['offen', 'offen']];
  CP.statusWert = (v) => {
    if (v == null || typeof v === 'object') return null;
    const a = S.auswahlFinden(v, STATUS, 'status'); if (a) return a;
    const w = norm(String(v).replace(/[^\p{L}\p{N}\s]/gu, ' '));
    if (/^(teilweise|partial|partly|partially|inarbeit|inprogress|laufend|ongoing)$/.test(w)) return 'warnung';
    if (/^(ja|yes|true|wahr)$/.test(w)) return 'gut';
    if (/^(nein|no|false|falsch|nicht.*|not.*)$/.test(w)) return 'kritisch';
    return null;
  };
  /* Daten lesen (alle Formen, siehe GS.SZENE.reinigeDaten) */
  CP.datenLesen = (m, d, add, opt) => {
    if (d == null || !m.daten) return null;
    opt = opt || {};
    const out = S.reinigeDaten(m, d, add, opt);
    if (!out.zeilen.length && opt.rohZeilen) S.melde(add, 'warnung', 'Die Datentabelle ist leer');
    return out;
  };
  /* Bildunterschriften der Schritte (Liste, Objekt oder Text; Schlüssel wie caption) */
  CP.schritteLesen = (stRoh, melde) => {
    const st = Array.isArray(stRoh) ? stRoh : (stRoh && typeof stRoh === 'object' ? Object.values(stRoh) : (typeof stRoh === 'string' ? GS.strs(stRoh) : []));
    if (!st.length) return [];
    if (st.length > 40) melde('hinweis', 'Nur die ersten {n} Schritte übernommen', { n: 40 });
    let umbenannt = 0;
    const out = st.slice(0, 40).map((s) => {
      if (s == null || typeof s !== 'object') return { titel: '', text: CP.text(s, 500) };
      const q = kmap(s), h = (namen) => { const n = namen.find((x) => q[x] && s[q[x]] != null); return n ? s[q[n]] : undefined; };
      if (!q.titel && !q.text && (h(ST_TITEL) != null || h(ST_TEXT) != null)) umbenannt++;
      const o2 = { titel: CP.text(h(ST_TITEL), 160), text: CP.text(h(ST_TEXT), 500) }; const nz = h(ST_NOTIZ); if (nz != null) o2.notiz = CP.text(nz, 1000);
      return o2;
    });
    if (umbenannt) melde('hinweis', umbenannt === 1 ? 'Schritt mit anderen Schlüsseln (etwa caption) gelesen' : '{n} Schritte mit anderen Schlüsseln (etwa caption) gelesen', { n: umbenannt }, 'name');
    return out;
  };
  /* Meldungen, die für einen Teil einer Folie nicht gelten: Titel (dort Zwischenüberschrift) und Quelle (steht an der Folie) */
  CP.teilMeldung = (x) => !(x.v === 'Titel fehlt' || /^Titel „\{t\}“ ist eher ein Thema/.test(x.v || '') || x.v === 'Quelle fehlt, obwohl die Grafik Zahlen zeigt');
  CP.titelPruefen = (t, melde) => {
    if (!/[a-zäöüß]\s+[a-zäöüß]/i.test(t) || t.split(/\s+/).length < 4) melde('hinweis', 'Titel „{t}“ ist eher ein Thema als eine Aussage', { t: t.slice(0, 40) }, 'text');
    else if (t.length > 110) melde('hinweis', 'Der Titel hat {n} Zeichen; empfohlen sind höchstens 110', { n: t.length }, 'text');
  };
  /* Antwort auf den Auftrag „Storyline“: Eintrag mit der Kennung einer bestehenden Grafik (ref). Übernommen werden nur Titel, Untertitel,
     Fußnote und Bildunterschriften; Modul, Felder, Daten und Quelle bleiben wie in der bestehenden Grafik. */
  const REF = ['ref', 'bezug', 'referenz', 'reference', 'grafikid', 'graphicid', 'kennung', 'id'];
  const BEZUG_TEXTE = ['titel', 'untertitel', 'fussnote'];
  CP.bezugVon = (o) => {
    if (!o || typeof o !== 'object' || Array.isArray(o) || !A.p || !Array.isArray(A.p.grafiken)) return null;
    const km = kmap(o);
    for (const n of REF) { const k = km[n]; if (k == null || o[k] == null || typeof o[k] === 'object') continue; const g = (GS.grafikVon ? GS.grafikVon(A.p, String(o[k]).trim()) : A.p.grafiken.find((x) => x.id === String(o[k]).trim())); if (g) return g; }
    return null;
  };
  CP.bezugLesen = (o, alt) => {
    const issues = [], add = (sev, msg, v, p, art) => { if (!issues.some((i) => i.msg === msg && i.sev === sev)) issues.push({ sev, msg, v: v || msg, p, art }); };
    const melde = (sev, v, p, art) => S.melde(add, sev, v, p, art);
    const km = kmap(o), benutzt = new Set(REF.map((n) => km[n]).filter((k) => k != null));
    const hol = (namen) => { for (const n of namen) { const k = km[n]; if (k != null && o[k] != null) { benutzt.add(k); return o[k]; } } return undefined; };
    const texte = {}; S.marken = 0;
    BEZUG_TEXTE.forEach((k) => { const v = hol(ALLG[k].filter((n) => n !== 'name')); if (v == null || typeof v === 'object') return; const t = CP.text(v, k === 'fussnote' ? 400 : 300); if (t) texte[k] = t; });
    const st = CP.schritteLesen(hol(ALLG.schritte), melde); if (st.length) texte.schritte = st;
    const mr = hol(ALLG.modul.slice(0, 4)); if (mr != null && CP.modulFinden(mr) !== alt.modul) melde('hinweis', 'Modul „{m}“ nicht übernommen; die bestehende Grafik behält ihre Darstellung', { m: String(typeof mr === 'object' ? JSON.stringify(mr) : mr).slice(0, 40) });
    if (['felder', 'daten', 'szene', 'quelle'].some((a) => hol(ALLG[a]) != null)) melde('hinweis', 'Quelle, Felder und Daten bleiben wie in der bestehenden Grafik');
    Object.keys(o).filter((k) => !benutzt.has(k) && !META.has(norm(k)) && o[k] != null && o[k] !== '').slice(0, 8).forEach((k) => melde('hinweis', 'Angabe „{f}“ ist unbekannt und wurde ignoriert', { f: k.slice(0, 40) }, 'ignoriert'));
    if (texte.titel) CP.titelPruefen(texte.titel, melde); else melde('hinweis', 'Kein neuer Titel; der bisherige bleibt');
    const g = CP.texteSetzen(GS.clone(alt), texte);
    return { g, issues, stat: {}, bezug: alt.id, texte };
  };
  /* Texte einer Antwort in eine Grafik setzen; Bildunterschriften je Schritt, übrige Angaben des Schritts (Notiz) bleiben */
  CP.texteSetzen = (g, t) => {
    BEZUG_TEXTE.forEach((k) => { if (t[k]) g[k] = t[k]; });
    if (t.schritte && t.schritte.length) { const alt = g.schritte || []; g.schritte = GS.range(Math.max(alt.length, t.schritte.length)).map((i) => (t.schritte[i] ? Object.assign({}, alt[i] || {}, GS.clone(t.schritte[i])) : alt[i])); }
    return g;
  };
  CP.grafikLesen = (o, idx, ctx) => {
    ctx = ctx || {};
    const issues = [], stat = {};
    const add = (sev, msg, v, p, art) => { if (!issues.some((i) => i.msg === msg && i.sev === sev)) issues.push({ sev, msg, v: v || msg, p, art }); };
    const melde = (sev, v, p, art) => S.melde(add, sev, v, p, art);
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    const km = kmap(o), benutzt = new Set(); S.marken = 0;
    const hol = (namen) => { for (const n of namen) { const k = km[n]; if (k != null && o[k] != null && !benutzt.has(k)) { benutzt.add(k); return o[k]; } } return undefined; };
    /* Modul */
    let modRoh = hol(['modul', 'module', 'modulschluessel', 'modulkey', 'charttype', 'darstellung', 'visualisierung', 'visualization', 'vorlage', 'template', 'diagrammtyp', 'grafiktyp']);
    let key = CP.modulFinden(modRoh);
    if (!key && modRoh == null) { for (const n of ['typ', 'type', 'chart', 'art', 'kind']) { const k = km[n]; if (k != null && typeof o[k] === 'string') { const t = CP.modulFinden(o[k]); if (t) { key = t; modRoh = o[k]; benutzt.add(k); break; } } } }
    const sz0 = o[km.szene] || o[km.scene];
    if (!key && (o[km.elemente] || o[km.elements] || (sz0 && typeof sz0 === 'object'))) { key = 'szene'; if (modRoh == null) melde('hinweis', 'Freie Szene an den Elementen erkannt', null, 'modul'); }
    /* ohne Modulangabe oder mit unbekanntem Namen: an den Feldern erkennen (unbekannter Name: Warnung, damit die Wahl geprüft wird) */
    if (!key) {
      const f0 = o[km.felder] || o[km.fields];
      const namen = Object.keys(f0 && typeof f0 === 'object' && !Array.isArray(f0) ? f0 : {}).concat(Object.keys(o).filter((k) => !META.has(norm(k)) && !Object.keys(ALLG).some((x) => ALLG[x].includes(norm(k)))));
      key = CP.modulAusFeldern(namen);
      if (key && modRoh == null) melde('hinweis', 'Modul fehlt; an den Feldern als „{m}“ erkannt', { m: { t: GS.MODULE[key].name, m: key } }, 'modul');
      else if (key) { melde('warnung', 'Modul „{r}“ ist unbekannt; an den Feldern als „{m}“ erkannt. Prüfen Sie die Wahl.', { r: String(typeof modRoh === 'object' ? JSON.stringify(modRoh) : modRoh).slice(0, 40), m: { t: GS.MODULE[key].name, m: key } }, 'modul'); modRoh = key; }
    }
    if (!key) {
      const roh = typeof modRoh === 'object' ? JSON.stringify(modRoh) : String(modRoh == null ? '' : modRoh);
      const vor = roh ? CP.modulVorschlaege(roh) : [];
      if (!roh) melde('fehler', 'Grafik {n} nennt kein Modul und wurde nicht übernommen. Ergänzen Sie "modul" mit einem Schlüssel aus dem Katalog.', { n: idx + 1 });
      else if (vor.length) melde('fehler', 'Modul „{m}“ ist unbekannt (ähnlich: {v}); Grafik {n} wurde nicht übernommen', { m: roh.slice(0, 40), v: vor.join(', '), n: idx + 1 });
      else melde('fehler', 'Modul „{m}“ ist unbekannt; Grafik {n} wurde nicht übernommen', { m: roh.slice(0, 40), n: idx + 1 });
      return { g: null, issues, titel: CP.text(o[km.titel] || o[km.title], 80) };
    }
    if (modRoh != null && String(modRoh) !== key) melde('hinweis', 'Modul „{m}“ als „{k}“ erkannt: {n}', { m: String(typeof modRoh === 'object' ? JSON.stringify(modRoh) : modRoh).slice(0, 40), n: { t: GS.MODULE[key].name, m: key }, k: key }, 'modul');
    /* Vorgaben (Beschriftungen, Einheiten) in der Sprache der Antwort, damit eine englische Antwort keine deutschen Vorgaben erhält */
    const lang = GS.I18N.gueltig(ctx.sprache) ? ctx.sprache : GS.inhalt;
    const m = GS.MODULE[key], g = lang !== GS.inhalt ? A.mitInhalt(lang, () => GS.neueGrafik(key, false)) : GS.neueGrafik(key, false);
    /* Texte */
    const textFeld = (namen, max, name) => {
      const v = hol(namen); if (v == null) return '';
      const roh = Array.isArray(v) ? v.filter((x) => x == null || typeof x !== 'object').join(name === 'Quelle' ? '; ' : '\n') : (typeof v === 'object' ? '' : String(v));
      const s = CP.text(roh, 100000);
      if (s.length > max) { melde('warnung', '{f} auf {n} Zeichen gekürzt', { f: { t: name }, n: max }, 'text'); return s.slice(0, max).trim(); }
      return s;
    };
    g.titel = textFeld(ALLG.titel.filter((n) => n !== 'name' || !(m.felder || []).some((f) => f.k === 'name')), 300, 'Titel');
    g.untertitel = textFeld(ALLG.untertitel, 300, 'Untertitel');
    g.quelle = textFeld(ALLG.quelle, 300, 'Quelle');
    g.fussnote = textFeld(ALLG.fussnote, 400, 'Fußnote');
    const altv = hol(ALLG.alt); if (altv != null) g.alt = CP.text(altv, 600);
    /* Kennzeichnung */
    const kzr = hol(ALLG.kennzeichnung.filter((n) => !(m.felder || []).some((f) => norm(f.k) === n)));
    if (kzr == null || kzr === '') g.kennzeichnung = '';
    else {
      const n = norm(kzr), lab = GS.KENNZEICHNUNG.find((x) => norm(x[0]) === n || norm(x[1]) === n || norm(GS.I18N.roh('en', x[1], null, true)) === n);
      const k = lab ? lab[0] : KZW[n];
      if (k !== undefined) { g.kennzeichnung = k; if (k !== String(kzr) && !(lab && [lab[1], GS.I18N.roh('en', lab[1], null, true)].some((x) => norm(x) === n))) melde('hinweis', 'Kennzeichnung „{k}“ als „{w}“ gelesen', { k: String(kzr).slice(0, 30), w: { t: (GS.KENNZEICHNUNG.find((x) => x[0] === k) || ['', 'keine'])[1] } }, 'wert'); }
      else { g.kennzeichnung = 'annahme'; melde('hinweis', 'Kennzeichnung „{k}“ unbekannt, als Annahme markiert', { k: String(kzr).slice(0, 30) }); }
    }
    const fmt0 = hol(ALLG.format); if (fmt0 != null && GS.FORMATE[String(fmt0).trim()]) g.format = String(fmt0).trim();
    const pl0 = hol(['platz', 'position', 'placement']); if (pl0 != null && GS.FORMATE[g.format].platz && GS.FORMATE[g.format].platz.includes(String(pl0).trim())) g.platz = String(pl0).trim();
    const ms0 = hol(['massstab', 'scale']); if (ms0 != null && GS.FORMATE[g.format].folie && GS.MASSSTAB.includes(+ms0)) g.massstab = +ms0;
    const ra = hol(['rahmen', 'frame']); if (ra != null && (GS.RAHMEN || []).some((x) => x[0] === ra)) g.rahmen = ra;
    if (key === 'szene') {
      const r0 = hol(ALLG.szene);
      const roh = r0 && typeof r0 === 'object' ? r0 : (o[km.elemente] || o[km.elements] ? { layout: o[km.layout], elemente: o[km.elemente] || o[km.elements], schritte: o[km.schritte] || o[km.steps] } : null);
      ['elemente', 'elements', 'layout', 'schritte', 'steps'].forEach((n) => { if (km[n] && !r0) benutzt.add(km[n]); });
      if (!roh) melde('fehler', 'Freie Szene ohne Elemente');
      else {
        try { const r = S.pruefen(roh); r.issues.forEach((x) => add(x.sev, x.msg, x.v, x.p, x.art)); g.szene = r.szene; stat.elemente = r.szene.elemente.length; }
        catch (e) { melde('fehler', e.vorlage || e.message); }
      }
      if (!g.szene || !g.szene.elemente.length) return { g: null, issues, titel: g.titel };
    } else {
      /* Felder: aus "felder", ohne Datentabelle auch aus "daten", dazu Felder, die auf oberster Ebene stehen */
      let fq = hol(ALLG.felder);
      /* Felder als Liste aus Name und Wert: [{ "name": "bac", "value": "1,800" }] */
      if (Array.isArray(fq)) {
        const o2 = {}; let n2 = 0;
        fq.forEach((x) => { if (!x || typeof x !== 'object' || Array.isArray(x)) return; const q = kmap(x), nk = ['name', 'key', 'field', 'feld', 'k', 'id', 'schluessel'].find((y) => q[y] && x[q[y]] != null && typeof x[q[y]] !== 'object'), wk = ['value', 'wert', 'val', 'v', 'inhalt'].find((y) => q[y] && x[q[y]] !== undefined); if (nk && wk) { o2[String(x[q[nk]])] = x[q[wk]]; n2++; } });
        if (n2) { melde('hinweis', '„felder“ als Liste aus Name und Wert geliefert, als Felder übernommen', null, 'form'); stat.form = (stat.form || 0) + 1; fq = o2; }
        else { melde('warnung', 'Angabe „felder“ ist eine Liste ohne Namen und Werte und wurde nicht verwendet'); fq = null; }
      }
      const src = Object.assign({}, fq && typeof fq === 'object' && !Array.isArray(fq) ? fq : {});
      let dq = m.daten ? hol(ALLG.daten) : undefined;
      if (!m.daten) { const d0 = o[km.daten] != null ? 'daten' : (o[km.data] != null ? 'data' : null); if (d0) { const v = o[km[d0]]; if (v && typeof v === 'object' && !Array.isArray(v)) { Object.keys(v).forEach((k) => { if (src[k] === undefined) src[k] = v[k]; }); benutzt.add(km[d0]); } } }
      const istAllg = (k) => Object.keys(ALLG).some((a) => ALLG[a].includes(norm(k))) && (norm(k) === 'schritte' || norm(k) === 'steps' || !(m.felder || []).some((f) => norm(f.k) === norm(k)));
      const rest = Object.keys(o).filter((k) => !benutzt.has(k) && !META.has(norm(k)) && !istAllg(k));
      rest.forEach((k) => { if (src[k] !== undefined) return; const h = S.feldFinden(k, m.felder, key); if (h) { src[k] = o[k]; benutzt.add(k); melde('hinweis', 'Feld „{f}“ stand außerhalb von „felder“ und wurde übernommen', { f: k }, 'form'); } });
      g.felder = Object.assign({}, g.felder, S.reinigeFelder(m, src, add, { key, format: ctx.format || ctx.sprache, stat }));
      if (m.daten) {
        if (dq == null) { const tab = ['labels', 'kategorien', 'categories', 'series', 'reihen', 'datasets', 'rows', 'zeilen', 'columns', 'spalten'].filter((n) => km[n] && !benutzt.has(km[n])); if (tab.length) { dq = {}; tab.forEach((n) => { dq[km[n]] = o[km[n]]; benutzt.add(km[n]); }); } }
        const dopt = { key, format: ctx.format, sprache: ctx.sprache, felder: g.felder, stat };
        const d = CP.datenLesen(m, dq, add, dopt);
        if (d) {
          g.daten = d;
          /* Einheit aus den Werten („12,5 %“), wenn das Modul ein Feld einheit hat und keines geliefert wurde */
          const fe = (m.felder || []).find((f) => f.k === 'einheit');
          if (dopt.einheit && fe && !g.felder.einheit) { g.felder.einheit = dopt.einheit; melde('hinweis', 'Einheit „{e}“ aus den Werten übernommen', { e: dopt.einheit }, 'wert'); }
          /* Felder, die eine Spalte nennen: „(Kennung)“ erwartet den Schlüssel, „(Spaltenname)“ die Bezeichnung */
          (m.felder || []).filter((f) => (!f.typ || f.typ === 'text') && /Kennung|Spaltenname/.test(f.label || '') && g.felder[f.k]).forEach((f) => {
            const v = String(g.felder[f.k]), sp = d.spalten, nachName = /Spaltenname/.test(f.label);
            if (sp.some((x) => (nachName ? x.label : x.k) === v)) return;
            const n = norm(v), vor = sp.filter((x) => norm(x.k).indexOf(n) === 0 || norm(x.label).indexOf(n) === 0);
            const s = sp.find((x) => norm(x.label) === n || norm(x.k) === n) || (n.length >= 3 && vor.length === 1 ? vor[0] : null);
            if (s) { const neu = nachName ? s.label : s.k; if (neu !== v) { g.felder[f.k] = neu; melde('hinweis', '{f}: „{v}“ als Spalte „{s}“ gelesen', { f: { t: f.label, m: key, k: f.k }, v: v.slice(0, 40), s: neu }, 'name'); } }
          });
          /* Spalte mit Status (Tabelle): Ampeln, Emoji und ja/teilweise/nein als Statuswerte lesen */
          (m.felder || []).filter((f) => /Spalte mit Status/.test(f.label || '') && g.felder[f.k]).forEach((f) => {
            const i = d.spalten.findIndex((x) => x.k === g.felder[f.k]); if (i < 0) return;
            let n = 0; const fremd = [];
            d.zeilen.forEach((z) => { const v = z[i]; if (v === '' || v == null) return; const eigen = (d.spalten[i].opt || []).some((o) => Array.isArray(o) && String(o[1]).trim().toLowerCase() === String(v).trim().toLowerCase()); if (eigen || (GS.statusStufe && GS.statusStufe(v))) return; const a = CP.statusWert(v); if (a) { if (a !== v) n++; z[i] = a; } else fremd.push(String(v)); });
            if (n || !fremd.length) d.spalten[i].typ = 'auswahl';
            if (n) { melde('hinweis', n === 1 ? '1 Wert in Spalte „{s}“ als Status gelesen' : '{n} Werte in Spalte „{s}“ als Status gelesen', { n, s: d.spalten[i].label }, 'wert'); stat.werte = (stat.werte || 0) + n; }
            if (fremd.length) melde('warnung', fremd.length === 1 ? 'Wert „{v}“ in Spalte „{s}“ ist kein Statuswert und erscheint ohne Farbe' : '{n} Werte in Spalte „{s}“ sind keine Statuswerte und erscheinen ohne Farbe (etwa „{v}“)', { n: fremd.length, s: d.spalten[i].label, v: fremd[0].slice(0, 30) });
          });
        } else if (!m.daten.optional) melde('warnung', 'Keine Daten geliefert; die Grafik zeigt eine leere Fläche, bis Sie Werte eintragen');
      } else if (dq != null) melde('hinweis', 'Dieses Modul hat keine Datentabelle; „daten“ wurde nicht verwendet');
      const per = hol(ALLG.perioden); if (per && (per === true || per.an || per.on)) g.perioden = { an: true };
    }
    /* Animationsplan, Schritte, Tempo */
    const sp = hol(ALLG.schrittplan);
    if (sp != null && sp !== '') {
      const p = CP.planFinden(m, sp, key);
      if (p) { g.schrittplan = p; if (p !== String(sp)) melde('hinweis', 'Animationsplan „{p}“ als „{s}“ gelesen', { p: String(sp).slice(0, 40), s: { t: (m.plaene.find((x) => x[0] === p) || [p, p])[1], m: key } }, 'wert'); }
      else melde('hinweis', 'Animationsplan „{p}“ unbekannt, Standard „{s}“ verwendet', { p: String(sp).slice(0, 40), s: { t: (m.plaene.find((x) => x[0] === m.planStd) || [m.planStd, m.planStd])[1], m: key } });
    }
    const sl = CP.schritteLesen(key === 'szene' ? null : hol(ALLG.schritte), melde);
    if (sl.length) g.schritte = sl;
    const an = hol(ALLG.anim), tp0 = hol(ALLG.tempo);
    const tpRoh = an && typeof an === 'object' ? (an.tempo != null ? an.tempo : an.speed != null ? an.speed : an.pace) : (typeof an === 'string' ? an : tp0);
    if (tpRoh != null && tpRoh !== '') { const tp = GS.TEMPO[tpRoh] ? tpRoh : TEMPOW[norm(tpRoh)]; if (tp && GS.TEMPO[tp]) { g.anim.tempo = tp; if (tp !== tpRoh) melde('hinweis', 'Tempo „{t}“ als „{s}“ gelesen', { t: String(tpRoh).slice(0, 20), s: tp }, 'wert'); } else melde('hinweis', 'Tempo „{t}“ unbekannt, normal verwendet', { t: String(tpRoh).slice(0, 20) }); }
    const ha = an && typeof an === 'object' ? (an.halten != null ? an.halten : an.hold != null ? an.hold : an.dauer != null ? an.dauer : an.duration) : undefined;
    if (ha != null) { const z = S.zahlLesen(typeof ha === 'number' ? ha : String(ha).replace(/\s*(s|sek|sekunden|sec|seconds?)\.?$/i, ''), 'en'); if (z) g.anim.halten = GS.clamp(z.n, 0.5, 20); }
    /* Statusliste: Stufenwörter (hoch, mittel, niedrig) als Status lesen und als gezeigtes Wort behalten */
    if (key === 'status') {
      const fr = o[km.felder] || o[km.fields], roh = fr && typeof fr === 'object' && Array.isArray(fr.eintraege) ? fr.eintraege : (Array.isArray(o.eintraege) ? o.eintraege : []), el = (g.felder || {}).eintraege || [];
      if (roh.length === el.length) roh.forEach((r, i) => {
        const w = r && typeof r === 'object' && typeof r.status === 'string' ? r.status.trim() : '', st = w && GS.statusStufe ? GS.statusStufe(w) : null;
        if (!st || GS.STATUS.some((x) => x[0] === w)) return;
        el[i].status = st; if (!String(el[i].wort || '').trim() && w.toLowerCase() !== GS.t((GS.STATUS.find((x) => x[0] === st) || [])[1] || '').toLowerCase()) el[i].wort = w.slice(0, 40);
        for (let n = issues.length - 1; n >= 0; n--) if (/^Wert „\{v\}“ für \{f\} unbekannt/.test(issues[n].v || '') && issues[n].p && String(issues[n].p.v) === w) issues.splice(n, 1);
      });
    }
    /* Folie aus mehreren Teilen: jeder Teil ist eine Grafik in einem Feld */
    if (key === 'folie') {
      const au = hol(['aufteilung', 'layout']); if (au != null && GS.AUFTEILUNG[String(au).trim()]) g.felder.aufteilung = String(au).trim();
      const tr = hol(['teile', 'parts', 'inhalte', 'felderinhalt']), nF = GS.aufteilung(g).felder.length;
      const merk = S.marken;
      if (Array.isArray(tr) && !ctx.teil) {
        g.teile = [];
        tr.slice(0, 8).forEach((to, ti) => {
          if (!to || typeof to !== 'object' || Array.isArray(to)) return;
          const fk = Object.keys(to).find((k) => ['feld', 'field', 'position'].includes(norm(k))), fw = fk != null ? Math.round(+to[fk]) : NaN;
          let feld = fw >= 1 ? fw - 1 : ti; const q = Object.assign({}, to); if (fk != null) delete q[fk];
          const mk = Object.keys(q).find((k) => ['massstab', 'scale'].includes(norm(k))), mw = mk != null ? +q[mk] : NaN; if (mk != null) delete q[mk];
          if (g.teile.some((t) => t.feld === feld)) { const frei = GS.range(nF).find((n) => !g.teile.some((t) => t.feld === n)); if (frei == null) { melde('warnung', 'Teil {n} der Folie hat kein freies Feld und wurde nicht übernommen', { n: ti + 1 }); return; } feld = frei; }
          if (feld >= nF) { melde('warnung', 'Teil {n} der Folie: Feld {f} gibt es in der Aufteilung {a} nicht; der Teil wurde nicht übernommen', { n: ti + 1, f: feld + 1, a: g.felder.aufteilung || '1-1' }); return; }
          const r = CP.grafikLesen(q, idx, Object.assign({}, ctx, { teil: true }));
          if (!r || !r.g || r.g.modul === 'folie' || r.g.modul === 'lagebild') { melde('warnung', 'Teil {n} der Folie konnte nicht gelesen werden und fehlt', { n: ti + 1 }); return; }
          r.issues.forEach((x) => { if (x.sev !== 'hinweis' && CP.teilMeldung(x)) add(x.sev, GS.t('Feld {n}: {w}', { n: feld + 1, w: x.msg }), 'Feld {n}: {w}', { n: feld + 1, w: x.msg }); });
          r.g.id = GS.uid('g'); r.g.feld = feld; if (GS.MASSSTAB.includes(mw)) r.g.massstab = mw;
          g.teile.push(r.g);
        });
        if (!g.teile.length) melde('warnung', 'Die Folie nennt keine lesbaren Teile; Felder im Studio füllen');
      } else if (!ctx.teil) melde('warnung', 'Die Folie nennt keine lesbaren Teile; Felder im Studio füllen');
      S.marken = merk;
      if (!g.quelle && (g.teile || []).some((t) => !t.quelle && t.daten && t.daten.zeilen && t.daten.zeilen.length)) melde('warnung', 'Quelle fehlt, obwohl die Grafik Zahlen zeigt');
    }
    /* Übrige Angaben */
    Object.keys(o).filter((k) => !benutzt.has(k) && !META.has(norm(k)) && !Object.keys(ALLG).some((a) => ALLG[a].includes(norm(k))) && o[k] != null && o[k] !== '').slice(0, 8).forEach((k) => { melde(o[k] && typeof o[k] === 'object' ? 'warnung' : 'hinweis', 'Angabe „{f}“ ist unbekannt und wurde ignoriert', { f: k.slice(0, 40) }, 'ignoriert'); stat.ignoriert = (stat.ignoriert || 0) + 1; });
    if (S.marken) melde('hinweis', S.marken === 1 ? 'Quellenmarke wie [1] aus einem Text entfernt' : 'Quellenmarken wie [1] aus {n} Texten entfernt', { n: S.marken }, 'text');
    /* Prüfung der Texte */
    if (!g.titel) melde('warnung', 'Titel fehlt'); else CP.titelPruefen(g.titel, melde);
    const zahlenFelder = (defs, f) => (defs || []).some((d) => { const v = f && f[d.k]; if (d.typ === 'zahl') return typeof v === 'number'; if (d.typ === 'liste' && Array.isArray(v)) return v.some((it) => zahlenFelder(d.sub, it)); return false; });
    if (!g.quelle && ((g.daten && g.daten.zeilen.length) || zahlenFelder(m.felder, g.felder))) melde('warnung', 'Quelle fehlt, obwohl die Grafik Zahlen zeigt');
    return { g, issues, stat };
  };

  /* Sprache und Zahlschreibweise der Antwort: Zahlen wie 1.234,5 oder 1,234.5; sonst nach den Wörtern der Texte */
  CP.materialSprache = (teile) => {
    const texte = []; let n = 0;
    const walk = (x, t) => { if (n > 20000 || t > 12) return; if (typeof x === 'string') { texte.push(x); n++; } else if (x && typeof x === 'object') Object.keys(x).forEach((k) => walk(x[k], t + 1)); };
    teile.forEach((t) => walk(t.obj, 0));
    const fmt = S.zahlFormat(texte), alle = texte.join(' ').slice(0, 60000);
    let de = (alle.match(/\b(und|der|die|das|mit|für|nicht|ist|sind|wird|von|vom|im|zu|zum|zur|den|dem|des|eine?|einer|eines|bei|nach|auf|aus|als|auch|oder|über|unter|mehr|noch|nur|seit|bis|je|wie|sich)\b/gi) || []).length + (alle.match(/[äöüß]/g) || []).length / 3;
    let en = (alle.match(/\b(and|the|with|for|not|is|are|was|were|has|have|of|to|a|by|on|from|at|as|than|more|less|per|its|their|this|that|all|each|over|after|before|into|will|be|been|but|or|only|most|many|twice|our|we|you)\b/gi) || []).length;
    /* Schlüssel der Antwort zählen halb: „title“, „fields“, „data“ gegenüber „titel“, „felder“, „daten“ */
    const KEN = new Set(['graphics', 'module', 'title', 'subtitle', 'source', 'fields', 'data', 'steps', 'caption', 'value', 'label']), KDE = new Set(['grafiken', 'modul', 'titel', 'untertitel', 'quelle', 'felder', 'daten', 'schritte', 'wert', 'bezeichnung']);
    let nk = 0; const schl = (x, t) => { if (nk > 5000 || t > 8 || !x || typeof x !== 'object') return; Object.keys(x).forEach((k) => { nk++; const n = norm(k); if (KEN.has(n)) en += 0.5; if (KDE.has(n)) de += 0.5; schl(x[k], t + 1); }); };
    teile.forEach((t) => schl(t.obj, 0));
    const sprache = de || en ? (de >= en ? 'de' : 'en') : GS.inhalt;
    return { format: fmt, sprache };
  };
  CP.lesen = (txt, kennung) => {
    const ex = CP.extrahieren(txt), list = [], bericht = [], allg = [];
    const ms = CP.materialSprache(ex.teile), ctx = { format: ms.format, sprache: ms.sprache };
    let meta = null, auftrag = null, doppelt = 0, keineGrafik = 0, verworfen = 0, doppeltRef = 0;
    const gesehen = new Set(), bezuege = new Set();
    ex.teile.forEach((t) => {
      const k = CP.kandidaten(t.obj);
      if (k.auftrag) auftrag = k.auftrag; if (k.meta) meta = k.meta;
      k.list.forEach((o, i) => {
        if (!o || typeof o !== 'object' || Array.isArray(o)) { if (o != null && o !== '') keineGrafik++; return; }
        let sig = ''; try { sig = JSON.stringify(o); } catch (e) { sig = String(Math.random()); }
        if (gesehen.has(sig)) { doppelt++; return; } gesehen.add(sig);
        const alt = CP.bezugVon(o);
        if (alt) { if (bezuege.has(alt.id)) { doppeltRef++; return; } bezuege.add(alt.id); }
        let r = null;
        try { r = alt ? CP.bezugLesen(o, alt) : CP.grafikLesen(o, list.length + bericht.length, ctx); }
        catch (e) { r = { g: null, issues: [{ sev: 'fehler', msg: GS.t('Grafik {n} konnte nicht gelesen werden: {f}', { n: list.length + bericht.length + 1, f: e.message }), v: 'Grafik {n} konnte nicht gelesen werden: {f}', p: { n: list.length + bericht.length + 1, f: e.message } }] }; }
        if (!r) return;
        if (t.teil && i >= (t.ganz || 0)) {
          if (Object.keys(o).length <= 1) { verworfen++; return; }
          const v = 'Die Antwort bricht in dieser Grafik ab; Angaben am Ende fehlen. Nutzen Sie den Auftrag „Abgebrochene Antwort fortsetzen“.'; r.issues.unshift({ sev: 'warnung', msg: GS.t(v), v }); r.teil = true;
        }
        if (r.g) list.push({ g: r.g, issues: r.issues, stat: r.stat || {}, teil: !!r.teil, bezug: r.bezug || null, texte: r.texte || null });
        else bericht.push({ titel: GS.t('Nicht übernommen'), name: r.titel || '', issues: r.issues });
      });
    });
    /* abgebrochene Grafik durch die vollständige Fassung aus einer Fortsetzung ersetzen; gleiche Titel melden */
    const ersetzt = [];
    for (let i = list.length - 1; i >= 0; i--) {
      const it = list[i]; if (!it.teil) continue;
      const voll = list.find((x) => !x.teil && x.g.modul === it.g.modul && x.g.titel && x.g.titel === it.g.titel);
      if (voll) { ersetzt.push(it.g.titel); list.splice(i, 1); }
    }
    list.forEach((it, i) => {
      const gleich = list.findIndex((x, j) => j < i && x.g.modul === it.g.modul && x.g.titel && x.g.titel === it.g.titel);
      if (gleich >= 0) S.melde((sev, msg, v, p, art) => it.issues.push({ sev, msg, v, p, art }), 'hinweis', 'Gleicher Titel wie Grafik {n}; prüfen Sie, ob beide gebraucht werden', { n: gleich + 1 });
    });
    const am = (sev, v, p) => S.melde((s2, msg, v2, p2) => allg.push({ sev: s2, msg, v: v2, p: p2 }), sev, v, p);
    if (ex.gerettet) am('hinweis', ex.gerettet === 1 ? 'Abgebrochene Antwort teilweise gerettet' : '{n} abgebrochene Antworten teilweise gerettet', { n: ex.gerettet });
    if (ex.repariert) am('warnung', ex.repariert === 1 ? 'Ein fehlerhafter JSON-Block wurde nur bis zum Fehler gelesen; prüfen Sie die Inhalte' : '{n} fehlerhafte JSON-Blöcke wurden nur bis zum Fehler gelesen; prüfen Sie die Inhalte', { n: ex.repariert });
    if (ex.verloren + verworfen) am('warnung', ex.verloren + verworfen === 1 ? '1 Block ohne vollständige Grafik verworfen' : '{n} Blöcke ohne vollständige Grafik verworfen', { n: ex.verloren + verworfen });
    if (!list.length && !bericht.length && ex.teile.every((t) => t.teil)) throw fehler('offen', 'Das JSON ist unvollständig: Die Antwort bricht ab, bevor eine Grafik vollständig ist. Nutzen Sie den Auftrag „Abgebrochene Antwort fortsetzen“ und fügen Sie beide Antworten hintereinander ein.');
    ersetzt.reverse().forEach((t) => am('hinweis', 'Abgebrochene Grafik „{t}“ durch die vollständige Fassung aus der Fortsetzung ersetzt', { t: String(t).slice(0, 60) }));
    if (doppeltRef) am('hinweis', doppeltRef === 1 ? 'Eine bestehende Grafik war mehrfach genannt; der erste Eintrag gilt' : '{n} bestehende Grafiken waren mehrfach genannt; jeweils der erste Eintrag gilt', { n: doppeltRef });
    if (doppelt) am('hinweis', doppelt === 1 ? 'Eine Grafik war doppelt enthalten und wurde einmal übernommen' : '{n} Grafiken waren doppelt enthalten und wurden einmal übernommen', { n: doppelt });
    if (keineGrafik) am('warnung', keineGrafik === 1 ? 'Ein Eintrag in der Liste ist keine Grafik und wurde übersprungen' : '{n} Einträge in der Liste sind keine Grafiken und wurden übersprungen', { n: keineGrafik });
    if (kennung && auftrag && auftrag !== kennung) am('hinweis', 'Die Antwort gehört zu Auftrag {a}, zuletzt erzeugt wurde {k}', { a: auftrag, k: kennung });
    return { list, bericht, allg, meta, auftrag, sprache: ms.sprache, format: ms.format };
  };

  /* ================================================================ Dialog */
  CP.zustand = { reiter: 'auftrag', auftrag: 'daten', werte: {}, kennung: null, text: '', geprueft: null, ergebnis: null, wahl: null };
  const mac = () => /Mac|iPhone|iPad/.test((navigator && (navigator.platform || navigator.userAgent)) || '');
  CP.kopieren = async (txt, knopf) => {
    let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (x) { ok = false; } ta.remove();
    }
    A.toast(ok ? GS.t('In die Zwischenablage kopiert') : GS.t('Kopieren nicht möglich, bitte Text markieren und kopieren'));
    if (ok && knopf && knopf.isConnected) { const t = knopf.innerHTML; knopf.textContent = GS.t('Kopiert'); setTimeout(() => { if (knopf.isConnected) knopf.innerHTML = t; }, 1400); }
    return ok;
  };
  const sevName = (s) => GS.t(SEV[s] || 'Hinweis');
  const befundZeile = (i) => '<div class="bericht-zeile"><span class="sev ' + esc(i.sev) + '">' + esc(sevName(i.sev)) + '</span><span>' + esc(i.msg) + '</span></div>';
  CP.oeffnen = (opt) => {
    opt = opt || {};
    const Z = CP.zustand; if (opt.text) { Z.reiter = 'antwort'; Z.text = opt.text; Z.geprueft = null; }
    const box = document.createElement('div'); box.className = 'cp';
    const I = (n) => GS.ikon(n);
    let dlg = null, lauf = 0;
    const tasteText = () => (mac() ? '⌘+Enter' : GS.t('Strg+Eingabe'));
    const render = (fokus) => {
      const reiter = [['auftrag', GS.t('Auftrag erzeugen')], ['antwort', GS.t('Antwort übernehmen')], ['einrichten', GS.t('{a} einrichten', { a: GS.ASSISTENT })]];
      let h = '<div class="reiter" role="tablist">' + reiter.map((r) => '<button role="tab" data-r="' + r[0] + '" aria-selected="' + (Z.reiter === r[0]) + '" tabindex="' + (Z.reiter === r[0] ? 0 : -1) + '" class="' + (Z.reiter === r[0] ? 'aktiv' : '') + '">' + esc(r[1]) + '</button>').join('') + '</div><div class="cp-inhalt" role="tabpanel">';
      const sprachHinweis = GS.inhalt !== GS.sprache ? '<div class="hinweis-box cp-sprache">' + esc(GS.t('Aufträge, Anweisung und Wissensdatei folgen der Sprache der Grafiken: {s}.', { s: A.spracheName ? A.spracheName(GS.inhalt) : GS.inhalt })) + '</div>' : '';
      if (Z.reiter === 'auftrag') {
        const a = CP.AUFTRAEGE.find((x) => x.id === Z.auftrag) || CP.AUFTRAEGE[0];
        h += '<div class="cp-zwei">';
        h += '<div class="cp-liste">' + CP.GRUPPEN_A.map((gr) => '<h3>' + esc(GS.t(gr)) + '</h3>' + CP.AUFTRAEGE.filter((x) => x.gruppe === gr).map((x) => '<button class="option' + (x.id === a.id ? ' aktiv' : '') + '" data-a="' + x.id + '"><span><b>' + esc(GS.t(x.titel)) + '</b><span>' + esc(GS.t(x.wann)) + '</span></span></button>').join('')).join('') + '</div>';
        const w = Z.werte[a.id] = Z.werte[a.id] || {};
        const cur = A.g();
        h += '<div><div class="hinweis-box">' + esc(GS.t(a.wann)) + (a.aktuell && cur ? ' ' + esc(GS.t('Bezieht sich auf die aktuelle Grafik „{t}“.', { t: (cur.titel || GS.tm(cur.modul, GS.MODULE[cur.modul].name)).slice(0, 60) })) : '') + '</div>' + sprachHinweis;
        h += a.felder.map((f) => {
          const val = w[f[0]] != null ? w[f[0]] : (f[3] === 'modul' ? 'auto' : '');
          if (f[3] === 'modul') return '<div class="feld"><label for="cp-w-' + f[0] + '">' + esc(GS.t(f[1])) + '</label><select id="cp-w-' + f[0] + '" data-w="' + f[0] + '">' + CP.modulOptionen().map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></div>';
          return '<div class="feld"><label for="cp-w-' + f[0] + '">' + esc(GS.t(f[1])) + '</label><input type="text" id="cp-w-' + f[0] + '" data-w="' + f[0] + '" value="' + esc(val) + '" placeholder="' + esc(GS.t('zum Beispiel {x}', { x: GS.t(f[2]) })) + '"></div>';
        }).join('');
        if (!Z.kennung) Z.kennung = CP.kennung();
        const txt = CP.auftragText(a, w, Z.kennung);
        h += '<div class="feld"><label for="cp-auftrag-text" class="cp-laenge">' + esc(GS.t('Auftrag für {a} ({n} Zeichen)', { a: GS.ASSISTENT, n: GS.fmt(txt.length, 0) })) + '</label><textarea id="cp-auftrag-text" class="code cp-text" readonly>' + esc(txt) + '</textarea></div>';
        h += '<div class="cp-knoepfe"><button class="btn primaer" data-x="kopieren">' + I('duplicate') + esc(GS.t('Auftrag kopieren')) + '</button><button class="btn" data-x="weiter">' + esc(GS.t('Weiter zur Antwort')) + '</button><span class="cp-danach">' + esc(GS.t('Danach: {x}', { x: GS.t(a.danach) })) + '</span></div></div></div>';
      } else if (Z.reiter === 'antwort') {
        h += '<div class="hinweis-box">' + esc(GS.t('Fügen Sie die Antwort von {a} vollständig ein; Text vor oder nach dem JSON stört nicht. Mehrere Antworten hintereinander werden zusammengeführt. Es wird kein Code ausgeführt: jede Angabe wird gegen das Modulregister geprüft.', { a: GS.ASSISTENT })) + '</div>';
        h += '<div class="feld"><label for="cp-antwort">' + esc(GS.t('Antwort von {a}', { a: GS.ASSISTENT })) + '</label><textarea id="cp-antwort" class="code cp-eingabe" spellcheck="false" placeholder="' + esc('```json\n{ "format": "' + GS.FORMAT + '", "grafiken": [ … ] }\n```') + '">' + esc(Z.text) + '</textarea></div>';
        h += '<div class="cp-knoepfe"><button class="btn primaer" data-x="pruefen" title="' + esc(tasteText()) + '">' + I('confirm') + esc(GS.t('Prüfen')) + '</button><button class="btn" data-x="einfuegen">' + I('paper-clip') + esc(GS.t('Aus Zwischenablage einfügen')) + '</button><button class="btn flach" data-x="leeren"' + (Z.text ? '' : ' disabled') + '>' + esc(GS.t('Leeren')) + '</button><span class="cp-danach">' + esc(GS.t('Eingefügte Antworten werden sofort geprüft; {k} prüft erneut. Eine Datei lässt sich auch in das Feld ziehen.', { k: tasteText() })) + '</span></div><div class="cp-bericht" aria-live="polite"></div>';
      } else {
        const an = CP.anweisung();
        h += '<div class="hinweis-box">' + esc(GS.t('Richten Sie einmalig einen {a}-Agenten ein: Anweisung in das Feld „Anweisungen“ kopieren, Wissensdatei als Wissen hochladen. Danach genügen die kurzen Aufträge aus dem ersten Reiter. Ohne Agent können Sie die Anweisung auch an den Anfang eines Chats stellen.', { a: GS.ASSISTENT })) + '</div>' + sprachHinweis;
        h += '<div class="feld"><label for="cp-anweisung">' + esc(GS.t('Anweisung ({n} von {max} Zeichen)', { n: GS.fmt(an.length, 0), max: GS.fmt(8000, 0) })) + '</label><textarea id="cp-anweisung" class="code cp-text" readonly>' + esc(an) + '</textarea></div>';
        h += '<div class="cp-knoepfe"><button class="btn primaer" data-x="anw-kopieren">' + I('duplicate') + esc(GS.t('Anweisung kopieren')) + '</button><button class="btn" data-x="anw-laden">' + I('download') + esc(GS.t('Anweisung als Datei')) + '</button><button class="btn" data-x="wissen">' + I('download') + esc(GS.t('Wissensdatei (Modulkatalog)')) + '</button></div>';
        h += '<div class="hinweis-box cp-fuss">' + esc(GS.t('Antworten auf Deutsch und Englisch werden übernommen, unabhängig von der eingestellten Sprache.')) + '</div>';
      }
      h += '</div>';
      box.innerHTML = h;
      box.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { Z.reiter = b.getAttribute('data-r'); render('reiter'); }));
      const tl = $('[role=tablist]', box);
      if (tl) tl.addEventListener('keydown', (ev) => { if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return; const ids = reiter.map((r) => r[0]), i = ids.indexOf(Z.reiter); Z.reiter = ids[(i + (ev.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length]; ev.preventDefault(); render('reiter'); });
      box.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { Z.auftrag = b.getAttribute('data-a'); Z.kennung = null; render(); }));
      box.querySelectorAll('[data-w]').forEach((el) => {
        const upd = () => { const a = CP.AUFTRAEGE.find((x) => x.id === Z.auftrag); Z.werte[a.id][el.getAttribute('data-w')] = el.value; const ta = $('.cp-text', box); if (ta) { const t = CP.auftragText(a, Z.werte[a.id], Z.kennung); ta.value = t; const l = $('.cp-laenge', box); if (l) l.textContent = GS.t('Auftrag für {a} ({n} Zeichen)', { a: GS.ASSISTENT, n: GS.fmt(t.length, 0) }); } };
        el.oninput = upd; el.onchange = upd;
      });
      const ant = $('#cp-antwort', box);
      if (ant) {
        ant.oninput = () => { Z.text = ant.value; const l = $('[data-x="leeren"]', box); if (l) l.disabled = !Z.text; };
        ant.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); Z.text = ant.value; aktion('pruefen'); } });
        ant.addEventListener('paste', () => setTimeout(() => { Z.text = ant.value; aktion('pruefen'); }, 0));
        ant.addEventListener('dragover', (ev) => { ev.preventDefault(); ant.classList.add('cp-ziehen'); });
        ant.addEventListener('dragleave', () => ant.classList.remove('cp-ziehen'));
        ant.addEventListener('drop', (ev) => {
          const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]; ant.classList.remove('cp-ziehen'); if (!f) return;
          ev.preventDefault();
          if (f.size > 5e6) { A.toast(GS.t('Die Datei ist zu groß (höchstens 5 MB)')); return; }
          const r = new FileReader(); r.onload = () => { Z.text = String(r.result || ''); ant.value = Z.text; aktion('pruefen'); }; r.readAsText(f);
        });
      }
      box.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => aktion(b.getAttribute('data-x'), b)));
      if (Z.reiter === 'antwort' && Z.text && (opt.text || (Z.geprueft === Z.text && (Z.ergebnis || Z.fehlerObj)))) { opt.text = null; aktion('pruefen', null, true); }
      /* Fokus: nach einem Wechsel auf dem Reiter, sonst im ersten Eingabefeld (A.dialog setzt ihn nach 30 ms auf den ersten Knopf) */
      setTimeout(() => {
        if (!box.isConnected) return;
        const el = fokus === 'reiter' ? $('[role=tab][aria-selected=true]', box) : (Z.reiter === 'antwort' ? $('#cp-antwort', box) : (Z.reiter === 'auftrag' ? $('[data-w]', box) : $('[data-x="anw-kopieren"]', box)));
        if (el && fokus !== 'kein') el.focus();
      }, fokus ? 0 : 60);
    };
    const fehlerHtml = (e) => {
      const rep = CP.reparaturFuer(e);
      const a = rep && CP.AUFTRAEGE.find((x) => x.id === rep.id);
      return '<div class="befund fehler cp-fehler"><div class="bk"><strong>' + esc(GS.t('Nicht lesbar')) + '</strong><span class="sev fehler">' + esc(GS.t('Fehler')) + '</span></div><p>' + esc(e.vorlage ? GS.t(e.vorlage, e.werte) : e.message) + '</p>' +
        (e.stelle ? '<div class="cp-stelle-kopf">' + esc(GS.t('Zeile {z}, Spalte {s}', { z: e.stelle.zeile, s: e.stelle.spalte })) + '</div><pre class="cp-stelle" data-inhalt>' + esc(e.stelle.auszug) + '</pre>' : '') +
        (a ? '<div class="cp-knoepfe"><button class="btn" data-x="reparatur" data-auftrag="' + a.id + '">' + GS.ikon('chatbot') + esc(GS.t('Auftrag „{t}“ kopieren', { t: GS.t(a.titel) })) + '</button><button class="btn flach" data-x="auftrag-zeigen" data-auftrag="' + a.id + '">' + esc(GS.t('Auftrag ansehen')) + '</button></div>' : '') + '</div>';
    };
    const aktion = async (x, knopf, still) => {
      switch (x) {
        case 'kopieren': return CP.kopieren($('.cp-text', box).value, knopf);
        case 'weiter': Z.reiter = 'antwort'; return render('reiter');
        case 'anw-kopieren': return CP.kopieren(CP.anweisung(), knopf);
        case 'anw-laden': return A.download(new Blob([CP.anweisung()], { type: 'text/markdown;charset=utf-8' }), L(GS.inhalt, '{name}-Anweisung', { name: GS.NAME }) + '.md');
        case 'wissen': return A.download(new Blob([CP.wissensdatei()], { type: 'text/markdown;charset=utf-8' }), CP.katalogName() + '.md');
        case 'leeren': Z.text = ''; Z.geprueft = null; Z.ergebnis = null; Z.fehlerObj = null; Z.wahl = null; render(); return;
        case 'einfuegen': {
          let t = null; try { t = await navigator.clipboard.readText(); } catch (e) { t = null; }
          if (t == null || !String(t).trim()) { A.toast(GS.t('Kein Zugriff auf die Zwischenablage; bitte mit {k} in das Feld einfügen', { k: mac() ? '⌘+V' : GS.t('Strg+V') })); const ta = $('#cp-antwort', box); if (ta) ta.focus(); return; }
          Z.text = t; Z.geprueft = null; render('kein'); return aktion('pruefen');
        }
        case 'reparatur': {
          const id = knopf && knopf.getAttribute('data-auftrag'), a = CP.AUFTRAEGE.find((y) => y.id === id), rep = CP.reparaturFuer(Z.fehlerObj);
          if (!a) return; return CP.kopieren(CP.auftragText(a, rep && rep.id === id ? rep.werte : {}, Z.kennung || (Z.kennung = CP.kennung())), knopf);
        }
        case 'auftrag-zeigen': {
          const id = knopf && knopf.getAttribute('data-auftrag'), rep = CP.reparaturFuer(Z.fehlerObj);
          Z.auftrag = id; Z.reiter = 'auftrag'; Z.werte[id] = Object.assign({}, Z.werte[id] || {}, rep && rep.id === id ? rep.werte : {}); return render();
        }
        case 'pruefen': {
          const ziel = $('.cp-bericht', box); if (!ziel) return;
          const ta = $('#cp-antwort', box); if (ta) Z.text = ta.value;
          const nr = ++lauf;
          if (!(still && Z.geprueft === Z.text && (Z.ergebnis || Z.fehlerObj))) {
            Z.fehlerObj = null; Z.ergebnis = null;
            try { Z.ergebnis = CP.lesen(Z.text, Z.kennung); Z.wahl = Z.ergebnis.list.map(() => true); } catch (e) { Z.fehlerObj = e; }
            Z.geprueft = Z.text;
          }
          if (Z.fehlerObj) { ziel.innerHTML = fehlerHtml(Z.fehlerObj); ziel.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => aktion(b.getAttribute('data-x'), b))); return; }
          ziel.innerHTML = '<div class="cp-laedt">' + esc(GS.t('Vorschau wird erstellt …')) + '</div>';
          const html = await CP.berichtHtml(Z.ergebnis, Z.wahl);
          if (nr !== lauf || !ziel.isConnected) return;
          ziel.innerHTML = html; verdrahten(ziel);
          return;
        }
      }
    };
    const verdrahten = (ziel) => {
      const r = Z.ergebnis;
      const knoepfe = () => {
        const n = Z.wahl.filter(Boolean).length, eins = n === 1 && !!A.g();
        const pj = $('[data-u="projekt"]', ziel); if (pj) pj.disabled = !n;
        const neu = $('[data-u="neu"]', ziel); if (neu) { neu.disabled = !n; neu.querySelector('.bt').textContent = n ? GS.tn(n, '1 Grafik als neue übernehmen', '{n} Grafiken als neue übernehmen') : GS.t('Keine Grafik ausgewählt'); }
        ['ersetzen', 'texte'].forEach((k) => { const b = $('[data-u="' + k + '"]', ziel); if (b) { b.disabled = !eins; b.title = eins ? GS.t(k === 'ersetzen' ? 'Die aktuelle Grafik durch die ausgewählte ersetzen' : 'Titel, Untertitel, Quelle, Fußnote und Bildunterschriften in die aktuelle Grafik übernehmen') : GS.t('Wählen Sie genau eine Grafik aus'); } });
        const z = $('.cp-gewaehlt', ziel); if (z) z.textContent = GS.t('{a} von {b} ausgewählt', { a: GS.fmt(n, 0), b: GS.fmt(Z.wahl.length, 0) });
        ziel.querySelectorAll('.cp-karte[data-i]').forEach((k) => k.classList.toggle('aus', !Z.wahl[+k.getAttribute('data-i')]));
      };
      ziel.querySelectorAll('[data-wahl]').forEach((c) => (c.onchange = () => { Z.wahl[+c.getAttribute('data-wahl')] = c.checked; knoepfe(); }));
      ziel.querySelectorAll('[data-alle]').forEach((b) => (b.onclick = () => { const an = b.getAttribute('data-alle') === '1'; Z.wahl = Z.wahl.map(() => an); ziel.querySelectorAll('[data-wahl]').forEach((c) => { c.checked = an; }); knoepfe(); }));
      ziel.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => CP.uebernehmen(r, b.getAttribute('data-u'), dlg, Z.wahl, b)));
      /* Grafiksprache umstellen: Vorschauen und Bericht neu, die gelesenen Grafiken bleiben */
      ziel.querySelectorAll('[data-sprache]').forEach((b) => (b.onclick = () => { if (A.inhaltWechseln(b.getAttribute('data-sprache'))) { r.list.forEach((it) => { it.vorschau = null; }); aktion('pruefen', null, true); } }));
      knoepfe();
    };
    dlg = A.dialog({ titel: GS.t('{a}: Inhalte erzeugen und übernehmen', { a: GS.ASSISTENT }), inhalt: box, breit: true, knoepfe: [[GS.t('Schließen'), null, true]] });
    render();
    return dlg;
  };
  /* Kurzfassung je Grafik: was übernommen und was angepasst wurde */
  CP.zuordnung = (it) => {
    if (it.bezug) {
      const i = A.p.grafiken.findIndex((x) => x.id === it.bezug), t = it.texte || {}, ns = (t.schritte || []).length;
      return [GS.t('Texte für Grafik {n} des Projekts', { n: i + 1 })].concat(ns ? [GS.tn(ns, '1 Bildunterschrift', '{n} Bildunterschriften')] : []).join(', ') + ' · ' + GS.t('Darstellung und Daten bleiben');
    }
    const s = it.stat || {}, g = it.g, n = (art) => it.issues.filter((i) => i.art === art).length;
    const a = [], b = [];
    if (s.felder) a.push(GS.tn(s.felder, '1 Feld übernommen', '{n} Felder übernommen'));
    if (s.eintraege) a.push(GS.tn(s.eintraege, '1 Listeneintrag', '{n} Listeneinträge'));
    if (g.daten && g.daten.zeilen.length) a.push(GS.tn(g.daten.zeilen.length, '1 Datenzeile', '{n} Datenzeilen'));
    if (g.szene) a.push(GS.tn(g.szene.elemente.length, '1 Element', '{n} Elemente'));
    if ((g.schritte || []).length) a.push(GS.tn(g.schritte.length, '1 Bildunterschrift', '{n} Bildunterschriften'));
    const nm = n('name') + n('modul'), nw = s.werte || 0, nf = n('form'), ni = Math.max(s.ignoriert || 0, n('ignoriert'));
    if (nm) b.push(GS.tn(nm, '1 Name zugeordnet', '{n} Namen zugeordnet'));
    if (nw) b.push(GS.tn(nw, '1 Wert umgerechnet', '{n} Werte umgerechnet'));
    if (nf) b.push(GS.tn(nf, '1 Form umgewandelt', '{n} Formen umgewandelt'));
    if (ni) b.push(GS.tn(ni, '1 Angabe ignoriert', '{n} Angaben ignoriert'));
    return (a.length ? a.join(', ') : GS.t('nur Texte')) + ' · ' + (b.length ? b.join(', ') : GS.t('ohne Anpassungen'));
  };
  CP.berichtHtml = async (r, wahl) => {
    wahl = wahl || r.list.map(() => true);
    let h = '';
    if (r.allg.length) h += '<div class="cp-allg">' + r.allg.map(befundZeile).join('') + '</div>';
    const abgelehnt = r.bericht.map((b) => '<div class="befund fehler cp-karte cp-abgelehnt"><div class="bk"><strong>' + esc(GS.t('Nicht übernommen')) + '</strong><span class="sev fehler">' + esc(GS.t('Fehler')) + '</span></div>' + (b.name ? '<div class="cp-titel" data-inhalt>' + esc(b.name) + '</div>' : '') + b.issues.map(befundZeile).join('') + '</div>').join('');
    /* zurückgeben lohnt bei Warnungen, Fehlern und ignorierten Angaben (Inhalt, der sonst verloren geht) */
    const nBef = r.list.reduce((s2, it) => s2 + it.issues.filter((i) => i.sev !== 'hinweis' || i.art === 'ignoriert').length, 0) + r.bericht.length;
    const rep = nBef ? '<button class="btn" data-u="reparatur" title="' + esc(GS.t('Warnungen und Fehler als Auftrag für {a} kopieren', { a: GS.ASSISTENT })) + '">' + GS.ikon('chatbot') + esc(GS.t('Befunde an {a} zurückgeben', { a: GS.ASSISTENT })) + '</button>' : '';
    if (!r.list.length) return h + '<div class="befund fehler"><div class="bk"><strong>' + esc(GS.t('Keine Grafik erkannt')) + '</strong></div>' + esc(GS.t('Die Antwort enthält keine übernehmbare Grafik. Prüfen Sie Modulschlüssel und Format.')) + '</div><div class="cp-karten">' + abgelehnt + '</div>' + (rep ? '<div class="cp-knoepfe">' + rep + '</div>' : '');
    /* Sprache der Antwort weicht von der Sprache der Grafiken ab: Hinweis und Umstellung mit einem Klick */
    if (r.sprache && GS.I18N.gueltig(r.sprache) && r.sprache !== GS.inhalt && A.darfBearbeiten && A.darfBearbeiten()) {
      h += '<div class="hinweis-box cp-sprachwahl"><span>' + esc(GS.t('Die Antwort ist in einer anderen Sprache als die Grafiken des Projekts (Antwort: {a}, Grafiken: {p}). Vorgaben wie Achsentitel folgen der Antwort; was die Grafiken selbst beschriften, etwa Summen und Hinweise, erscheint in der Sprache der Grafiken.', { a: A.spracheName(r.sprache), p: A.spracheName(GS.inhalt) })) + '</span>' +
        '<button class="btn" data-sprache="' + esc(r.sprache) + '">' + esc(GS.t('Grafiken in der Sprache der Antwort ({a})', { a: A.spracheName(r.sprache) })) + '</button></div>';
    }
    h += '<div class="cp-kopfzeile"><h3>' + esc(GS.tn(r.list.length, '1 Grafik erkannt', '{n} Grafiken erkannt')) + '</h3>' + (r.list.length > 1 ? '<span class="cp-gewaehlt"></span><button class="btn flach klein" data-alle="1">' + esc(GS.t('Alle auswählen')) + '</button><button class="btn flach klein" data-alle="0">' + esc(GS.t('Keine auswählen')) + '</button>' : '') + '</div><div class="cp-karten">';
    const T = A.T();
    for (let i = 0; i < r.list.length; i++) {
      const it = r.list[i];
      if (!it.vorschau) {
        it.vorschau = { svg: '', ratio: '16 / 9' };
        try {
          const sz = await GS.resolve(it.g, { theme: A.p.meta.gestaltung, projekt: A.p });
          it.vorschau.svg = GS.SVG.string(GS.endFrame(sz), T, { w: '100%', h: '100%' }).replace(/(id="|url\(#)(wc|sc-)/g, '$1cpv' + i + '-$2'); it.vorschau.ratio = sz.W + ' / ' + sz.H;
          const mel = (sev, v, p) => S.melde((s2, msg, v2, p2) => { if (!it.issues.some((x) => x.msg === msg)) it.issues.push({ sev: s2, msg, v: v2, p: p2 }); }, sev, v, p);
          (sz.warn || []).forEach((w) => { if (!it.issues.some((x) => x.msg === w)) it.issues.push({ sev: 'warnung', msg: w }); });
          const ueb = sz.els.filter((e) => e.t === 'text' && e.overflow).length;
          if (ueb) mel('warnung', ueb === 1 ? 'Ein Text ist zu lang für seinen Platz und wird gekürzt' : '{n} Texte sind zu lang für ihren Platz und werden gekürzt', { n: ueb });
          const ns = (it.g.schritte || []).length; if (it.g.modul !== 'szene' && ns > sz.steps.length) mel('hinweis', '{n} Bildunterschriften geliefert, die Grafik hat {m} Schritte; überzählige erscheinen nicht', { n: ns, m: sz.steps.length });
        } catch (e) { it.issues.push({ sev: 'fehler', msg: GS.t('Darstellung nicht möglich: {f}', { f: e.message }), v: 'Darstellung nicht möglich: {f}', p: { f: e.message } }); }
      }
      const n = { fehler: 0, warnung: 0, hinweis: 0 }; it.issues.forEach((x) => { n[x.sev] = (n[x.sev] || 0) + 1; });
      const zaehl = it.issues.length ? [n.fehler ? GS.tn(n.fehler, '1 Fehler', '{n} Fehler') : '', n.warnung ? GS.tn(n.warnung, '1 Warnung', '{n} Warnungen') : '', n.hinweis ? GS.tn(n.hinweis, '1 Hinweis', '{n} Hinweise') : ''].filter(Boolean).join(', ') : GS.t('ohne Befund');
      const RANG = { fehler: 0, warnung: 1, hinweis: 2 }, liste = it.issues.slice().sort((a, b) => RANG[a.sev] - RANG[b.sev]);
      h += '<div class="befund cp-karte ' + (n.fehler ? 'fehler' : n.warnung ? 'warnung' : 'hinweis') + (wahl[i] ? '' : ' aus') + '" data-i="' + i + '">' +
        '<label class="cp-wahl"><input type="checkbox" data-wahl="' + i + '"' + (wahl[i] ? ' checked' : '') + ' aria-label="' + esc(GS.t('Grafik {n} übernehmen', { n: i + 1 })) + '"><span>' + esc(GS.t('Grafik {n}', { n: i + 1 })) + '</span>' + (it.teil ? '<span class="sev warnung">' + esc(GS.t('unvollständig')) + '</span>' : '') + '</label>' +
        '<div class="cp-vorschau" style="aspect-ratio:' + it.vorschau.ratio + '">' + it.vorschau.svg + '</div>' +
        '<div class="bk"><strong>' + esc(GS.tm(it.g.modul, GS.MODULE[it.g.modul].name)) + '</strong><span class="cp-zahl">' + esc(zaehl) + '</span></div>' +
        '<div class="cp-titel" data-inhalt>' + esc(it.g.titel || '') + '</div>' + (it.g.titel ? '' : '<div class="cp-titel leer">' + esc(GS.t('(ohne Titel)')) + '</div>') +
        '<div class="cp-zuordnung">' + esc(CP.zuordnung(it)) + '</div>' +
        (it.issues.length ? '<details' + (n.fehler || n.warnung || it.issues.some((x) => x.art === 'ignoriert') ? ' open' : '') + '><summary>' + esc(GS.t('Übernahmebericht ({n})', { n: it.issues.length })) + '</summary>' + liste.map(befundZeile).join('') + '</details>' : '') + '</div>';
    }
    h += abgelehnt + '</div>';
    const n0 = wahl.filter(Boolean).length, story = r.list.some((it) => it.bezug);
    /* Antwort mit Kennungen bestehender Grafiken (Auftrag „Storyline“): Texte und Reihenfolge übernehmen ist die erste Wahl */
    const storyKnopf = story ? '<button class="btn primaer" data-u="storyline" title="' + esc(GS.t('Titel, Untertitel und Bildunterschriften in die bestehenden Grafiken übernehmen, die Grafiken in der Reihenfolge der Antwort ordnen und ausgewählte neue Grafiken an ihrer Stelle einfügen')) + '">' + GS.ikon('confirm') + esc(GS.t('Texte und Reihenfolge übernehmen')) + '</button>' : '';
    h += '<div class="cp-knoepfe cp-leiste">' + rep + '<span class="cp-luecke"></span><button class="btn" data-u="texte">' + esc(GS.t('Nur Texte in aktuelle Grafik übernehmen')) + '</button><button class="btn" data-u="ersetzen">' + esc(GS.t('Aktuelle Grafik ersetzen')) + '</button>' + (story ? '' : '<button class="btn" data-u="projekt" title="' + esc(GS.t('Die ausgewählten Grafiken ersetzen alle Grafiken des Projekts; mit „Rückgängig“ zurückzunehmen')) + '">' + esc(GS.t('Als neues Projekt übernehmen')) + '</button>') + '<button class="btn' + (story ? '' : ' primaer') + '" data-u="neu">' + GS.ikon('plus') + '<span class="bt">' + esc(GS.tn(n0, '1 Grafik als neue übernehmen', '{n} Grafiken als neue übernehmen')) + '</span></button>' + storyKnopf + '</div>';
    return h;
  };
  CP.uebernehmen = (r, art, dlg, wahl, knopf) => {
    if (art === 'reparatur') { CP.kopieren(CP.reparaturAuftrag(r), knopf || document.querySelector('[data-u="reparatur"]')); return; }
    if (!r || !r.list.length) return;
    const sel = r.list.filter((it, i) => !wahl || wahl[i]);
    if (!sel.length && art !== 'storyline') { A.toast(GS.t('Keine Grafik ausgewählt')); return; }
    const cur = A.g();
    if ((art === 'ersetzen' || art === 'texte') && (!cur || sel.length !== 1)) { A.toast(GS.t('Wählen Sie genau eine Grafik aus')); return; }
    if (art === 'ersetzen') {
      const g = GS.clone(sel[0].g); g.id = cur.id;
      A.commit(() => { A.ersetzeAktuelle(g); }, { was: 'alles' });
      A.toast(GS.t('Aktuelle Grafik ersetzt'), GS.t('Rückgängig'), () => A.undo());
    } else if (art === 'storyline') {
      /* Reihenfolge der Antwort: bestehende Grafiken an ihrer Stelle (Texte nur, wenn ausgewählt), neue Grafiken nur, wenn ausgewählt;
         nicht genannte Grafiken folgen in ihrer bisherigen Reihenfolge. Kennungen bleiben, Verweise (Lagebild) gelten weiter. */
      let texte = 0, neu = 0, erste = null;
      A.commit(() => {
        const vorher = A.p.grafiken.slice(), byId = new Map(vorher.map((g) => [g.id, g])), folge = [], drin = new Set();
        r.list.forEach((it, i) => {
          const an = !wahl || wahl[i];
          if (it.bezug) { const g = byId.get(it.bezug); if (!g || drin.has(g.id)) return; if (an && it.texte) { CP.texteSetzen(g, it.texte); texte++; } folge.push(g); drin.add(g.id); }
          else if (an) { const g = GS.clone(it.g); g.id = GS.uid('g'); folge.push(g); neu++; }
          if (!erste && folge.length) erste = folge[0].id;
        });
        vorher.forEach((g) => { if (!drin.has(g.id)) folge.push(g); });
        A.p.grafiken.splice(0, A.p.grafiken.length, ...folge);
      }, { was: 'alles' });
      if (erste) A.cur = erste;
      A.toast(GS.t('Storyline übernommen ({x})', { x: [GS.tn(texte, 'Texte von 1 Grafik', 'Texte von {n} Grafiken')].concat(neu ? [GS.tn(neu, '1 neue Grafik', '{n} neue Grafiken')] : []).join(', ') }), GS.t('Rückgängig'), () => A.undo());
    } else if (art === 'projekt') {
      A.projektNeu(sel.map((it) => { const g = GS.clone(it.g); g.id = GS.uid('g'); return g; }));
    } else if (art === 'texte') {
      const g = sel[0].g;
      A.commit(() => { ['titel', 'untertitel', 'quelle', 'fussnote'].forEach((k) => { if (g[k]) cur[k] = g[k]; }); if ((g.schritte || []).length) cur.schritte = GS.clone(g.schritte); }, { was: 'alles' });
      A.toast(GS.t('Texte übernommen'), GS.t('Rückgängig'), () => A.undo());
    } else {
      let erste = null;
      A.commit(() => { sel.forEach((it) => { const g = GS.clone(it.g); g.id = GS.uid('g'); A.p.grafiken.push(g); if (!erste) erste = g.id; }); }, { was: 'alles' });
      A.cur = erste; A.aktualisieren('alles');
      A.toast(GS.tn(sel.length, '1 Grafik übernommen', '{n} Grafiken übernommen'), GS.t('Rückgängig'), () => A.undo());
    }
    const Z = CP.zustand; Z.text = ''; Z.kennung = null; Z.geprueft = null; Z.ergebnis = null; Z.fehlerObj = null; Z.wahl = null;
    if (dlg) dlg.zu();
    A.aktualisieren('alles');
  };

  GS.Copilot = { oeffnen: CP.oeffnen, anweisung: CP.anweisung, wissensdatei: CP.wissensdatei, lesen: CP.lesen };
})();
