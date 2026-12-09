/* vizfoo · Beispielprojekt Klima und Energie: die erfundene Region Nordtal auf dem Weg zum Klimaziel; alle Werte sind Beispieldaten.
   Englische Texte: i18n/en-beispiel-klima.js */
'use strict';
GS.Beispiele.add({
  id: 'klima', rang: 2, titel: 'Beispielprojekt Klima und Energie', kurz: 'Eine Region auf dem Weg zum Klimaziel: Erwärmung, Energieflüsse, Maßnahmenkosten und Szenarien',
  module: ['streifen', 'sankey', 'zyklus', 'sunburst', 'kalender', 'kostenkurve', 'hebelrampe', 'faecher', 'horizont', 'lagebild'],
  grafiken: ({ neu, tx, ut, rng, range }) => {
    const r = rng(GS.FRUEHER + '-beispiel-klima');
    /* 1 Klimastreifen: Abweichung der Jahresmitteltemperatur vom Mittel 1961 bis 1990.
       Volle Jahreszahl nur zu Beginn, je Jahrzehnt und am Ende, sonst Kurzform; das Modul beschriftet jede volle Jahreszahl. */
    const roh = range(66).map((i) => -0.15 + 0.00048 * i * i + 0.75 * (r() - 0.5));
    const bezug = roh.slice(0, 30).reduce((a, b) => a + b, 0) / 30;
    const st = neu('streifen', {
      titel: 'Seit 1992 war jedes Jahr wärmer als das Mittel, die sieben wärmsten Jahre liegen alle ab 2018', untertitel: 'Abweichung der Jahresmitteltemperatur vom Mittel 1961 bis 1990 in Grad Celsius, 1961 bis 2026', quelle: 'Wetterstationen der Region, Beispieldaten',
      felder: { einheit: '°C', dec: 1, mitte: 0, mehrIstSchlecht: true, linie: true },
      daten: { spalten: [{ k: 'x', label: 'Jahr', typ: 'text' }, { k: 'wert', label: 'Abweichung in °C', typ: 'zahl' }],
        zeilen: roh.map((v, i) => { const j = 1961 + i; return [i === 0 || i === 65 || j % 10 === 0 ? String(j) : '’' + String(j).slice(2), Math.round((v - bezug) * 10) / 10]; }) }
    });
    /* 2 Sankey: Energie vom Träger über die Nutzungsform zum Verbrauch, 2026 in GWh */
    const sk = neu('sankey', {
      titel: 'Wind und Sonne liefern drei Viertel des Stroms, Wärme und Verkehr laufen noch fast nur fossil', untertitel: 'Energieflüsse der Region Nordtal 2026 vom Energieträger über die Nutzungsform zum Verbrauch, in GWh', quelle: 'Energiebilanz der Region, Beispieldaten',
      felder: { einheit: 'GWh', dec: 0 },
      daten: { spalten: [{ k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Energie in GWh', typ: 'zahl' }],
        zeilen: [['Wind', 'Strom', 2900], ['Sonne', 'Strom', 1600], ['Biomasse', 'Strom', 300], ['Erdgas', 'Strom', 600], ['Stromimport', 'Strom', 400],
          ['Biomasse', 'Wärme', 400], ['Erdgas', 'Wärme', 2000], ['Erdöl', 'Wärme', 900], ['Biomasse', 'Kraftstoffe', 200], ['Erdöl', 'Kraftstoffe', 3300],
          ['Strom', 'Industrie', 1800], ['Strom', 'Haushalte', 1600], ['Strom', 'Gewerbe', 1200], ['Strom', 'Verkehr', 300], ['Strom', 'Verluste', 900],
          ['Wärme', 'Haushalte', 1800], ['Wärme', 'Gewerbe', 600], ['Wärme', 'Industrie', 600], ['Wärme', 'Verluste', 300],
          ['Kraftstoffe', 'Verkehr', 3200], ['Kraftstoffe', 'Gewerbe', 300]] }
    });
    /* 3 Jahreszyklus: Strom aus Wind und Sonne je Monat 2026, Jahressummen wie im Sankey (2.900 und 1.600 GWh) */
    const WI = [377, 333, 304, 218, 174, 145, 145, 160, 203, 261, 276, 304], SO = [40, 64, 120, 168, 208, 224, 232, 200, 144, 104, 56, 40];
    const zy = neu('zyklus', {
      titel: 'Wind trägt den Winter, Sonne den Sommer: Zusammen liefern sie jeden Monat 330 bis 425 GWh', untertitel: 'Stromerzeugung aus Wind und Sonne in der Region Nordtal je Monat 2026 in GWh', quelle: 'Netzbetreiber, Einspeisedaten, Beispieldaten',
      felder: { einheit: 'GWh', dec: 0, punkte: true, flaeche: false },
      daten: { spalten: [{ k: 'x', label: 'Monat', typ: 'text' }, { k: 'wind', label: 'Wind', typ: 'zahl' }, { k: 'sonne', label: 'Sonne', typ: 'zahl' }, { k: 'summe', label: 'Wind und Sonne', typ: 'zahl' }],
        zeilen: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'].map((m, i) => [m, WI[i], SO[i], WI[i] + SO[i]]) }
    });
    /* 4 Sunburst: Treibhausgasemissionen 2026 nach Sektor, Bereich und Quelle */
    const sb = neu('sunburst', {
      titel: 'Verkehr und Gebäude verursachen fast drei Fünftel der Emissionen, Pkw allein ein Fünftel', untertitel: 'Treibhausgasemissionen der Region Nordtal 2026 nach Sektor, Bereich und Quelle, in Tausend Tonnen CO2-Äquivalent', quelle: 'Treibhausgasbilanz der Region, Beispieldaten',
      felder: { einheit: 'kt', dec: 0, mitteText: tx('sunburst')('Emissionen 2026'), top: 6 },
      daten: { spalten: [{ k: 'ebene1', label: 'Sektor', typ: 'text' }, { k: 'ebene2', label: 'Bereich', typ: 'text' }, { k: 'ebene3', label: 'Quelle', typ: 'text' }, { k: 'wert', label: 'kt CO2e', typ: 'zahl' }],
        zeilen: [['Verkehr', 'Straße', 'Pkw', 520], ['Verkehr', 'Straße', 'Lkw und Busse', 310], ['Verkehr', 'Sonstiger Verkehr', 'Bahn, Schiff, Flug', 45],
          ['Gebäude', 'Haushalte', 'Gasheizungen', 300], ['Gebäude', 'Haushalte', 'Ölheizungen', 170], ['Gebäude', 'Gewerbe', 'Hallen und Büros', 180],
          ['Industrie', 'Energie', 'Prozesswärme', 230], ['Industrie', 'Prozesse', 'Zement', 180], ['Industrie', 'Prozesse', 'Chemie', 60],
          ['Landwirtschaft', 'Tierhaltung', 'Rinder', 260], ['Landwirtschaft', 'Böden', 'Düngung', 120],
          ['Energiewirtschaft', 'Strom', 'Gaskraftwerk', 140], ['Abfall', 'Deponien', 'Altdeponien', 60], ['Abfall', 'Abwasser', 'Kläranlagen', 25]] }
    });
    /* 5 Kalender: Anteil von Wind und Sonne am Stromverbrauch je Tag im Winterhalbjahr, mit Dunkelflaute im Januar */
    const VERH = [91, 77, 75, 89, 92, 101], kd = [], d0 = Date.UTC(2025, 9, 1); let wx = 0;
    for (let i = 0; i < 182; i++) {
      const d = new Date(d0 + i * 864e5), mi = (d.getUTCFullYear() - 2025) * 12 + d.getUTCMonth() - 9;
      wx = 0.72 * wx + 0.28 * (r() * 2 - 1) * 2.2;
      let v = VERH[mi] * Math.exp(0.55 * wx);
      const tag = Math.round((d - Date.UTC(2026, 0, 13)) / 864e5); if (tag >= 0 && tag < 10) v = 8 + 9 * r();
      kd.push([d.toISOString().slice(0, 10), Math.round(GS.clamp(v, 6, 190))]);
    }
    const ka = neu('kalender', {
      titel: 'Zehn Tage Dunkelflaute im Januar: Wind und Sonne decken weniger als ein Fünftel des Stroms', untertitel: 'Anteil von Wind und Sonne am Stromverbrauch der Region Nordtal je Tag in %, Oktober 2025 bis März 2026', quelle: 'Netzbetreiber, Einspeise- und Lastdaten, Beispieldaten',
      felder: { einheit: '%', skala: 'seq2' },
      daten: { spalten: [{ k: 'datum', label: 'Datum', typ: 'text' }, { k: 'wert', label: 'Anteil in %', typ: 'zahl' }], zeilen: kd }
    });
    /* 6 Maßnahmenkostenkurve: zusätzliche Minderung bis 2035 und Kosten je Tonne */
    const kk = neu('kostenkurve', {
      titel: 'Zehn Maßnahmen unter 100 Euro je Tonne mindern 1.290 kt im Jahr, fast die Hälfte von heute', untertitel: 'Maßnahmen nach Kosten in Euro je Tonne CO2-Äquivalent, Breite nach Minderung 2035 in Tausend Tonnen je Jahr', quelle: 'Klimaschutzkonzept der Region, Beispieldaten',
      felder: { schwelle: 100, xTitel: tx('kostenkurve')('Minderung in kt je Jahr, kumuliert'), yTitel: tx('kostenkurve')('Euro je Tonne'), dec: 0 },
      daten: { spalten: [{ k: 'massnahme', label: 'Maßnahme', typ: 'text' }, { k: 'wirkung', label: 'Minderung in kt', typ: 'zahl' }, { k: 'kosten', label: 'Euro je Tonne', typ: 'zahl' }],
        zeilen: [['Effizienz in der Industrie', 90, -80], ['LED und Gebäudetechnik', 40, -60], ['Wärmepumpen im Neubau', 70, -20], ['Photovoltaik auf Dächern', 170, 10], ['Repowering der Windparks', 260, 15],
          ['Fernwärme aus Abwärme', 110, 35], ['Moore wiedervernässen', 80, 40], ['Elektrobusse', 50, 60], ['Wärmepumpen im Bestand', 220, 75], ['Elektroautos und Ladenetz', 200, 95],
          ['Elektro-Lkw', 120, 140], ['Altbausanierung', 150, 170], ['Wasserstoff im Zementwerk', 110, 260]] }
    });
    /* 7 Wertrampe: Minderung gegenüber 2020 je Hebel bis 2035, Ziel minus 70 Prozent (2.380 kt) */
    const hr = neu('hebelrampe', {
      titel: 'Bis 2035 mindern fünf Hebel 2.190 kt im Jahr, zum Ziel fehlen noch 190 kt', untertitel: 'Minderung gegenüber 2020 je Hebel in Tausend Tonnen CO2-Äquivalent je Jahr, Ziel minus 70 %', quelle: 'Klimaschutzkonzept der Region, Beispieldaten',
      felder: { ziel: 2380, einheit: 'kt', dec: 0 },
      daten: { spalten: [{ k: 'hebel', label: 'Hebel', typ: 'text' }, { k: 'sicherheit', label: 'Sicherheit', typ: 'text' }, { k: 'j2026', label: '2026', typ: 'zahl' }, { k: 'j2029', label: '2029', typ: 'zahl' }, { k: 'j2032', label: '2032', typ: 'zahl' }, { k: 'j2035', label: '2035', typ: 'zahl' }],
        zeilen: [['Wärmewende', 'mittel', 180, 330, 520, 650], ['Elektrischer Verkehr', 'mittel', 120, 270, 460, 600], ['Wind und Sonne', 'hoch', 300, 390, 450, 480],
          ['Effiziente Industrie', 'hoch', 150, 210, 260, 290], ['Landwirtschaft und Moore', 'niedrig', 50, 85, 130, 170]] }
    });
    /* 8 Fächer: Emissionen bis heute und drei Szenarien bis 2035; Basis = 3.400 kt (2020) minus Wertrampe */
    const fa = neu('faecher', {
      titel: 'Selbst bei verzögertem Umbau halbieren sich die Emissionen bis 2035 gegenüber 2020', untertitel: 'Treibhausgasemissionen der Region Nordtal in Tausend Tonnen CO2-Äquivalent, Ist bis 2026 und Szenarien bis 2035', quelle: 'Treibhausgasbilanz und Szenariorechnung, Beispieldaten',
      felder: { einheit: 'kt', dec: 0, prognoseText: tx('faecher')('Szenarien'), null: true },
      daten: { spalten: [{ k: 'x', label: 'Jahr', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'basis', label: 'Basis', typ: 'zahl' }, { k: 'hoch', label: 'Verzögert', typ: 'zahl' }, { k: 'niedrig', label: 'Beschleunigt', typ: 'zahl' }],
        zeilen: [['2005', 4100, '', '', ''], ['2008', 4000, '', '', ''], ['2011', 3870, '', '', ''], ['2014', 3740, '', '', ''], ['2017', 3640, '', '', ''], ['2020', 3400, '', '', ''], ['2023', 2980, '', '', ''], ['2026', 2600, '', '', ''],
          ['2029', '', 2115, 2300, 1980], ['2032', '', 1580, 1950, 1360], ['2035', '', 1210, 1640, 950]] }
    });
    /* 9 Horizont: Eigenversorgung der Gemeinden mit Strom aus Wind und Sonne, gleitender Jahreswert je Monat; 105 Monate, damit die letzte Achsenbeschriftung im Raster liegt */
    const GM = [['Hagenmoor', 'hagenmoor', 70, 235, 2019.5, 1.2], ['Kiefernstedt', 'kiefernstedt', 45, 165, 2023.3, 0.4], ['Erlenweiler', 'erlenweiler', 18, 112, 2021.6, 0.5], ['Weidenbühl', 'weidenbuehl', 22, 88, 2022, 3],
      ['Brunnhaupten', 'brunnhaupten', 12, 54, 2022.5, 3], ['Schwanenfurt', 'schwanenfurt', 9, 36, 2023, 3], ['Ludwigsrode', 'ludwigsrode', 6, 24, 2023, 3], ['Talstadt', 'talstadt', 4, 17, 2023, 3]];
    const hz = range(105).map((i) => { const m = i + 3, t = 2018 + m / 12; return [String(m % 12 + 1).padStart(2, '0') + '/' + (2018 + Math.floor(m / 12))].concat(GM.map((g) => Math.round(g[2] + (g[3] - g[2]) / (1 + Math.exp(-(t - g[4]) / g[5] * 2)) * (0.97 + 0.06 * r())))); });
    const ho = neu('horizont', {
      titel: 'Drei von acht Gemeinden erzeugen mehr Strom aus Wind und Sonne, als sie verbrauchen', untertitel: 'Wind- und Solarstrom in % des Verbrauchs je Gemeinde, gleitender Jahreswert, April 2018 bis Dezember 2026', quelle: 'Netzbetreiber, Marktstammdaten, Beispieldaten',
      felder: { einheit: '%', dec: 0, baender: 3, gemeinsam: true },
      daten: { spalten: [{ k: 'x', label: 'Monat', typ: 'text' }].concat(GM.map((g) => ({ k: g[1], label: g[0], typ: 'zahl' }))), zeilen: hz }
    });
    /* 10 Lagebild aus drei Grafiken */
    const lb = neu('lagebild', { titel: 'Lagebild Klima: Es wird wärmer, die Emissionen sinken, Wärme und Verkehr hängen noch an Öl und Gas', untertitel: 'Drei Blickwinkel auf den Weg der Region Nordtal zum Klimaziel', quelle: 'Wetterstationen, Treibhausgasbilanz, Energiebilanz; Beispieldaten' });
    lb.felder = { spalten: 2, zeilen: 2, kacheln: [{ grafik: st.id, spalte: 1, zeile: 1, titel: tx('lagebild')('Erwärmung seit 1961 in °C') }, { grafik: fa.id, spalte: 1, zeile: 2, titel: tx('lagebild')('Emissionen und Szenarien in kt') }, { grafik: sk.id, spalte: 2, zeile: 1, breite: 1, hoehe: 2, titel: tx('lagebild')('Energieflüsse 2026 in GWh') }] };
    const gs = [st, sk, zy, sb, ka, kk, hr, fa, ho, lb];
    /* Bildunterschriften für Präsentation, Video und Lesefassung, je Schritt des Moduls */
    const UT = {
      streifen: [['Verlauf', 'Jeder Streifen ist ein Jahr, Blau kühler und Rot wärmer als das Mittel 1961 bis 1990; die letzten zehn Jahre lagen im Schnitt 1,6 Grad darüber.']],
      sankey: [['Energieträger', 'Die Region setzt 2026 rund 12.600 GWh Energie ein, 43 % davon aus Wind, Sonne und Biomasse.'], ['Nutzungsform', 'Strom kommt zu 78 % aus Wind und Sonne, Wärme zu 88 % aus Erdgas und Erdöl.'], ['Verbrauch', 'Der Verkehr braucht 3.500 GWh, davon sind nur 300 GWh Strom und der Rest Kraftstoffe.']],
      zyklus: [['Ausgangslage', 'Jeder Monat liegt auf einem Strahl: Je weiter außen, desto mehr Strom.'], ['Wind', 'Wind liefert im Januar 377 GWh, im Juni und Juli nur je 145 GWh.'], ['Sonne', 'Sonne liefert im Juli 232 GWh, im Dezember und Januar nur je 40 GWh.'], ['Wind und Sonne', 'Zusammen schwankt der Ertrag nur zwischen 332 GWh im November und 424 GWh im März.']],
      sunburst: [['Ausgangslage', 'Die Region stößt 2026 insgesamt 2.600 kt Treibhausgase aus.'], ['Sektoren', 'Verkehr verursacht 34 %, Gebäude 25 %, zusammen 59 %.'], ['Bereiche', 'Im Verkehr dominiert die Straße mit 830 kt, in den Gebäuden die Haushalte mit 470 kt.'], ['Quellen', 'Größte einzelne Quelle sind die Pkw mit 520 kt, ein Fünftel aller Emissionen.']],
      kalender: [['Ausgangslage', 'Jedes Feld ist ein Tag: Je dunkler, desto größer der Anteil von Wind und Sonne.'], ['Oktober', 'Im Oktober decken Wind und Sonne im Mittel 93 % des Verbrauchs.'], ['November', 'Im November liegen elf Tage bei 100 % oder mehr.'], ['Dezember', 'Der Dezember ist mit im Mittel 58 % der schwächste Monat.'],
        ['Januar', 'Vom 13. bis 22. Januar herrscht Dunkelflaute: Nur 9 bis 16 % kommen aus Wind und Sonne.'], ['Februar', 'Der Februar ist mit im Mittel 97 % der stärkste Monat.'], ['März', 'Über das Halbjahr decken Wind und Sonne an 51 von 182 Tagen den ganzen Verbrauch.']],
      kostenkurve: [['Maßnahmen', 'Jeder Block ist eine Maßnahme: Die Breite zeigt die Minderung, die Höhe die Kosten je Tonne.'], ['Schwelle', 'Als Schwelle gelten 100 Euro je Tonne CO2-Äquivalent.'], ['Lohnende Maßnahmen', 'Zehn Maßnahmen liegen darunter und mindern zusammen 1.290 kt im Jahr.'], ['Gesamtbild', 'Drei Maßnahmen sparen sogar Geld, die teuerste kostet 260 Euro je Tonne.']],
      hebelrampe: [['Ausgangslage', 'Die Säulen zeigen, wie viel jeder Hebel gegenüber 2020 mindert; die Linie markiert das Ziel von 2.380 kt.'], ['2026', '2026 sind 800 kt erreicht, am meisten durch Wind und Sonne.'], ['2029', '2029 sind es 1.285 kt, die Wärmewende holt auf.'], ['2032', '2032 mindert die Wärmewende mit 520 kt am meisten.'], ['2035', '2035 sind es 2.190 kt, 190 kt fehlen; Wärme und Verkehr tragen 57 % der Minderung.']],
      faecher: [['Verlauf bis heute', 'Seit 2005 sind die Emissionen von 4.100 auf 2.600 kt gesunken, seit 2020 um fast ein Viertel.'], ['Basisszenario', 'Im Basisszenario sinken sie bis 2035 auf 1.210 kt, 64 % weniger als 2020.'], ['Bandbreite', 'Verzögert sind es 2035 noch 1.640 kt, beschleunigt nur 950 kt.']],
      horizont: [['Ausgangslage', 'Jedes Band ist eine Gemeinde: Je dunkler, desto mehr eigener Strom aus Wind und Sonne; eine Stufe entspricht 80 %.'], ['Hagenmoor', 'Hagenmoor erzeugt seit August 2018 mehr, als es verbraucht, heute 239 %.'], ['Kiefernstedt', 'Mit neuen Windrädern springt Kiefernstedt 2023 über 100 %, heute 164 %.'],
        ['Erlenweiler', 'Ein Solarpark hebt Erlenweiler Anfang 2022 über 100 %, heute 114 %.'], ['Weidenbühl', 'Weidenbühl wächst stetig von 27 auf 84 %.'], ['Brunnhaupten', 'Brunnhaupten deckt heute gut die Hälfte seines Verbrauchs.'], ['Schwanenfurt', 'Schwanenfurt kommt auf ein Drittel.'], ['Ludwigsrode', 'Ludwigsrode liegt bei 22 %.'], ['Talstadt', 'Die Kreisstadt Talstadt erzeugt erst 16 % ihres Verbrauchs selbst.']],
      lagebild: [['Überblick', 'Das Lagebild verbindet Erwärmung, Emissionen und Energieflüsse der Region.'], ['Erwärmung', 'Die Region ist seit den 1960er-Jahren um rund 1,8 Grad wärmer geworden.'], ['Emissionen', 'Die Emissionen sinken, im Basisszenario bis 2035 auf 1.210 kt.'], ['Energieflüsse', 'Strom kommt schon zu 78 % aus Wind und Sonne, Wärme und Verkehr noch überwiegend aus Öl und Gas.']]
    };
    gs.forEach((g) => { if (UT[g.modul]) ut(g, UT[g.modul]); });
    return gs;
  }
});
