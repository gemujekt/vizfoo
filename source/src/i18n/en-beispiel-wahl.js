/* Vizfoo · Englisch: Beispielprojekt Landtagswahl (src/examples/wahl.js). Parteien, Kreise und Wahlkreise heißen in allen Modulen gleich. */
'use strict';
(() => {
  /* Parteien und Orte, in jedem Modul gleich übersetzt */
  const PARTEIEN = { 'Nordstern': 'North Star', 'Horizont': 'Horizon', 'Brücke': 'Bridge', 'Kompass': 'Compass', 'Weitblick': 'Vista', 'Anker': 'Anchor', 'Sonstige': 'Others' };
  const ORT = (s) => s.replace('-Nord', ' North').replace('-Süd', ' South');
  const KREISE = ['Mittelfels-Nord', 'Mittelfels-Süd', 'Lindhafen', 'Talgrund', 'Weidenberg', 'Auental', 'Rosenhain', 'Kieselfeld', 'Hochmoor', 'Fernwald', 'Steinbrunn', 'Haselgrund'];
  const KR = {}, WK = {}; KREISE.forEach((k) => { KR[k] = ORT(k); [1, 2, 3, 4, 5].forEach((j) => { WK[k + ' ' + j] = ORT(k) + ' ' + j; }); });
  const RAUM = { 'Großstadt': 'City', 'Umland': 'Suburbs', 'Ländlicher Raum': 'Rural area' };
  const QUELLE = { 'Landeswahlleitung Mittelfels, Beispieldaten': 'Mittelfels state election office, sample data' };
  const SANKEY = {}; Object.entries(Object.assign({}, PARTEIEN, { 'Übrige': 'Rest', 'Nichtwählende': 'Non-voters' })).forEach(([d, e]) => { SANKEY[d + ' 2021'] = e + ' 2021'; SANKEY[d + ' 2026'] = e + ' 2026'; });

  GS.I18N.add('en', {
    'Beispielprojekt Landtagswahl': 'State election sample project',
    'Eine erfundene Landtagswahl: Sitze, Wählerwanderung, regionale Muster, Umfragen und Hochrechnung': 'A fictional state election: seats, voter flows, regional patterns, polls and projections'
  });
  GS.I18N.module('en', {
    halbkreis: Object.assign({}, PARTEIEN, QUELLE, {
      'Nordstern bleibt mit 31 Sitzen vorn, aber nur ein Bündnis aus zwei Parteien hat eine Mehrheit': 'North Star stays ahead with 31 seats, but only one two-party coalition has a majority',
      'Sitzverteilung im Landtag von Mittelfels nach der Wahl 2026, 100 Sitze': 'Seats in the Mittelfels state parliament after the 2026 election, 100 seats',
      'Partei': 'Party',
      'Fünf Parteien ziehen in den Landtag von Mittelfels ein, jeder Punkt ist ein Sitz.': 'Five parties enter the Mittelfels state parliament; each dot is one seat.',
      'Nordstern hat 31 Sitze, Horizont 29, Brücke 17, Kompass 14 und Weitblick 9.': 'North Star has 31 seats, Horizon 29, Bridge 17, Compass 14 and Vista 9.',
      'Mehrheit ab 51': 'Majority from 51', 'Für eine Mehrheit braucht es 51 der 100 Sitze.': 'A majority takes 51 of the 100 seats.',
      'Sieben Bündnisse kommen auf eine Mehrheit, nur Nordstern und Horizont schaffen es zu zweit.': 'Seven coalitions reach a majority; only North Star and Horizon manage it as a pair.',
      'Am knappsten ist das Bündnis aus Horizont, Kompass und Weitblick mit 52 Sitzen.': 'The narrowest is the coalition of Horizon, Compass and Vista with 52 seats.'
    }),
    sankey: Object.assign({}, SANKEY, {
      'Horizont gewinnt 120.000 Stimmen hinzu, die meisten von bisherigen Nichtwählenden und von Nordstern': 'Horizon gains 120,000 votes, most of them from former non-voters and from North Star',
      'Wählerwanderung 2021 bis 2026 in Tausend Stimmen bei 2 Mio. Wahlberechtigten; Übrige = Weitblick, Anker und Sonstige': 'Voter flows from 2021 to 2026 in thousand votes, 2 million eligible voters; Rest = Vista, Anchor and others',
      'Wählerwanderungsanalyse, Beispieldaten': 'Voter flow analysis, sample data',
      'Wahl 2021': '2021 election', 'Wahl 2026': '2026 election', 'Stimmen in Tsd.': 'Votes in k', 'Tsd.': 'k',
      'Links die Stimmen von 2021, dazu 764.000 Wahlberechtigte, die nicht gewählt haben.': 'On the left are the 2021 votes, plus 764,000 eligible voters who did not vote.',
      'Horizont gewinnt 52.000 Stimmen von Nichtwählenden und 34.000 von Nordstern, die Zahl der Nichtwählenden sinkt um 92.000.': 'Horizon wins 52,000 votes from non-voters and 34,000 from North Star; the number of non-voters falls by 92,000.'
    }),
    clustermatrix: Object.assign({}, PARTEIEN, KR, QUELLE, {
      'Horizont führt in den Städten, Nordstern auf dem Land, Kompass ist im Umland am stärksten': 'Horizon leads in the cities, North Star in the countryside, and Compass is strongest in the suburbs',
      'Zweitstimmenanteile der Parteien je Kreis in %, Kreise und Parteien nach Ähnlichkeit sortiert': 'Party list vote share per district in %, districts and parties sorted by similarity',
      'Kreis': 'District',
      'Jede Zeile ist ein Kreis, jede Spalte eine Partei.': 'Each row is a district, each column a party.',
      'Je dunkler ein Feld, desto stärker ist die Partei dort im Vergleich zu den anderen Kreisen.': 'The darker a cell, the stronger the party is there compared with the other districts.',
      'Der Baum ordnet Kreise mit ähnlichem Ergebnis nebeneinander.': 'The tree places districts with similar results next to each other.',
      'Drei Gruppen: Städte mit Horizont bei 33 bis 35 %, Umland mit Kompass bei bis zu 14,9 %, Land mit Nordstern bei 33 bis 35 %.': 'Three groups: cities with Horizon at 33 to 35%, suburbs with Compass at up to 14.9%, countryside with North Star at 33 to 35%.'
    }),
    hantel: Object.assign({}, PARTEIEN, QUELLE, {
      'Horizont legt 4,5 Prozentpunkte zu, Nordstern verliert 3,1 und Anker fällt unter fünf Prozent': 'Horizon gains 4.5 percentage points, North Star loses 3.1, and Anchor falls below five percent',
      'Zweitstimmenanteil der Parteien bei den Landtagswahlen 2021 und 2026 in %': 'Party list vote share in the 2021 and 2026 state elections in %',
      'Wahl 2021': '2021 election', 'Wahl 2026': '2026 election', 'Partei': 'Party',
      'Die ersten Punkte zeigen das Ergebnis von 2021, Nordstern lag mit 31,2 % vorn.': 'The first dots show the 2021 result, with North Star ahead at 31.2%.',
      'Horizont gewinnt 4,5 Punkte und Kompass 2,8, Nordstern verliert 3,1 und Brücke 2,7 Punkte.': 'Horizon gains 4.5 points and Compass 2.8; North Star loses 3.1 and Bridge 2.7 points.'
    }),
    schwarm: Object.assign({}, RAUM, WK, {
      'In der Großstadt liegt die Wahlbeteiligung im Median fast sechs Punkte unter dem Umland': 'In the city, median turnout is almost six points lower than in the suburbs',
      'Wahlbeteiligung in den 60 Wahlkreisen in %, nach Raumtyp; Linie = Median': 'Turnout in the 60 constituencies in %, by area type; line = median',
      'Landeswahlleitung Mittelfels, Beispieldaten (60 Wahlkreise)': 'Mittelfels state election office, sample data (60 constituencies)',
      'Wahlbeteiligung in %': 'Turnout in %', 'Raumtyp': 'Area type', 'Wahlkreis': 'Constituency', 'Wahlbeteiligung': 'Turnout',
      'Jeder Punkt ist ein Wahlkreis, landesweit lag die Beteiligung bei 66,4 %, 4,6 Punkte höher als 2021.': 'Each dot is a constituency; statewide turnout was 66.4%, 4.6 points higher than in 2021.',
      'In der Großstadt gehen im Median 62,8 % wählen, in Lindhafen 5 nur 59,5 %.': 'In the city, median turnout is 62.8%, and only 59.5% in Lindhafen 5.',
      'Das Umland liegt mit 68,5 % im Median vorn.': 'The suburbs lead with a median of 68.5%.',
      'Auf dem Land sind es 67,1 %, Fernwald 3 erreicht mit 71,7 % den Höchstwert.': 'In the rural area it is 67.1%; Fernwald 3 reaches the highest value at 71.7%.'
    }),
    randverteilung: Object.assign({}, RAUM, {
      'Je jünger die Wählerschaft eines Wahlkreises, desto stärker schneidet Horizont ab': 'The younger a constituency’s electorate, the better Horizon performs',
      'Die 60 Wahlkreise nach Durchschnittsalter der Wahlberechtigten und Zweitstimmenanteil von Horizont, nach Raumtyp': 'The 60 constituencies by average age of eligible voters and Horizon’s list vote share, by area type',
      'Landeswahlleitung und Melderegister Mittelfels, Beispieldaten': 'Mittelfels state election office and population register, sample data',
      'Durchschnittsalter': 'Average age', 'Jahre': 'years', 'Anteil Horizont': 'Share for Horizon', 'Raumtyp': 'Area type',
      'Jeder Punkt ist ein Wahlkreis: waagerecht das Durchschnittsalter, senkrecht der Anteil von Horizont.': 'Each dot is a constituency: average age across, Horizon’s share up.',
      'Die Wahlkreise der Großstadt sind im Median 41,7 Jahre alt, die auf dem Land gut 46 Jahre.': 'City constituencies have a median age of 41.7 years, rural ones just over 46 years.',
      'In jungen Wahlkreisen holt Horizont bis zu 36,6 %, in den ältesten teils unter 20 %.': 'In young constituencies Horizon wins up to 36.6%, in the oldest sometimes less than 20%.',
      'Der Zusammenhang ist stark: r = −0,81.': 'The relationship is strong: r = −0.81.'
    }),
    konfidenz: Object.assign({}, PARTEIEN, {
      'Eine Woche vor der Wahl war offen, ob Anker die Fünf-Prozent-Hürde nimmt': 'A week before the election, it was unclear whether Anchor would clear the five percent threshold',
      'Letzte Umfrage vor der Landtagswahl 2026 in %, mit 95-%-Konfidenzintervall, 1.500 Befragte': 'Last poll before the 2026 state election in %, with 95% confidence interval, 1,500 respondents',
      'Umfrageinstitut, Beispieldaten': 'Polling institute, sample data',
      'Fünf-Prozent-Hürde': 'Five percent threshold', 'Partei': 'Party', 'Umfrage': 'Poll', 'Befragte': 'Respondents',
      'Die letzte Umfrage befragte 1.500 Wahlberechtigte, die Striche zeigen das 95-%-Intervall.': 'The last poll surveyed 1,500 eligible voters; the bars show the 95% interval.',
      'Nordstern lag bei 29 %, gewählt wurden 28,1 %.': 'North Star polled 29%; it received 28.1% of the vote.',
      'Horizont lag bei 25 %, am Ende waren es 26,0 %.': 'Horizon polled 25%; in the end it was 26.0%.',
      'Brücke lag bei 15 %, gewählt wurden 14,9 %.': 'Bridge polled 15%; it received 14.9% of the vote.',
      'Kompass lag bei 12 %, am Ende waren es 12,6 %.': 'Compass polled 12%; in the end it was 12.6%.',
      'Weitblick lag mit 8 % sicher über der Hürde.': 'At 8%, Vista was safely above the threshold.',
      'Bei Anker reichte das Intervall von 3,9 bis 6,1 %, am Ende waren es 4,7 %.': 'For Anchor, the interval ran from 3.9 to 6.1%; in the end it was 4.7%.'
    }),
    hops: Object.assign({}, PARTEIEN, {
      'Um 18 Uhr lag Nordstern in der Prognose nur in zwei von drei möglichen Ausgängen vorn': 'At 6 p.m., the exit poll put North Star ahead in only two of three possible outcomes',
      'Prognose am Wahlabend um 18 Uhr in %, Mittelwert und Streuung aus der Nachwahlbefragung': 'Forecast at 6 p.m. on election night in %, mean and spread from the exit poll',
      'Nachwahlbefragung, Beispieldaten': 'Exit poll, sample data',
      'Partei': 'Party', 'Prognose': 'Forecast',
      'Die 18-Uhr-Prognose sah Nordstern bei 27,4 % und Horizont bei 26,7 %.': 'The 6 p.m. forecast had North Star at 27.4% and Horizon at 26.7%.',
      'Ziehung 1': 'Draw 1', 'Ziehung 2': 'Draw 2', 'Ziehung 3': 'Draw 3',
      'Jede Ziehung ist ein möglicher Ausgang der Wahl.': 'Each draw is one possible outcome of the election.',
      'Die nächste Ziehung verschiebt beide Werte, der Abstand ändert sich.': 'The next draw shifts both values, and the gap changes.',
      'Ein Abstand von 0,7 Punkten liegt innerhalb der Streuung.': 'A gap of 0.7 points is within the spread.',
      'In 68 % der Ziehungen liegt Nordstern vorn, das amtliche Ergebnis lautet 28,1 zu 26,0 %.': 'North Star is ahead in 68% of draws; the official result is 28.1% to 26.0%.'
    }),
    quantilpunkte: {
      'Für das knappste Bündnis reichte es am Wahlabend in sechs von zwanzig Ausgängen nicht': 'On election night, the narrowest coalition fell short in six of twenty outcomes',
      'Sitze für Horizont, Kompass und Weitblick nach der 18-Uhr-Prognose als zwanzig gleich wahrscheinliche Ausgänge': 'Seats for Horizon, Compass and Vista after the 6 p.m. forecast as twenty equally likely outcomes',
      'Sitzberechnung aus der Prognose, Beispieldaten': 'Seat calculation from the forecast, sample data',
      'der Mehrheitsschwelle': 'the majority threshold',
      'Gezeigt sind die Sitze für Horizont, Kompass und Weitblick nach der 18-Uhr-Prognose.': 'The chart shows seats for Horizon, Compass and Vista after the 6 p.m. forecast.',
      'Jeder Punkt ist ein gleich wahrscheinlicher Ausgang, im Mittel 52 Sitze.': 'Each dot is an equally likely outcome, 52 seats on average.',
      'Für eine Mehrheit braucht das Bündnis 51 der 100 Sitze.': 'The coalition needs 51 of the 100 seats for a majority.',
      'In 6 von 20 Ausgängen fehlte die Mehrheit, am Ende wurden es 52 Sitze.': 'In 6 of 20 outcomes there was no majority; in the end it was 52 seats.'
    },
    lagebild: Object.assign({}, QUELLE, {
      'Lagebild Landtagswahl: fünf Parteien, sieben mögliche Mehrheiten, ein Stadt-Land-Gefälle': 'State election dashboard: five parties, seven possible majorities, an urban-rural divide',
      'Sitze und Wahlbeteiligung nach der Wahl in Mittelfels': 'Seats and turnout after the Mittelfels election',
      'Das Lagebild verbindet die Sitzverteilung mit der Wahlbeteiligung in den Wahlkreisen.': 'The dashboard combines the seat distribution with turnout in the constituencies.',
      'Sitzverteilung': 'Seat distribution', 'Fünf Parteien im Landtag, sieben Bündnisse mit Mehrheit.': 'Five parties in parliament, seven coalitions with a majority.',
      'Wahlbeteiligung': 'Turnout', 'Die Beteiligung steigt auf 66,4 %, in der Großstadt bleibt sie am niedrigsten.': 'Turnout rises to 66.4%, and stays lowest in the city.'
    })
  });
})();
