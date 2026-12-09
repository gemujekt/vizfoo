/* Vizfoo · Beispielprojekt Landtagswahl: die Wahl im erfundenen Land Mittelfels mit sechs erfundenen Parteien; alle Werte sind Beispieldaten.
   Parteien, Kreise und Wahlkreise sind frei erfunden und neutral benannt. Englische Texte: i18n/en-beispiel-wahl.js */
'use strict';
GS.Beispiele.add({
  id: 'wahl', rang: 4, titel: 'Beispielprojekt Landtagswahl', kurz: 'Eine erfundene Landtagswahl: Sitze, Wählerwanderung, regionale Muster, Umfragen und Hochrechnung',
  module: ['halbkreis', 'sankey', 'clustermatrix', 'hantel', 'schwarm', 'randverteilung', 'konfidenz', 'hops', 'quantilpunkte', 'lagebild'],
  grafiken: ({ neu, tx, ut, rng, range }) => {
    /* Landesergebnis in % (2026 und 2021); Sonstige ergänzen auf 100 */
    const P = ['Nordstern', 'Horizont', 'Brücke', 'Kompass', 'Weitblick', 'Anker', 'Sonstige'];
    const E26 = [28.1, 26.0, 14.9, 12.6, 7.8, 4.7, 5.9], E21 = [31.2, 21.5, 17.6, 9.8, 8.6, 5.6, 5.7];
    /* Wahlkreise: zwölf Kreise mit je fünf Wahlkreisen, Raumtyp prägt Alter, Beteiligung und Ergebnis */
    const r = rng(GS.FRUEHER + '-beispiel-wahl'), nv = () => { let z = 0; for (let k = 0; k < 6; k++) z += r(); return (z - 3) / 0.7071; };
    const KR = [['Mittelfels-Nord', 'Großstadt'], ['Mittelfels-Süd', 'Großstadt'], ['Lindhafen', 'Großstadt'], ['Talgrund', 'Umland'], ['Weidenberg', 'Umland'], ['Auental', 'Umland'], ['Rosenhain', 'Umland'],
      ['Kieselfeld', 'Umland'], ['Hochmoor', 'Ländlicher Raum'], ['Fernwald', 'Ländlicher Raum'], ['Steinbrunn', 'Ländlicher Raum'], ['Haselgrund', 'Ländlicher Raum']];
    const BASIS = { 'Großstadt': { alter: 40.8, wb: -1.5, p: [22, 31, 13.5, 11, 10.5, 3.5, 5.5] }, 'Umland': { alter: 44.6, wb: 2.2, p: [28.5, 25.5, 15.5, 14.5, 7.5, 4.5, 5.5] }, 'Ländlicher Raum': { alter: 47.6, wb: -0.4, p: [33, 21, 15.5, 11.5, 5.5, 6, 7] } };
    const WK = [];
    KR.forEach(([kreis, typ]) => {
      const b = BASIS[typ], ke = P.map((x, i) => (i < 2 ? 1.2 * nv() : 0.35 * nv())), ka = 1.0 * nv();
      range(5).forEach((j) => {
        const alter = b.alter + ka + 1.3 * nv(), wahlber = 30 + 7 * r();
        const p = b.p.map((v, i) => Math.max(1, v + ke[i] + (i < 2 ? 1.1 : 0.4) * nv() + (i === 1 ? -0.55 * (alter - 44.6) : i === 0 ? 0.35 * (alter - 44.6) : 0)));
        WK.push({ name: kreis + ' ' + (j + 1), kreis, typ, alter, wahlber, wb: 66.4 + 0.75 * (alter - 44.6) + b.wb + 1.8 * nv(), p });
      });
    });
    /* Beteiligung und Anteile auf das Landesergebnis eichen (nach Wahlberechtigten und Stimmen gewichtet) */
    const wsum = GS.sum(WK.map((w) => w.wahlber)), wbM = GS.sum(WK.map((w) => w.wb * w.wahlber)) / wsum;
    WK.forEach((w) => { w.wb = Math.round((w.wb + 66.4 - wbM) * 10) / 10; w.alter = Math.round(w.alter * 10) / 10; w.stimmen = w.wahlber * w.wb / 100; });
    range(30).forEach(() => {
      WK.forEach((w) => { const s = GS.sum(w.p); w.p = w.p.map((v) => v / s * 100); });
      const st = GS.sum(WK.map((w) => w.stimmen));
      P.forEach((x, i) => { const m = GS.sum(WK.map((w) => w.p[i] * w.stimmen)) / st; WK.forEach((w) => { w.p[i] *= E26[i] / m; }); });
    });
    WK.forEach((w) => { const s = GS.sum(w.p); w.p = w.p.map((v) => Math.round(v / s * 1000) / 10); });
    /* Kreisergebnisse als stimmengewichtetes Mittel der Wahlkreise */
    const KE = KR.map(([kreis]) => { const ws = WK.filter((w) => w.kreis === kreis), st = GS.sum(ws.map((w) => w.stimmen)); return [kreis].concat(range(6).map((i) => Math.round(GS.sum(ws.map((w) => w.p[i] * w.stimmen)) / st * 10) / 10)); });

    /* 1 Halbkreis: Sitze nach Sainte-Laguë (100 Sitze, Fünf-Prozent-Hürde) */
    const hk = neu('halbkreis', {
      titel: 'Nordstern bleibt mit 31 Sitzen vorn, aber nur ein Bündnis aus zwei Parteien hat eine Mehrheit', untertitel: 'Sitzverteilung im Landtag von Mittelfels nach der Wahl 2026, 100 Sitze', quelle: 'Landeswahlleitung Mittelfels, Beispieldaten',
      felder: { partner: 3, koalition: '', mehrheit: '' },
      daten: { spalten: [{ k: 'gruppe', label: 'Partei', typ: 'text' }, { k: 'sitze', label: 'Sitze', typ: 'zahl' }], zeilen: [['Nordstern', 31], ['Horizont', 29], ['Brücke', 17], ['Kompass', 14], ['Weitblick', 9]] }
    });
    /* 2 Sankey: Wählerwanderung 2021 zu 2026 in Tausend (Wählerschaft vereinfacht gleich groß, 2 Mio.) */
    const W = [['Nordstern', 'Nordstern', 302], ['Nordstern', 'Horizont', 34], ['Nordstern', 'Kompass', 18], ['Nordstern', 'Übrige', 8], ['Nordstern', 'Nichtwählende', 24],
      ['Horizont', 'Horizont', 225], ['Horizont', 'Kompass', 10], ['Horizont', 'Brücke', 7], ['Horizont', 'Nichtwählende', 24],
      ['Brücke', 'Brücke', 163], ['Brücke', 'Horizont', 26], ['Brücke', 'Nordstern', 14], ['Brücke', 'Nichtwählende', 15],
      ['Kompass', 'Kompass', 100], ['Kompass', 'Nordstern', 6], ['Kompass', 'Nichtwählende', 15],
      ['Übrige', 'Übrige', 179], ['Übrige', 'Brücke', 16], ['Übrige', 'Nordstern', 11], ['Übrige', 'Kompass', 9], ['Übrige', 'Horizont', 8], ['Übrige', 'Nichtwählende', 22],
      ['Nichtwählende', 'Nichtwählende', 572], ['Nichtwählende', 'Übrige', 58], ['Nichtwählende', 'Horizont', 52], ['Nichtwählende', 'Nordstern', 40], ['Nichtwählende', 'Kompass', 30], ['Nichtwählende', 'Brücke', 12]];
    const sk = neu('sankey', {
      titel: 'Horizont gewinnt 120.000 Stimmen hinzu, die meisten von bisherigen Nichtwählenden und von Nordstern', untertitel: 'Wählerwanderung 2021 bis 2026 in Tausend Stimmen bei 2 Mio. Wahlberechtigten; Übrige = Weitblick, Anker und Sonstige', quelle: 'Wählerwanderungsanalyse, Beispieldaten',
      felder: { einheit: tx('sankey')('Tsd.'), dec: 0 },
      daten: { spalten: [{ k: 'von', label: 'Wahl 2021', typ: 'text' }, { k: 'nach', label: 'Wahl 2026', typ: 'text' }, { k: 'wert', label: 'Stimmen in Tsd.', typ: 'zahl' }], zeilen: W.map((w) => [w[0] + ' 2021', w[1] + ' 2026', w[2]]) }
    });
    /* 3 Cluster-Heatmap: Ergebnisse der zwölf Kreise */
    const cm = neu('clustermatrix', {
      titel: 'Horizont führt in den Städten, Nordstern auf dem Land, Kompass ist im Umland am stärksten', untertitel: 'Zweitstimmenanteile der Parteien je Kreis in %, Kreise und Parteien nach Ähnlichkeit sortiert', quelle: 'Landeswahlleitung Mittelfels, Beispieldaten',
      felder: { gruppen: 3, normiere: true, spaltenbaum: true, einheit: '%', dec: 1 },
      daten: { spalten: [{ k: 'zeile', label: 'Kreis', typ: 'text' }].concat(P.slice(0, 6).map((p, i) => ({ k: 'p' + i, label: p, typ: 'zahl' }))), zeilen: KE }
    });
    /* 4 Hantel: Gewinne und Verluste gegenüber 2021 */
    const ha = neu('hantel', {
      titel: 'Horizont legt 4,5 Prozentpunkte zu, Nordstern verliert 3,1 und Anker fällt unter fünf Prozent', untertitel: 'Zweitstimmenanteil der Parteien bei den Landtagswahlen 2021 und 2026 in %', quelle: 'Landeswahlleitung Mittelfels, Beispieldaten',
      felder: { name1: tx('hantel')('Wahl 2021'), name2: tx('hantel')('Wahl 2026'), einheit: '%', dec: 1, sortieren: true },
      daten: { spalten: [{ k: 'name', label: 'Partei', typ: 'text' }, { k: 'wert1', label: '2021', typ: 'zahl' }, { k: 'wert2', label: '2026', typ: 'zahl' }], zeilen: P.map((p, i) => [p, E21[i], E26[i]]) }
    });
    /* 5 Bienenschwarm: Wahlbeteiligung je Wahlkreis nach Raumtyp */
    const sw = neu('schwarm', {
      titel: 'In der Großstadt liegt die Wahlbeteiligung im Median fast sechs Punkte unter dem Umland', untertitel: 'Wahlbeteiligung in den 60 Wahlkreisen in %, nach Raumtyp; Linie = Median', quelle: 'Landeswahlleitung Mittelfels, Beispieldaten (60 Wahlkreise)',
      felder: { einheit: '%', dec: 1, yTitel: tx('schwarm')('Wahlbeteiligung in %'), ziel: '', hebe: tx('schwarm')('Lindhafen 5') },
      daten: { spalten: [{ k: 'gruppe', label: 'Raumtyp', typ: 'text' }, { k: 'name', label: 'Wahlkreis', typ: 'text' }, { k: 'wert', label: 'Wahlbeteiligung', typ: 'zahl' }], zeilen: WK.map((w) => [w.typ, w.name, w.wb]) }
    });
    /* 6 Randverteilung: Anteil von Horizont und Durchschnittsalter je Wahlkreis */
    const rv = neu('randverteilung', {
      titel: 'Je jünger die Wählerschaft eines Wahlkreises, desto stärker schneidet Horizont ab', untertitel: 'Die 60 Wahlkreise nach Durchschnittsalter der Wahlberechtigten und Zweitstimmenanteil von Horizont, nach Raumtyp', quelle: 'Landeswahlleitung und Melderegister Mittelfels, Beispieldaten',
      felder: { xTitel: tx('randverteilung')('Durchschnittsalter'), xEinheit: tx('randverteilung')('Jahre'), yTitel: tx('randverteilung')('Anteil Horizont'), yEinheit: '%', rand: 'auto', median: true },
      daten: { spalten: [{ k: 'gruppe', label: 'Raumtyp', typ: 'text' }, { k: 'x', label: 'Durchschnittsalter', typ: 'zahl' }, { k: 'y', label: 'Anteil Horizont', typ: 'zahl' }], zeilen: WK.map((w) => [w.typ, w.alter, w.p[1]]) }
    });
    /* 7 Konfidenz: letzte Umfrage vor der Wahl mit 95-%-Intervall (1.500 Befragte) */
    const UM = [['Nordstern', 29], ['Horizont', 25], ['Brücke', 15], ['Kompass', 12], ['Weitblick', 8], ['Anker', 5]];
    const kf = neu('konfidenz', {
      titel: 'Eine Woche vor der Wahl war offen, ob Anker die Fünf-Prozent-Hürde nimmt', untertitel: 'Letzte Umfrage vor der Landtagswahl 2026 in %, mit 95-%-Konfidenzintervall, 1.500 Befragte', quelle: 'Umfrageinstitut, Beispieldaten',
      felder: { referenz: 5, referenzText: tx('konfidenz')('Fünf-Prozent-Hürde'), einheit: '%', dec: 1, gesamt: false, niveau: '95 %' },
      daten: { spalten: [{ k: 'gruppe', label: 'Partei', typ: 'text' }, { k: 'schaetzung', label: 'Umfrage', typ: 'zahl' }, { k: 'unten', label: 'Untergrenze', typ: 'zahl' }, { k: 'oben', label: 'Obergrenze', typ: 'zahl' }, { k: 'n', label: 'Befragte', typ: 'zahl' }],
        zeilen: UM.map(([p, v]) => { const h = 1.96 * Math.sqrt(v * (100 - v) / 1500); return [p, v, Math.round((v - h) * 10) / 10, Math.round((v + h) * 10) / 10, 1500]; }) }
    });
    /* 8 HOPs: Prognose um 18 Uhr mit Unsicherheit */
    const hp = neu('hops', {
      titel: 'Um 18 Uhr lag Nordstern in der Prognose nur in zwei von drei möglichen Ausgängen vorn', untertitel: 'Prognose am Wahlabend um 18 Uhr in %, Mittelwert und Streuung aus der Nachwahlbefragung', quelle: 'Nachwahlbefragung, Beispieldaten',
      felder: { einheit: '%', a: tx('hops')('Nordstern'), b: tx('hops')('Horizont'), besser: 'hoch', einzeln: 3, spuren: 60, form: 'strich', startwert: 11, dec: 1 },
      daten: { spalten: [{ k: 'name', label: 'Partei', typ: 'text' }, { k: 'mittel', label: 'Prognose', typ: 'zahl' }, { k: 'streuung', label: 'Streuung', typ: 'zahl' }, { k: 'unten', label: '10-%-Quantil', typ: 'zahl' }, { k: 'oben', label: '90-%-Quantil', typ: 'zahl' }],
        zeilen: [['Nordstern', 27.4, 1.1, '', ''], ['Horizont', 26.7, 1.1, '', ''], ['Brücke', 15.2, 0.9, '', ''], ['Kompass', 12.9, 0.8, '', '']] }
    });
    /* 9 Quantilpunkte: Sitze des knappsten Bündnisses nach der Prognose */
    const qp = neu('quantilpunkte', {
      titel: 'Für das knappste Bündnis reichte es am Wahlabend in sechs von zwanzig Ausgängen nicht', untertitel: 'Sitze für Horizont, Kompass und Weitblick nach der 18-Uhr-Prognose als zwanzig gleich wahrscheinliche Ausgänge', quelle: 'Sitzberechnung aus der Prognose, Beispieldaten',
      felder: { mittel: 52, streuung: 1.8, anzahl: '20', ziel: 51, zielText: tx('quantilpunkte')('der Mehrheitsschwelle'), richtung: 'unter', einheit: '', dec: 0 }
    });
    /* 10 Lagebild aus zwei Grafiken in voller Höhe (kleinere Kacheln machen Halbkreis und Schwarm unleserlich) */
    const lb = neu('lagebild', { titel: 'Lagebild Landtagswahl: fünf Parteien, sieben mögliche Mehrheiten, ein Stadt-Land-Gefälle', untertitel: 'Sitze und Wahlbeteiligung nach der Wahl in Mittelfels', quelle: 'Landeswahlleitung Mittelfels, Beispieldaten' });
    lb.felder = { spalten: 2, zeilen: 1, kacheln: [{ grafik: hk.id, spalte: 1, zeile: 1, titel: '' }, { grafik: sw.id, spalte: 2, zeile: 1, titel: '' }] };
    const gs = [hk, sk, cm, ha, sw, rv, kf, hp, qp, lb];
    /* Bildunterschriften für Präsentation, Video und Lesefassung, je Schritt des Moduls */
    const UT = {
      halbkreis: [['Ausgangslage', 'Fünf Parteien ziehen in den Landtag von Mittelfels ein, jeder Punkt ist ein Sitz.'], ['Sitze', 'Nordstern hat 31 Sitze, Horizont 29, Brücke 17, Kompass 14 und Weitblick 9.'], ['Mehrheit ab 51', 'Für eine Mehrheit braucht es 51 der 100 Sitze.'],
        ['Mögliche Mehrheiten', 'Sieben Bündnisse kommen auf eine Mehrheit, nur Nordstern und Horizont schaffen es zu zweit.'], ['Ein Bündnis', 'Am knappsten ist das Bündnis aus Horizont, Kompass und Weitblick mit 52 Sitzen.']],
      sankey: [['Wahl 2021', 'Links die Stimmen von 2021, dazu 764.000 Wahlberechtigte, die nicht gewählt haben.'], ['Wahl 2026', 'Horizont gewinnt 52.000 Stimmen von Nichtwählenden und 34.000 von Nordstern, die Zahl der Nichtwählenden sinkt um 92.000.']],
      clustermatrix: [['Ausgangslage', 'Jede Zeile ist ein Kreis, jede Spalte eine Partei.'], ['Werte', 'Je dunkler ein Feld, desto stärker ist die Partei dort im Vergleich zu den anderen Kreisen.'], ['Ähnlichkeit', 'Der Baum ordnet Kreise mit ähnlichem Ergebnis nebeneinander.'],
        ['Gruppen', 'Drei Gruppen: Städte mit Horizont bei 33 bis 35 %, Umland mit Kompass bei bis zu 14,9 %, Land mit Nordstern bei 33 bis 35 %.']],
      hantel: [['Wahl 2021', 'Die ersten Punkte zeigen das Ergebnis von 2021, Nordstern lag mit 31,2 % vorn.'], ['Wahl 2026', 'Horizont gewinnt 4,5 Punkte und Kompass 2,8, Nordstern verliert 3,1 und Brücke 2,7 Punkte.']],
      schwarm: [['Ausgangslage', 'Jeder Punkt ist ein Wahlkreis, landesweit lag die Beteiligung bei 66,4 %, 4,6 Punkte höher als 2021.'], ['Großstadt', 'In der Großstadt gehen im Median 62,8 % wählen, in Lindhafen 5 nur 59,5 %.'],
        ['Umland', 'Das Umland liegt mit 68,5 % im Median vorn.'], ['Ländlicher Raum', 'Auf dem Land sind es 67,1 %, Fernwald 3 erreicht mit 71,7 % den Höchstwert.']],
      randverteilung: [['Ausgangslage', 'Jeder Punkt ist ein Wahlkreis: waagerecht das Durchschnittsalter, senkrecht der Anteil von Horizont.'], ['Verteilung je Merkmal', 'Die Wahlkreise der Großstadt sind im Median 41,7 Jahre alt, die auf dem Land gut 46 Jahre.'],
        ['Einzelne Fälle', 'In jungen Wahlkreisen holt Horizont bis zu 36,6 %, in den ältesten teils unter 20 %.'], ['Mitte und Zusammenhang', 'Der Zusammenhang ist stark: r = −0,81.']],
      konfidenz: [['Ausgangslage', 'Die letzte Umfrage befragte 1.500 Wahlberechtigte, die Striche zeigen das 95-%-Intervall.'], ['Nordstern', 'Nordstern lag bei 29 %, gewählt wurden 28,1 %.'], ['Horizont', 'Horizont lag bei 25 %, am Ende waren es 26,0 %.'],
        ['Brücke', 'Brücke lag bei 15 %, gewählt wurden 14,9 %.'], ['Kompass', 'Kompass lag bei 12 %, am Ende waren es 12,6 %.'], ['Weitblick', 'Weitblick lag mit 8 % sicher über der Hürde.'], ['Anker', 'Bei Anker reichte das Intervall von 3,9 bis 6,1 %, am Ende waren es 4,7 %.']],
      hops: [['Die Schätzungen', 'Die 18-Uhr-Prognose sah Nordstern bei 27,4 % und Horizont bei 26,7 %.'], ['Ziehung 1', 'Jede Ziehung ist ein möglicher Ausgang der Wahl.'], ['Ziehung 2', 'Die nächste Ziehung verschiebt beide Werte, der Abstand ändert sich.'],
        ['Ziehung 3', 'Ein Abstand von 0,7 Punkten liegt innerhalb der Streuung.'], ['Alle Ziehungen', 'In 68 % der Ziehungen liegt Nordstern vorn, das amtliche Ergebnis lautet 28,1 zu 26,0 %.']],
      quantilpunkte: [['Ausgangslage', 'Gezeigt sind die Sitze für Horizont, Kompass und Weitblick nach der 18-Uhr-Prognose.'], ['Mögliche Ausgänge', 'Jeder Punkt ist ein gleich wahrscheinlicher Ausgang, im Mittel 52 Sitze.'],
        ['Schwelle', 'Für eine Mehrheit braucht das Bündnis 51 der 100 Sitze.'], ['Aussage', 'In 6 von 20 Ausgängen fehlte die Mehrheit, am Ende wurden es 52 Sitze.']],
      lagebild: [['Überblick', 'Das Lagebild verbindet die Sitzverteilung mit der Wahlbeteiligung in den Wahlkreisen.'], ['Sitzverteilung', 'Fünf Parteien im Landtag, sieben Bündnisse mit Mehrheit.'],
        ['Wahlbeteiligung', 'Die Beteiligung steigt auf 66,4 %, in der Großstadt bleibt sie am niedrigsten.']]
    };
    gs.forEach((g) => { if (UT[g.modul]) ut(g, UT[g.modul]); });
    return gs;
  }
});
