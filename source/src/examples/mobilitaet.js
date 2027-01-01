/* vizfoo · Beispielprojekt Stadtmobilität: eine erfundene Stadt baut ihren Nahverkehr um; alle Werte sind Beispieldaten.
   Englische Texte: i18n/en-beispiel-mobilitaet.js */
'use strict';
GS.Beispiele.add({
  id: 'mobilitaet', rang: 1, titel: 'Beispielprojekt Stadtmobilität', kurz: 'Eine Stadt baut ihren Nahverkehr um: Pendelströme, Fahrgastlandschaft, Bauplan und Kostenrisiko',
  module: ['blasenzeit', 'alluvial', 'topo', 'chord', 'zeitprofil', 'lagebild', 'netzplan', 'pfadbuendel', 'liniennetz', 'szene'],
  grafiken: ({ neu, tx, ut }) => {
    /* 1 Bewegte Blasen: Stadtteile nach Pendelzeit und Anteil von Bus und Bahn */
    const JAHRE = ['2018', '2020', '2022', '2024', '2026'];
    const ST = [['Altstadt', 'Innenstadt', [22, 21, 21, 20, 19], [38, 40, 42, 44, 46], [24, 24, 25, 25, 25]], ['Bahnhofsviertel', 'Innenstadt', [20, 20, 19, 19, 18], [42, 43, 45, 47, 49], [31, 31, 32, 32, 33]],
      ['Campus', 'Innenstadt', [24, 23, 22, 21, 20], [45, 47, 50, 52, 55], [15, 16, 17, 18, 19]], ['Ostend', 'Innenstadt', [26, 25, 25, 24, 23], [30, 31, 33, 34, 36], [29, 29, 30, 30, 31]],
      ['Hafen', 'Stadtrand', [38, 37, 33, 29, 27], [14, 15, 21, 27, 31], [18, 19, 21, 24, 26]], ['Nordviertel', 'Stadtrand', [34, 34, 33, 33, 32], [22, 23, 24, 25, 26], [42, 42, 43, 43, 44]],
      ['Westpark', 'Stadtrand', [31, 30, 28, 27, 26], [20, 22, 25, 27, 29], [36, 36, 37, 38, 38]], ['Südhang', 'Stadtrand', [41, 42, 42, 43, 43], [12, 12, 13, 13, 14], [27, 27, 27, 28, 28]]];
    const bl = neu('blasenzeit', {
      titel: 'Seit die Tram zum Hafen fährt, hat sich dort der Anteil von Bus und Bahn mehr als verdoppelt', untertitel: 'Stadtteile nach Anteil von Bus und Bahn und Pendelzeit, Größe nach Einwohnern, 2018 bis 2026', quelle: 'Haushaltsbefragung Mobilität, Beispieldaten', perioden: true,
      felder: { xTitel: tx('blasenzeit')('Anteil von Bus und Bahn an den Wegen in %'), yTitel: tx('blasenzeit')('Mittlere Pendelzeit in Minuten'), xEinheit: '%', yEinheit: tx('blasenzeit')('Minuten'), xLog: false, hebe: tx('blasenzeit')('Hafen'), jahr: true },
      daten: { spalten: [{ k: 'name', label: 'Stadtteil', typ: 'text' }, { k: 'periode', label: 'Jahr', typ: 'periode' }, { k: 'x', label: 'Anteil Bus und Bahn', typ: 'zahl' }, { k: 'y', label: 'Pendelzeit', typ: 'zahl' }, { k: 'groesse', label: 'Einwohner in Tsd.', typ: 'zahl' }, { k: 'gruppe', label: 'Lage', typ: 'text' }],
        zeilen: [].concat(...JAHRE.map((j, i) => ST.map((s) => [s[0], j, s[3][i], s[2][i], s[4][i], s[1]]))) }
    });
    /* 2 Alluvial: Verkehrsmittel der Pendelnden über drei Stichjahre */
    const al = neu('alluvial', {
      titel: 'Bus und Bahn haben das Auto fast eingeholt, 2020 lag es noch mehr als doppelt so hoch', untertitel: 'Verkehrsmittel von 100.000 Berufspendelnden in Tausend, Wechsel 2020 bis 2026', quelle: 'Pendlerpanel, Beispieldaten',
      felder: { stufen: '2020;2023;2026', einheit: tx('alluvial')('Tsd.'), hebe: tx('alluvial')('Bus und Bahn') },
      daten: { spalten: [{ k: 'schritt', label: 'Übergang', typ: 'zahl' }, { k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Pendelnde in Tsd.', typ: 'zahl' }],
        zeilen: [[1, 'Auto', 'Auto', 41], [1, 'Auto', 'Bus und Bahn', 7], [1, 'Auto', 'Rad', 4], [1, 'Bus und Bahn', 'Bus und Bahn', 21], [1, 'Bus und Bahn', 'Auto', 2], [1, 'Bus und Bahn', 'Rad', 1], [1, 'Rad', 'Rad', 13], [1, 'Rad', 'Bus und Bahn', 1], [1, 'zu Fuß', 'zu Fuß', 9], [1, 'zu Fuß', 'Rad', 1],
          [2, 'Auto', 'Auto', 34], [2, 'Auto', 'Bus und Bahn', 6], [2, 'Auto', 'Rad', 3], [2, 'Bus und Bahn', 'Bus und Bahn', 27], [2, 'Bus und Bahn', 'Auto', 1], [2, 'Bus und Bahn', 'Rad', 1], [2, 'Rad', 'Rad', 18], [2, 'Rad', 'Bus und Bahn', 1], [2, 'zu Fuß', 'zu Fuß', 9]] }
    });
    /* 3 Topo: Fahrgäste je Haltestelle als Landschaft über dem Stadtplan */
    const tp = neu('topo', {
      titel: 'Zwei Gipfel, ein Tal: Hauptbahnhof und Campus ziehen die Fahrgäste an, der Südhang bleibt leer', untertitel: 'Haltestellen nach Lage im Stadtgebiet; Höhe = Ein- und Aussteigende je Werktag in Tausend', quelle: 'Automatische Fahrgastzählung, Beispieldaten',
      felder: { xTitel: tx('topo')('West nach Ost in km'), yTitel: tx('topo')('Süd nach Nord in km'), xEinheit: '', yEinheit: '', einheit: tx('topo')('Tsd.'), modus: 'mittel', stufen: 6, glaettung: 11, hebe: tx('topo')('Hauptbahnhof') },
      daten: { spalten: [{ k: 'name', label: 'Haltestelle', typ: 'text' }, { k: 'x', label: 'Ost in km', typ: 'zahl' }, { k: 'y', label: 'Nord in km', typ: 'zahl' }, { k: 'wert', label: 'Fahrgäste in Tsd.', typ: 'zahl' }],
        zeilen: [['Hauptbahnhof', 5.0, 5.2, 48], ['Marktplatz', 4.1, 6.0, 31], ['Campus', 7.7, 7.6, 36], ['Stadtpark', 6.4, 6.5, 8], ['Rathaus', 3.4, 6.9, 20], ['Hafen', 2.0, 4.0, 22], ['Ostend', 7.1, 4.4, 18], ['Klinikum', 8.8, 6.0, 16], ['Nordviertel', 4.6, 8.8, 14],
          ['Westpark', 1.2, 7.0, 12], ['Messe', 2.6, 1.8, 9], ['Stadion', 8.9, 2.4, 7], ['Nordbad', 6.4, 9.3, 6], ['Südhang', 5.2, 1.3, 4], ['Südhang Ost', 6.8, 2.0, 3], ['Gewerbegebiet', 0.6, 0.8, 3], ['Kleingärten', 9.6, 0.6, 2], ['Nordring', 1.8, 9.6, 4], ['Waldfriedhof', 9.5, 9.5, 2]] }
    });
    /* 4 Chord: Pendelströme zwischen den Stadtteilen */
    const ch = neu('chord', {
      titel: 'Das Bahnhofsviertel ist die Drehscheibe: Fast jeder zweite Pendelweg führt dorthin', untertitel: 'Pendelwege zwischen Stadtteilen je Werktag in Tausend, 2026', quelle: 'Mobilfunkdaten, anonymisiert, Beispieldaten',
      felder: { einheit: tx('chord')('Tsd.'), hebe: tx('chord')('Bahnhofsviertel') },
      daten: { spalten: [{ k: 'von', label: 'Wohnort', typ: 'text' }, { k: 'nach', label: 'Ziel', typ: 'text' }, { k: 'wert', label: 'Wege in Tsd.', typ: 'zahl' }],
        zeilen: [['Nordviertel', 'Bahnhofsviertel', 9.2], ['Westpark', 'Bahnhofsviertel', 6.8], ['Hafen', 'Bahnhofsviertel', 5.1], ['Nordviertel', 'Campus', 4.4], ['Westpark', 'Altstadt', 4.0], ['Hafen', 'Altstadt', 3.2],
          ['Südhang', 'Bahnhofsviertel', 3.0], ['Südhang', 'Altstadt', 2.4], ['Altstadt', 'Campus', 3.6], ['Nordviertel', 'Altstadt', 3.1], ['Westpark', 'Campus', 2.2], ['Hafen', 'Campus', 1.8], ['Südhang', 'Nordviertel', 1.1]] }
    });
    /* 5 Tages- und Wochenprofil: Fahrgäste je Stunde */
    const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], TF = [0.96, 1.03, 1, 1.05, 0.93, 1, 1], zp = [], rz = GS.rng(GS.FRUEHER + '-beispiel-mobilitaet');
    TAGE.forEach((d, i) => GS.range(19).forEach((j) => {
      const h = j + 5, we = i >= 5, fr = i === 4, gl = (m, b) => Math.exp(-Math.pow((h - m) / b, 2));
      const v = we ? (i === 5 ? 1.5 + 6.5 * gl(14, 3.2) : 1 + 3.8 * gl(15, 3.6)) : 1.5 + (fr ? 11.5 : 13.5) * gl(7.6, 1.1) + (fr ? 10.5 * gl(14.8, 1.6) : 11.5 * gl(16.8, 1.3)) + 3.5 * gl(12.5, 2.6);
      zp.push([d, h, Math.round(v * TF[i] * (0.94 + 0.12 * rz()) * 10) / 10]);
    }));
    const pr = neu('zeitprofil', {
      titel: 'Zwei Spitzen am Werktag, freitags kommt die Abendspitze zwei Stunden früher', untertitel: 'Fahrgäste in Bus und Bahn je Stunde und Wochentag in Tausend, Mittel über acht Wochen 2026', quelle: 'Automatische Fahrgastzählung, Beispieldaten',
      felder: { einheit: '', dec: 0, zahlen: true, schwelle: 9 },
      daten: { spalten: [{ k: 'tag', label: 'Wochentag', typ: 'text' }, { k: 'stunde', label: 'Stunde', typ: 'zahl' }, { k: 'wert', label: 'Fahrgäste in Tsd.', typ: 'zahl' }], zeilen: zp }
    });
    /* 6 Lagebild aus drei Grafiken */
    const lb = neu('lagebild', { titel: 'Lagebild Mobilität: Bus und Bahn wachsen, das Bahnhofsviertel trägt die Last', untertitel: 'Drei Blickwinkel auf den Nahverkehr', quelle: 'Fahrgastzählung, Pendlerpanel, Mobilfunkdaten; Beispieldaten' });
    lb.felder = { spalten: 2, zeilen: 2, kacheln: [{ grafik: pr.id, spalte: 1, zeile: 1, breite: 2, hoehe: 1, titel: '' }, { grafik: al.id, spalte: 1, zeile: 2, titel: '' }, { grafik: ch.id, spalte: 2, zeile: 2, titel: '' }] };
    /* 7 Netzplan: Bau der Tramlinie 5 */
    const np = neu('netzplan', {
      titel: 'Leitungen und Gleisbau bestimmen den Termin, die Fahrzeuge haben nur zwei Monate Puffer', untertitel: 'Netzplan für den Bau der Tramlinie 5, Dauer in Monaten', quelle: 'Projektplanung, Beispieldaten',
      felder: { einheit: tx('netzplan')('Monate'), vorgaenge: [['A', 'Planfeststellung', 9, ''], ['B', 'Ausschreibung', 4, 'A'], ['C', 'Leitungen verlegen', 6, 'A'], ['D', 'Gleisbau', 10, 'B; C'], ['E', 'Fahrzeuge beschaffen', 14, 'B'], ['F', 'Haltestellen bauen', 5, 'C'], ['G', 'Fahrstrom und Signale', 4, 'D'], ['H', 'Probebetrieb', 3, 'E; F; G'], ['I', 'Eröffnung', 1, 'H']].map((v) => ({ id: v[0], name: tx('netzplan')(v[1]), dauer: v[2], vor: v[3] })) }
    });
    /* 8 Monte-Carlo: Kosten der Tramlinie gegen das Budget */
    const mc = neu('pfadbuendel', {
      titel: 'Fast jeder zweite simulierte Verlauf überschreitet das Budget von 240 Mio. Euro vor der Eröffnung', untertitel: 'Simulierte Gesamtkosten der Tramlinie 5 in Mio. Euro über 30 Monate, 100 Verläufe', quelle: 'Eigene Simulation mit Trend 0,3 % und Schwankung 1,8 % je Monat, Beispieldaten',
      felder: { start: 212, drift: 0.3, vola: 1.8, perioden: 30, anzahl: '100', schwelle: 240, richtung: 'ueber', zeitEinheit: tx('pfadbuendel')('Monate'), einheit: tx('pfadbuendel')('Mio. Euro'), dec: 0 }
    });
    /* 9 Liniennetzplan als Roadmap */
    const L = tx('liniennetz');
    const rm = neu('liniennetz', {
      titel: 'Die Mobilitätsstation am Hauptbahnhof verknüpft ab 2028 Tram, Bus und Rad', untertitel: 'Roadmap Nahverkehr 2026 bis 2030', quelle: 'Nahverkehrsplan, Beispiel',
      felder: { zeiten: '2026;2027;2028;2029;2030', linien: [{ id: 'tram', text: L('Tram') }, { id: 'bus', text: L('Bus') }, { id: 'rad', text: L('Rad') }, { id: 'dig', text: L('Digital') }],
        stationen: [['tram', '2026', 'Baubeginn Linie 5'], ['tram', '2028', 'Mobilitätsstation', 'umstieg'], ['tram', '2029', 'Linie 5 eröffnet', 'meilenstein'], ['tram', '2030', 'Takt 5 Minuten'],
          ['bus', '2026', 'Elektrobusse Linie 12'], ['bus', '2027', 'Schnellbus Südhang'], ['bus', '2028', 'Mobilitätsstation', 'umstieg'], ['bus', '2030', 'Ganze Flotte elektrisch', 'meilenstein'],
          ['rad', '2027', 'Radring Innenstadt'], ['rad', '2028', 'Mobilitätsstation', 'umstieg'], ['rad', '2029', 'Radschnellweg Campus'],
          ['dig', '2026', 'Echtzeit an allen Haltestellen'], ['dig', '2027', 'Ein Ticket für alles'], ['dig', '2029', 'Anschlusssicherung stadtweit', 'meilenstein']].map((s) => ({ linie: s[0], zeit: s[1], text: L(s[2]), art: s[3] || 'station' })) }
    });
    /* 10 Freie Szene: ein Anschluss wird gesichert */
    const sz = neu('szene', { titel: 'Ein Anschluss, der hält: Der Bus wartet, weil die Tram ihre Verspätung meldet', untertitel: 'Freie Szene: Anschlusssicherung am Hauptbahnhof', quelle: 'Beispiel der Szenensprache' });
    const Z = tx('szene');
    sz.szene = {
      layout: { art: 'raster', spalten: 4, zeilen: 2 },
      elemente: [
        { id: 'tram', typ: 'knoten', text: Z('Tram 4 meldet sich'), untertext: Z('3 Minuten Verspätung'), symbol: 'frist', art: 'kritisch', spalte: 1, zeile: 1 },
        { id: 'leit', typ: 'knoten', text: Z('Leitstelle prüft'), untertext: Z('Wer steigt am Hauptbahnhof um?'), symbol: 'erkennung', spalte: 2, zeile: 1 },
        { id: 'bus', typ: 'knoten', text: Z('Bus 12 wartet'), untertext: Z('Abfahrt 3 Minuten später'), symbol: 'schnittstelle', art: 'fokus', spalte: 3, zeile: 1 },
        { id: 'gast', typ: 'knoten', text: Z('Umstieg geschafft'), untertext: Z('46 Fahrgäste erreichen den Bus'), symbol: 'mensch', spalte: 4, zeile: 1 },
        { id: 'ziel', typ: 'knoten', text: Z('Ankunft Südhang'), untertext: Z('nur 2 Minuten später als geplant'), symbol: 'ziel', art: 'fokus', spalte: 4, zeile: 2 },
        { id: 'zaehl', typ: 'zaehler', wert: 18400, text: '18.400', praefix: Z('Gesicherte Anschlüsse 2026: '), spalte: 1, zeile: 2, breite: 2, groesse: 'untertitel' },
        { id: 'k1', typ: 'kante', von: 'tram', nach: 'leit' }, { id: 'k2', typ: 'kante', von: 'leit', nach: 'bus', text: Z('Wartebefehl') }, { id: 'k3', typ: 'kante', von: 'bus', nach: 'gast' }, { id: 'k4', typ: 'kante', von: 'gast', nach: 'ziel' }
      ],
      schritte: [
        { titel: Z('Verspätung'), zeige: ['tram'], hebe: ['tram'] }, { titel: Z('Prüfung'), zeige: ['k1', 'leit'], hebe: ['leit'] }, { titel: Z('Bus wartet'), zeige: ['k2', 'bus'], hebe: ['bus'] },
        { titel: Z('Umstieg'), zeige: ['k3', 'gast'] }, { titel: Z('Ankunft'), zeige: ['k4', 'ziel', 'zaehl'], hebe: ['ziel', 'zaehl'], kamera: 'voll' }
      ]
    };
    const gs = [bl, al, tp, ch, pr, lb, np, mc, rm, sz];
    /* Bildunterschriften für Präsentation, Video und Lesefassung, je Schritt des Moduls */
    const UT = {
      blasenzeit: [['Ausgangslage', 'Jede Blase ist ein Stadtteil: Rechts fahren mehr Wege mit Bus und Bahn, unten ist die Pendelzeit kürzer.'], ['Stadtteile 2026', 'Die Innenstadt liegt vorn, am Campus fahren 55 % der Wege mit Bus und Bahn.'], ['Weg des Hafens', 'Mit der Tram steigt der Anteil am Hafen von 14 auf 31 %, die Pendelzeit sinkt um elf Minuten.'], ['Gesamtbild', 'Nur der Südhang bleibt zurück: 14 % und 43 Minuten.']],
      alluvial: [['Ausgangslage', '2020 pendeln 52.000 Menschen mit dem Auto und 24.000 mit Bus und Bahn.'], ['2020 bis 2023', '7.000 steigen vom Auto auf Bus und Bahn um, 4.000 aufs Rad.'], ['2023 bis 2026', 'Bus und Bahn wachsen auf 34.000 und liegen nur noch knapp hinter dem Auto.']],
      topo: [['Ausgangslage', 'Jeder Punkt ist eine Haltestelle, die Höhe zeigt die Fahrgäste je Werktag.'], ['Grundfläche', 'An den Rändern steigen nur wenige Tausend Menschen am Tag ein und aus.'], ['Ausläufer', 'Die Landschaft hebt sich entlang der Tram von West nach Ost.'], ['Innenstadt', 'In der Innenstadt verdichtet sich das Netz.'], ['Höhenzug', 'Rathaus, Marktplatz und Hauptbahnhof bilden einen Höhenzug.'], ['Zwei Gipfel', 'Campus und Hauptbahnhof heben sich ab.'], ['Gipfel', 'Ganz oben: der Hauptbahnhof mit 48.000 und der Campus mit 36.000 Fahrgästen am Tag.'], ['Haltestellen', 'Der Südhang bleibt mit 4.000 Fahrgästen ein Tal.']],
      chord: [['Ausgangslage', 'Jeder Bogen ist ein Stadtteil, jedes Band ein Pendelstrom zwischen zwei Stadtteilen.'], ['Nordviertel', 'Aus dem Nordviertel pendeln die meisten, vor allem ins Bahnhofsviertel.'], ['Bahnhofsviertel', 'Im Bahnhofsviertel kommen 24.100 Wege am Tag zusammen, fast die Hälfte aller Pendelwege.'], ['Westpark', 'Der Westpark pendelt ins Bahnhofsviertel und in die Altstadt.'], ['Hafen', 'Vom Hafen fährt die Hälfte der Pendelnden ins Bahnhofsviertel.'], ['Campus', 'Der Campus zieht Pendelnde aus vier Stadtteilen an.'], ['Altstadt', 'Die Altstadt ist Ziel und Ausgangspunkt zugleich.'], ['Südhang', 'Der Südhang ist kaum verflochten: 6.500 Wege am Tag.']],
      zeitprofil: [['Ausgangslage', 'Die Farbe zeigt, wie viele Fahrgäste je Stunde unterwegs sind.'], ['Montag', 'Werktags gibt es zwei Spitzen: morgens gegen acht und nachmittags gegen fünf.'], ['Dienstag', 'Der Dienstag ist einer der stärksten Tage.'], ['Mittwoch', 'Das Muster wiederholt sich Woche für Woche.'], ['Donnerstag', 'Donnerstag ist der stärkste Tag mit 103.000 Fahrten.'], ['Freitag', 'Freitags kommt die Abendspitze zwei Stunden früher.'], ['Samstag', 'Am Samstag verteilt sich die Last auf den frühen Nachmittag.'], ['Sonntag', 'Sonntags fahren nicht einmal halb so viele wie an einem Werktag.']],
      lagebild: [['Überblick', 'Das Lagebild verbindet drei Blickwinkel auf den Nahverkehr.'], ['Wochenprofil', 'Die Spitzen am Werktag bestimmen, wie viele Fahrzeuge fahren müssen.'], ['Verkehrsmittel', 'Bus und Bahn gewinnen Pendelnde vom Auto.'], ['Pendelwege', 'Das Bahnhofsviertel ist der wichtigste Knoten.']],
      netzplan: [['Vorgänge', 'Neun Vorgänge, von der Planfeststellung bis zur Eröffnung.'], ['Kritischer Pfad', 'Planfeststellung, Leitungen, Gleisbau, Fahrstrom und Probebetrieb bestimmen die 33 Monate.'], ['Gesamtbild', 'Die Fahrzeuge haben nur zwei Monate Puffer, die Haltestellen neun.']],
      pfadbuendel: [['Achsen', 'Gezeigt sind die Gesamtkosten der Tramlinie über 30 Monate.'], ['Start und Schwelle', 'Die Prognose beginnt bei 212 Mio. Euro, das Budget liegt bei 240 Mio. Euro.'], ['Simulierte Verläufe', 'Jede Linie ist ein möglicher Verlauf der Kosten.'], ['Bandbreite', '80 % der Verläufe liegen in diesem Band.'], ['Budget überschritten', 'Rot sind die Verläufe, die das Budget mindestens einmal überschreiten.'], ['Aussage', '44 von 100 Verläufen überschreiten das Budget: Ein Puffer gehört in den Beschluss.']],
      liniennetz: [['Ausgangslage', 'Jede Linie ist ein Handlungsfeld, jede Station ein Vorhaben.'], ['2026', '2026 beginnt der Bau der Linie 5, Elektrobusse fahren auf der Linie 12.'], ['2027', 'Ein Ticket für alles und der Radring Innenstadt kommen.'], ['2028', 'Die Mobilitätsstation am Hauptbahnhof verknüpft Tram, Bus und Rad.'], ['2029', 'Die Linie 5 geht in Betrieb, Anschlüsse werden stadtweit gesichert.'], ['2030', 'Am Ende fährt die Tram alle fünf Minuten und die Busflotte elektrisch.']],
      szene: [['Verspätung', 'Die Tram 4 meldet drei Minuten Verspätung.'], ['Prüfung', 'Die Leitstelle prüft, wer am Hauptbahnhof umsteigen will.'], ['Bus wartet', 'Der Bus 12 erhält einen Wartebefehl und fährt drei Minuten später.'], ['Umstieg', '46 Fahrgäste erreichen ihren Anschluss.'], ['Ankunft', 'Am Südhang kommen sie nur zwei Minuten später an als geplant.'], ['Gesamtbild', '2026 hat die Anschlusssicherung 18.400 Anschlüsse gehalten.']]
    };
    gs.forEach((g) => { if (UT[g.modul]) ut(g, UT[g.modul]); });
    return gs;
  }
});
