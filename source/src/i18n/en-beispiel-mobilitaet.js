/* vizfoo · Englisch: Beispielprojekt Stadtmobilität (src/examples/mobilitaet.js). Stadtteile und Haltestellen heißen in allen Modulen gleich. */
'use strict';
GS.I18N.add('en', {
  'Beispielprojekt Stadtmobilität': 'Urban mobility sample project',
  'Eine Stadt baut ihren Nahverkehr um: Pendelströme, Fahrgastlandschaft, Bauplan und Kostenrisiko': 'A city rebuilds its public transport: commuter flows, passenger landscape, construction plan and cost risk'
});
GS.I18N.module('en', {
  blasenzeit: {
    'Seit die Tram zum Hafen fährt, hat sich dort der Anteil von Bus und Bahn mehr als verdoppelt': 'Since the tram reached the Harbor, the share of bus and rail there has more than doubled',
    'Stadtteile nach Anteil von Bus und Bahn und Pendelzeit, Größe nach Einwohnern, 2018 bis 2026': 'Districts by share of bus and rail and commute time, size by population, 2018 to 2026',
    'Haushaltsbefragung Mobilität, Beispieldaten': 'Household mobility survey, sample data',
    'Anteil von Bus und Bahn an den Wegen in %': 'Share of trips by bus and rail in %', 'Mittlere Pendelzeit in Minuten': 'Average commute time in minutes', 'Minuten': 'minutes',
    'Stadtteil': 'District', 'Anteil Bus und Bahn': 'Share of bus and rail', 'Pendelzeit': 'Commute time', 'Einwohner in Tsd.': 'Population in k', 'Lage': 'Location',
    'Innenstadt': 'Inner city', 'Stadtrand': 'Outskirts', 'Altstadt': 'Old Town', 'Bahnhofsviertel': 'Station Quarter', 'Campus': 'Campus', 'Ostend': 'East End', 'Hafen': 'Harbor', 'Nordviertel': 'North End', 'Westpark': 'Westpark', 'Südhang': 'South Hill',
    'Jede Blase ist ein Stadtteil: Rechts fahren mehr Wege mit Bus und Bahn, unten ist die Pendelzeit kürzer.': 'Each bubble is a district: further right, more trips go by bus and rail; further down, the commute is shorter.',
    'Stadtteile 2026': 'Districts in 2026', 'Die Innenstadt liegt vorn, am Campus fahren 55 % der Wege mit Bus und Bahn.': 'The inner city leads; on Campus, 55% of trips go by bus and rail.',
    'Weg des Hafens': 'Path of the Harbor', 'Mit der Tram steigt der Anteil am Hafen von 14 auf 31 %, die Pendelzeit sinkt um elf Minuten.': 'With the tram, the share at the Harbor rises from 14 to 31%, and the commute gets eleven minutes shorter.',
    'Nur der Südhang bleibt zurück: 14 % und 43 Minuten.': 'Only South Hill lags behind: 14% and 43 minutes.'
  },
  alluvial: {
    'Bus und Bahn haben das Auto fast eingeholt, 2020 lag es noch mehr als doppelt so hoch': 'Bus and rail have almost caught up with the car, which was more than twice as high in 2020',
    'Verkehrsmittel von 100.000 Berufspendelnden in Tausend, Wechsel 2020 bis 2026': 'Mode of transport of 100,000 commuters in thousands, changes from 2020 to 2026',
    'Tsd.': 'k', 'Pendlerpanel, Beispieldaten': 'Commuter panel, sample data', 'Pendelnde in Tsd.': 'Commuters in k',
    'Bus und Bahn': 'Bus and rail', 'Auto': 'Car', 'Rad': 'Bike', 'zu Fuß': 'On foot',
    '2020 pendeln 52.000 Menschen mit dem Auto und 24.000 mit Bus und Bahn.': 'In 2020, 52,000 people commute by car and 24,000 by bus and rail.',
    '2020 bis 2023': '2020 to 2023', '7.000 steigen vom Auto auf Bus und Bahn um, 4.000 aufs Rad.': '7,000 switch from car to bus and rail, 4,000 to the bike.',
    '2023 bis 2026': '2023 to 2026', 'Bus und Bahn wachsen auf 34.000 und liegen nur noch knapp hinter dem Auto.': 'Bus and rail grow to 34,000 and are now only just behind the car.'
  },
  topo: {
    'Zwei Gipfel, ein Tal: Hauptbahnhof und Campus ziehen die Fahrgäste an, der Südhang bleibt leer': 'Two peaks, one valley: Central Station and Campus draw the passengers, while South Hill stays empty',
    'Haltestellen nach Lage im Stadtgebiet; Höhe = Ein- und Aussteigende je Werktag in Tausend': 'Stops by location in the city; height = boardings and alightings per weekday in thousands',
    'Automatische Fahrgastzählung, Beispieldaten': 'Automatic passenger counting, sample data',
    'Tsd.': 'k', 'West nach Ost in km': 'West to east in km', 'Süd nach Nord in km': 'South to north in km', 'Haltestelle': 'Stop', 'Ost in km': 'East in km', 'Nord in km': 'North in km', 'Fahrgäste in Tsd.': 'Passengers in k',
    'Hauptbahnhof': 'Central Station', 'Marktplatz': 'Market Square', 'Campus': 'Campus', 'Rathaus': 'Town Hall', 'Hafen': 'Harbor', 'Ostend': 'East End', 'Klinikum': 'Hospital', 'Nordviertel': 'North End', 'Westpark': 'Westpark',
    'Messe': 'Exhibition Center', 'Stadion': 'Stadium', 'Nordbad': 'North Pool', 'Südhang': 'South Hill', 'Südhang Ost': 'South Hill East', 'Gewerbegebiet': 'Business Park', 'Kleingärten': 'Allotments', 'Nordring': 'North Ring', 'Waldfriedhof': 'Forest Cemetery', 'Stadtpark': 'City Park',
    'Jeder Punkt ist eine Haltestelle, die Höhe zeigt die Fahrgäste je Werktag.': 'Each dot is a stop; the height shows passengers per weekday.',
    'An den Rändern steigen nur wenige Tausend Menschen am Tag ein und aus.': 'At the edges, only a few thousand people board and alight per day.',
    'Ausläufer': 'Foothills', 'Die Landschaft hebt sich entlang der Tram von West nach Ost.': 'The landscape rises along the tram from west to east.',
    'Innenstadt': 'Inner city', 'In der Innenstadt verdichtet sich das Netz.': 'The network becomes denser in the inner city.',
    'Höhenzug': 'Ridge', 'Rathaus, Marktplatz und Hauptbahnhof bilden einen Höhenzug.': 'Town Hall, Market Square and Central Station form a ridge.',
    'Zwei Gipfel': 'Two peaks', 'Campus und Hauptbahnhof heben sich ab.': 'Campus and Central Station stand out.',
    'Gipfel': 'Peaks', 'Ganz oben: der Hauptbahnhof mit 48.000 und der Campus mit 36.000 Fahrgästen am Tag.': 'At the top: Central Station with 48,000 and Campus with 36,000 passengers a day.',
    'Haltestellen': 'Stops', 'Der Südhang bleibt mit 4.000 Fahrgästen ein Tal.': 'With 4,000 passengers, South Hill remains a valley.'
  },
  chord: {
    'Das Bahnhofsviertel ist die Drehscheibe: Fast jeder zweite Pendelweg führt dorthin': 'The Station Quarter is the hub: nearly half of all commutes lead there',
    'Pendelwege zwischen Stadtteilen je Werktag in Tausend, 2026': 'Commutes between districts per weekday in thousands, 2026',
    'Mobilfunkdaten, anonymisiert, Beispieldaten': 'Mobile network data, anonymized, sample data', 'Wohnort': 'Home', 'Wege in Tsd.': 'Trips in k',
    'Bahnhofsviertel': 'Station Quarter', 'Nordviertel': 'North End', 'Westpark': 'Westpark', 'Hafen': 'Harbor', 'Campus': 'Campus', 'Altstadt': 'Old Town', 'Südhang': 'South Hill',
    'Jeder Bogen ist ein Stadtteil, jedes Band ein Pendelstrom zwischen zwei Stadtteilen.': 'Each arc is a district; each ribbon is a commuter flow between two districts.',
    'Aus dem Nordviertel pendeln die meisten, vor allem ins Bahnhofsviertel.': 'Most commuters come from North End, mainly to the Station Quarter.',
    'Im Bahnhofsviertel kommen 24.100 Wege am Tag zusammen, fast die Hälfte aller Pendelwege.': '24,100 trips a day meet in the Station Quarter, almost half of all commutes.',
    'Der Westpark pendelt ins Bahnhofsviertel und in die Altstadt.': 'Westpark commutes to the Station Quarter and the Old Town.',
    'Vom Hafen fährt die Hälfte der Pendelnden ins Bahnhofsviertel.': 'Half of the commuters from the Harbor travel to the Station Quarter.',
    'Der Campus zieht Pendelnde aus vier Stadtteilen an.': 'Campus attracts commuters from four districts.',
    'Die Altstadt ist Ziel und Ausgangspunkt zugleich.': 'The Old Town is both a destination and a starting point.',
    'Der Südhang ist kaum verflochten: 6.500 Wege am Tag.': 'South Hill is barely connected: 6,500 trips a day.'
  },
  zeitprofil: {
    'Zwei Spitzen am Werktag, freitags kommt die Abendspitze zwei Stunden früher': 'Two peaks on weekdays, and on Fridays the evening peak comes two hours earlier',
    'Fahrgäste in Bus und Bahn je Stunde und Wochentag in Tausend, Mittel über acht Wochen 2026': 'Bus and rail passengers per hour and weekday in thousands, average over eight weeks in 2026',
    'Automatische Fahrgastzählung, Beispieldaten': 'Automatic passenger counting, sample data', 'Fahrgäste in Tsd.': 'Passengers in k',
    'Die Farbe zeigt, wie viele Fahrgäste je Stunde unterwegs sind.': 'The color shows how many passengers travel per hour.',
    'Montag': 'Monday', 'Werktags gibt es zwei Spitzen: morgens gegen acht und nachmittags gegen fünf.': 'On weekdays there are two peaks: around eight in the morning and around five in the afternoon.',
    'Dienstag': 'Tuesday', 'Der Dienstag ist einer der stärksten Tage.': 'Tuesday is one of the busiest days.',
    'Mittwoch': 'Wednesday', 'Das Muster wiederholt sich Woche für Woche.': 'The pattern repeats week after week.',
    'Donnerstag': 'Thursday', 'Donnerstag ist der stärkste Tag mit 103.000 Fahrten.': 'Thursday is the busiest day with 103,000 trips.',
    'Freitag': 'Friday', 'Freitags kommt die Abendspitze zwei Stunden früher.': 'On Fridays, the evening peak comes two hours earlier.',
    'Samstag': 'Saturday', 'Am Samstag verteilt sich die Last auf den frühen Nachmittag.': 'On Saturdays, the load spreads into the early afternoon.',
    'Sonntag': 'Sunday', 'Sonntags fahren nicht einmal halb so viele wie an einem Werktag.': 'On Sundays, not even half as many people travel as on a weekday.'
  },
  lagebild: {
    'Lagebild Mobilität: Bus und Bahn wachsen, das Bahnhofsviertel trägt die Last': 'Mobility situation report: bus and rail are growing, and the Station Quarter carries the load',
    'Drei Blickwinkel auf den Nahverkehr': 'Three perspectives on public transport', 'Fahrgastzählung, Pendlerpanel, Mobilfunkdaten; Beispieldaten': 'Passenger counting, commuter panel, mobile network data; sample data',
    'Das Lagebild verbindet drei Blickwinkel auf den Nahverkehr.': 'The situation report combines three perspectives on public transport.',
    'Wochenprofil': 'Weekly profile', 'Die Spitzen am Werktag bestimmen, wie viele Fahrzeuge fahren müssen.': 'The weekday peaks determine how many vehicles have to run.',
    'Verkehrsmittel': 'Modes of transport', 'Bus und Bahn gewinnen Pendelnde vom Auto.': 'Bus and rail win commuters from the car.',
    'Pendelwege': 'Commutes', 'Das Bahnhofsviertel ist der wichtigste Knoten.': 'The Station Quarter is the most important node.'
  },
  netzplan: {
    'Leitungen und Gleisbau bestimmen den Termin, die Fahrzeuge haben nur zwei Monate Puffer': 'Utility work and track construction set the date, while the vehicles have only two months of float',
    'Netzplan für den Bau der Tramlinie 5, Dauer in Monaten': 'Network diagram for building tram line 5, duration in months',
    'Monate': 'months', 'Planfeststellung': 'Planning approval', 'Ausschreibung': 'Tender', 'Leitungen verlegen': 'Relocate utilities', 'Gleisbau': 'Track construction', 'Fahrzeuge beschaffen': 'Procure vehicles', 'Haltestellen bauen': 'Build stops',
    'Fahrstrom und Signale': 'Traction power and signals', 'Probebetrieb': 'Trial operation', 'Eröffnung': 'Opening',
    'Neun Vorgänge, von der Planfeststellung bis zur Eröffnung.': 'Nine activities, from planning approval to opening.',
    'Planfeststellung, Leitungen, Gleisbau, Fahrstrom und Probebetrieb bestimmen die 33 Monate.': 'Planning approval, utilities, track construction, traction power and trial operation determine the 33 months.',
    'Die Fahrzeuge haben nur zwei Monate Puffer, die Haltestellen neun.': 'The vehicles have only two months of float, the stops nine.'
  },
  pfadbuendel: {
    'Fast jeder zweite simulierte Verlauf überschreitet das Budget von 240 Mio. Euro vor der Eröffnung': 'Nearly half of the simulated paths exceed the EUR 240m budget before opening',
    'Simulierte Gesamtkosten der Tramlinie 5 in Mio. Euro über 30 Monate, 100 Verläufe': 'Simulated total cost of tram line 5 in EUR m over 30 months, 100 paths',
    'Eigene Simulation mit Trend 0,3 % und Schwankung 1,8 % je Monat, Beispieldaten': 'Own simulation with a trend of 0.3% and volatility of 1.8% per month, sample data',
    'Gezeigt sind die Gesamtkosten der Tramlinie über 30 Monate.': 'The chart shows the total cost of the tram line over 30 months.',
    'Die Prognose beginnt bei 212 Mio. Euro, das Budget liegt bei 240 Mio. Euro.': 'The forecast starts at EUR 212m; the budget is EUR 240m.',
    'Simulierte Verläufe': 'Simulated paths', 'Jede Linie ist ein möglicher Verlauf der Kosten.': 'Each line is a possible path of the cost.',
    'Bandbreite': 'Range', '80 % der Verläufe liegen in diesem Band.': '80% of the paths lie within this band.',
    'Budget überschritten': 'Budget exceeded', 'Rot sind die Verläufe, die das Budget mindestens einmal überschreiten.': 'Red marks the paths that exceed the budget at least once.',
    '44 von 100 Verläufen überschreiten das Budget: Ein Puffer gehört in den Beschluss.': '44 of 100 paths exceed the budget, so the decision needs a contingency.'
  },
  liniennetz: {
    'Die Mobilitätsstation am Hauptbahnhof verknüpft ab 2028 Tram, Bus und Rad': 'From 2028, the mobility hub at Central Station links tram, bus and bike',
    'Roadmap Nahverkehr 2026 bis 2030': 'Public transport roadmap 2026 to 2030', 'Nahverkehrsplan, Beispiel': 'Public transport plan, example',
    'Tram': 'Tram', 'Bus': 'Bus', 'Rad': 'Bike', 'Digital': 'Digital',
    'Baubeginn Linie 5': 'Line 5 construction starts', 'Mobilitätsstation': 'Mobility hub', 'Linie 5 eröffnet': 'Line 5 opens', 'Takt 5 Minuten': 'Every 5 minutes',
    'Elektrobusse Linie 12': 'Electric buses on line 12', 'Schnellbus Südhang': 'Express bus South Hill', 'Ganze Flotte elektrisch': 'Entire fleet electric',
    'Radring Innenstadt': 'Inner-city bike ring', 'Radschnellweg Campus': 'Bike highway to Campus',
    'Echtzeit an allen Haltestellen': 'Real time at all stops', 'Ein Ticket für alles': 'One ticket for everything', 'Anschlusssicherung stadtweit': 'Connection protection citywide',
    'Jede Linie ist ein Handlungsfeld, jede Station ein Vorhaben.': 'Each line is a field of action; each station is a project.',
    '2026 beginnt der Bau der Linie 5, Elektrobusse fahren auf der Linie 12.': 'In 2026, construction of line 5 starts and electric buses run on line 12.',
    'Ein Ticket für alles und der Radring Innenstadt kommen.': 'One ticket for everything and the inner-city bike ring arrive.',
    'Die Mobilitätsstation am Hauptbahnhof verknüpft Tram, Bus und Rad.': 'The mobility hub at Central Station links tram, bus and bike.',
    'Die Linie 5 geht in Betrieb, Anschlüsse werden stadtweit gesichert.': 'Line 5 goes into service, and connections are protected citywide.',
    'Am Ende fährt die Tram alle fünf Minuten und die Busflotte elektrisch.': 'In the end, the tram runs every five minutes and the bus fleet is electric.'
  },
  szene: {
    'Ein Anschluss, der hält: Der Bus wartet, weil die Tram ihre Verspätung meldet': 'A connection that holds: the bus waits because the tram reports its delay',
    'Freie Szene: Anschlusssicherung am Hauptbahnhof': 'Free scene: connection protection at Central Station',
    'Tram 4 meldet sich': 'Tram 4 reports in', '3 Minuten Verspätung': '3 minutes late', 'Leitstelle prüft': 'Control center checks', 'Wer steigt am Hauptbahnhof um?': 'Who changes at Central Station?',
    'Bus 12 wartet': 'Bus 12 waits', 'Abfahrt 3 Minuten später': 'Departs 3 minutes later', 'Umstieg geschafft': 'Connection made', '46 Fahrgäste erreichen den Bus': '46 passengers catch the bus',
    'Ankunft Südhang': 'Arrival at South Hill', 'nur 2 Minuten später als geplant': 'only 2 minutes later than planned', 'Gesicherte Anschlüsse 2026: ': 'Connections protected in 2026: ', 'Wartebefehl': 'Hold order',
    'Verspätung': 'Delay', 'Bus wartet': 'Bus waits', 'Umstieg': 'Transfer', 'Ankunft': 'Arrival',
    'Die Tram 4 meldet drei Minuten Verspätung.': 'Tram 4 reports a three-minute delay.',
    'Die Leitstelle prüft, wer am Hauptbahnhof umsteigen will.': 'The control center checks who wants to change at Central Station.',
    'Der Bus 12 erhält einen Wartebefehl und fährt drei Minuten später.': 'Bus 12 receives a hold order and departs three minutes later.',
    '46 Fahrgäste erreichen ihren Anschluss.': '46 passengers make their connection.',
    'Am Südhang kommen sie nur zwei Minuten später an als geplant.': 'They arrive at South Hill only two minutes later than planned.',
    '2026 hat die Anschlusssicherung 18.400 Anschlüsse gehalten.': 'In 2026, connection protection held 18,400 connections.'
  }
});
