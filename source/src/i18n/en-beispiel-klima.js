/* vizfoo · Englisch: Beispielprojekt Klima und Energie (src/examples/klima.js). Gemeinden und Energieträger heißen in allen Modulen gleich. */
'use strict';
GS.I18N.add('en', {
  'Beispielprojekt Klima und Energie': 'Climate and energy sample project',
  'Eine Region auf dem Weg zum Klimaziel: Erwärmung, Energieflüsse, Maßnahmenkosten und Szenarien': 'A region on its way to its climate target: warming, energy flows, abatement costs and scenarios'
});
GS.I18N.module('en', {
  streifen: {
    'Seit 1992 war jedes Jahr wärmer als das Mittel, die sieben wärmsten Jahre liegen alle ab 2018': 'Every year since 1992 was above average, and the seven warmest years have all come since 2018',
    'Abweichung der Jahresmitteltemperatur vom Mittel 1961 bis 1990 in Grad Celsius, 1961 bis 2026': 'Deviation of the annual mean temperature from the 1961 to 1990 average in degrees Celsius, 1961 to 2026',
    'Wetterstationen der Region, Beispieldaten': 'Regional weather stations, sample data', 'Jahr': 'Year', 'Abweichung in °C': 'Deviation in °C',
    'Jeder Streifen ist ein Jahr, Blau kühler und Rot wärmer als das Mittel 1961 bis 1990; die letzten zehn Jahre lagen im Schnitt 1,6 Grad darüber.': 'Each stripe is a year, blue cooler and red warmer than the 1961 to 1990 average; the last ten years were 1.6 degrees above it on average.'
  },
  sankey: {
    'Wind und Sonne liefern drei Viertel des Stroms, Wärme und Verkehr laufen noch fast nur fossil': 'Wind and solar supply three quarters of power; heat and transport remain almost all fossil',
    'Energieflüsse der Region Nordtal 2026 vom Energieträger über die Nutzungsform zum Verbrauch, in GWh': 'Energy flows in the Nordtal region in 2026 from energy source through form of use to consumption, in GWh',
    'Energiebilanz der Region, Beispieldaten': 'Regional energy balance, sample data', 'Energie in GWh': 'Energy in GWh',
    'Wind': 'Wind', 'Sonne': 'Solar', 'Biomasse': 'Biomass', 'Erdgas': 'Natural gas', 'Erdöl': 'Oil', 'Stromimport': 'Power imports',
    'Strom': 'Electricity', 'Wärme': 'Heat', 'Kraftstoffe': 'Fuels', 'Industrie': 'Industry', 'Haushalte': 'Households', 'Gewerbe': 'Commerce', 'Verkehr': 'Transport', 'Verluste': 'Losses',
    'Energieträger': 'Energy sources', 'Die Region setzt 2026 rund 12.600 GWh Energie ein, 43 % davon aus Wind, Sonne und Biomasse.': 'In 2026, the region uses around 12,600 GWh of energy, 43% of it from wind, solar and biomass.',
    'Nutzungsform': 'Form of use', 'Strom kommt zu 78 % aus Wind und Sonne, Wärme zu 88 % aus Erdgas und Erdöl.': '78% of electricity comes from wind and solar, while 88% of heat comes from natural gas and oil.',
    'Verbrauch': 'Consumption', 'Der Verkehr braucht 3.500 GWh, davon sind nur 300 GWh Strom und der Rest Kraftstoffe.': 'Transport needs 3,500 GWh; only 300 GWh of it is electricity and the rest is fuel.'
  },
  zyklus: {
    'Wind trägt den Winter, Sonne den Sommer: Zusammen liefern sie jeden Monat 330 bis 425 GWh': 'Wind carries the winter and solar the summer: together they deliver 330 to 425 GWh every month',
    'Stromerzeugung aus Wind und Sonne in der Region Nordtal je Monat 2026 in GWh': 'Electricity generation from wind and solar in the Nordtal region per month in 2026, in GWh',
    'Netzbetreiber, Einspeisedaten, Beispieldaten': 'Grid operator, feed-in data, sample data', 'Wind': 'Wind', 'Sonne': 'Solar', 'Wind und Sonne': 'Wind and solar',
    'Jeder Monat liegt auf einem Strahl: Je weiter außen, desto mehr Strom.': 'Each month sits on a spoke: the further out, the more electricity.',
    'Wind liefert im Januar 377 GWh, im Juni und Juli nur je 145 GWh.': 'Wind delivers 377 GWh in January, but only 145 GWh each in June and July.',
    'Sonne liefert im Juli 232 GWh, im Dezember und Januar nur je 40 GWh.': 'Solar delivers 232 GWh in July, but only 40 GWh each in December and January.',
    'Zusammen schwankt der Ertrag nur zwischen 332 GWh im November und 424 GWh im März.': 'Together, output varies only between 332 GWh in November and 424 GWh in March.'
  },
  sunburst: {
    'Verkehr und Gebäude verursachen fast drei Fünftel der Emissionen, Pkw allein ein Fünftel': 'Transport and buildings cause almost three fifths of emissions, and cars alone one fifth',
    'Treibhausgasemissionen der Region Nordtal 2026 nach Sektor, Bereich und Quelle, in Tausend Tonnen CO2-Äquivalent': 'Greenhouse gas emissions of the Nordtal region in 2026 by sector, area and source, in kt of CO2 equivalent',
    'Treibhausgasbilanz der Region, Beispieldaten': 'Regional greenhouse gas inventory, sample data', 'Emissionen 2026': 'Emissions 2026', 'Sektor': 'Sector', 'kt CO2e': 'kt CO2e',
    'Verkehr': 'Transport', 'Straße': 'Road', 'Pkw': 'Cars', 'Lkw und Busse': 'Trucks and buses', 'Sonstiger Verkehr': 'Other transport', 'Bahn, Schiff, Flug': 'Rail, ship, air',
    'Gebäude': 'Buildings', 'Haushalte': 'Households', 'Gasheizungen': 'Gas heating', 'Ölheizungen': 'Oil heating', 'Gewerbe': 'Commerce', 'Hallen und Büros': 'Halls and offices',
    'Industrie': 'Industry', 'Energie': 'Energy', 'Prozesswärme': 'Process heat', 'Prozesse': 'Processes', 'Zement': 'Cement', 'Chemie': 'Chemicals',
    'Landwirtschaft': 'Agriculture', 'Tierhaltung': 'Livestock', 'Rinder': 'Cattle', 'Böden': 'Soils', 'Düngung': 'Fertilizer',
    'Energiewirtschaft': 'Energy sector', 'Strom': 'Electricity', 'Gaskraftwerk': 'Gas power plant', 'Abfall': 'Waste', 'Deponien': 'Landfills', 'Altdeponien': 'Old landfills', 'Abwasser': 'Wastewater', 'Kläranlagen': 'Treatment plants',
    'Die Region stößt 2026 insgesamt 2.600 kt Treibhausgase aus.': 'In 2026, the region emits a total of 2,600 kt of greenhouse gases.',
    'Sektoren': 'Sectors', 'Verkehr verursacht 34 %, Gebäude 25 %, zusammen 59 %.': 'Transport causes 34% and buildings 25%, together 59%.',
    'Im Verkehr dominiert die Straße mit 830 kt, in den Gebäuden die Haushalte mit 470 kt.': 'Road dominates transport with 830 kt, and households dominate buildings with 470 kt.',
    'Quellen': 'Sources', 'Größte einzelne Quelle sind die Pkw mit 520 kt, ein Fünftel aller Emissionen.': 'The largest single source is cars with 520 kt, one fifth of all emissions.'
  },
  kalender: {
    'Zehn Tage Dunkelflaute im Januar: Wind und Sonne decken weniger als ein Fünftel des Stroms': 'Ten days with little wind and sun in January: wind and solar cover less than a fifth of electricity',
    'Anteil von Wind und Sonne am Stromverbrauch der Region Nordtal je Tag in %, Oktober 2025 bis März 2026': 'Share of wind and solar in electricity consumption in the Nordtal region per day in %, October 2025 to March 2026',
    'Netzbetreiber, Einspeise- und Lastdaten, Beispieldaten': 'Grid operator, feed-in and load data, sample data', 'Anteil in %': 'Share in %',
    'Jedes Feld ist ein Tag: Je dunkler, desto größer der Anteil von Wind und Sonne.': 'Each cell is a day: the darker, the larger the share of wind and solar.',
    'Im Oktober decken Wind und Sonne im Mittel 93 % des Verbrauchs.': 'In October, wind and solar cover 93% of consumption on average.',
    'Im November liegen elf Tage bei 100 % oder mehr.': 'In November, eleven days reach 100% or more.',
    'Der Dezember ist mit im Mittel 58 % der schwächste Monat.': 'December is the weakest month with an average of 58%.',
    'Vom 13. bis 22. Januar herrscht Dunkelflaute: Nur 9 bis 16 % kommen aus Wind und Sonne.': 'From January 13 to 22, there is little wind and sun: only 9 to 16% comes from wind and solar.',
    'Der Februar ist mit im Mittel 97 % der stärkste Monat.': 'February is the strongest month with an average of 97%.',
    'Über das Halbjahr decken Wind und Sonne an 51 von 182 Tagen den ganzen Verbrauch.': 'Over the half year, wind and solar cover all consumption on 51 of 182 days.'
  },
  kostenkurve: {
    'Zehn Maßnahmen unter 100 Euro je Tonne mindern 1.290 kt im Jahr, fast die Hälfte von heute': 'Ten measures below EUR 100 per tonne cut 1,290 kt a year, almost half of today’s emissions',
    'Maßnahmen nach Kosten in Euro je Tonne CO2-Äquivalent, Breite nach Minderung 2035 in Tausend Tonnen je Jahr': 'Measures by cost in EUR per tonne of CO2 equivalent, width by abatement in 2035 in thousand tonnes per year',
    'Klimaschutzkonzept der Region, Beispieldaten': 'Regional climate action plan, sample data',
    'Minderung in kt je Jahr, kumuliert': 'Abatement in kt per year, cumulative', 'Euro je Tonne': 'EUR per tonne', 'Minderung in kt': 'Abatement in kt',
    'Effizienz in der Industrie': 'Industrial efficiency', 'LED und Gebäudetechnik': 'LED and building systems', 'Wärmepumpen im Neubau': 'Heat pumps in new builds', 'Photovoltaik auf Dächern': 'Rooftop solar',
    'Repowering der Windparks': 'Wind farm repowering', 'Fernwärme aus Abwärme': 'District heat from waste heat', 'Moore wiedervernässen': 'Rewetting peatlands', 'Elektrobusse': 'Electric buses',
    'Wärmepumpen im Bestand': 'Heat pumps in existing homes', 'Elektroautos und Ladenetz': 'Electric cars and charging', 'Elektro-Lkw': 'Electric trucks', 'Altbausanierung': 'Retrofitting old buildings', 'Wasserstoff im Zementwerk': 'Hydrogen at the cement plant',
    'Jeder Block ist eine Maßnahme: Die Breite zeigt die Minderung, die Höhe die Kosten je Tonne.': 'Each block is a measure: the width shows the abatement, the height the cost per tonne.',
    'Als Schwelle gelten 100 Euro je Tonne CO2-Äquivalent.': 'The threshold is EUR 100 per tonne of CO2 equivalent.',
    'Zehn Maßnahmen liegen darunter und mindern zusammen 1.290 kt im Jahr.': 'Ten measures fall below it and together cut 1,290 kt a year.',
    'Drei Maßnahmen sparen sogar Geld, die teuerste kostet 260 Euro je Tonne.': 'Three measures even save money, while the most expensive costs EUR 260 per tonne.'
  },
  hebelrampe: {
    'Bis 2035 mindern fünf Hebel 2.190 kt im Jahr, zum Ziel fehlen noch 190 kt': 'By 2035, five levers cut 2,190 kt a year, still 190 kt short of the target',
    'Minderung gegenüber 2020 je Hebel in Tausend Tonnen CO2-Äquivalent je Jahr, Ziel minus 70 %': 'Abatement compared with 2020 per lever in thousand tonnes of CO2 equivalent per year, target minus 70%',
    'Klimaschutzkonzept der Region, Beispieldaten': 'Regional climate action plan, sample data',
    'Wärmewende': 'Heat transition', 'Elektrischer Verkehr': 'Electric transport', 'Wind und Sonne': 'Wind and solar', 'Effiziente Industrie': 'Efficient industry', 'Landwirtschaft und Moore': 'Agriculture and peatlands',
    'Die Säulen zeigen, wie viel jeder Hebel gegenüber 2020 mindert; die Linie markiert das Ziel von 2.380 kt.': 'The columns show how much each lever cuts compared with 2020; the line marks the target of 2,380 kt.',
    '2026 sind 800 kt erreicht, am meisten durch Wind und Sonne.': 'By 2026, 800 kt have been achieved, most of it through wind and solar.',
    '2029 sind es 1.285 kt, die Wärmewende holt auf.': 'In 2029, it is 1,285 kt, and the heat transition is catching up.',
    '2032 mindert die Wärmewende mit 520 kt am meisten.': 'In 2032, the heat transition cuts the most with 520 kt.',
    '2035 sind es 2.190 kt, 190 kt fehlen; Wärme und Verkehr tragen 57 % der Minderung.': 'In 2035, it is 2,190 kt and 190 kt are missing; heat and transport deliver 57% of the abatement.'
  },
  faecher: {
    'Selbst bei verzögertem Umbau halbieren sich die Emissionen bis 2035 gegenüber 2020': 'Even with a delayed transition, emissions halve by 2035 compared with 2020',
    'Treibhausgasemissionen der Region Nordtal in Tausend Tonnen CO2-Äquivalent, Ist bis 2026 und Szenarien bis 2035': 'Greenhouse gas emissions of the Nordtal region in kt of CO2 equivalent, actuals to 2026 and scenarios to 2035',
    'Treibhausgasbilanz und Szenariorechnung, Beispieldaten': 'Greenhouse gas inventory and scenario modeling, sample data',
    'Szenarien': 'Scenarios', 'Verzögert': 'Delayed', 'Beschleunigt': 'Accelerated',
    'Seit 2005 sind die Emissionen von 4.100 auf 2.600 kt gesunken, seit 2020 um fast ein Viertel.': 'Since 2005, emissions have fallen from 4,100 to 2,600 kt, by almost a quarter since 2020.',
    'Im Basisszenario sinken sie bis 2035 auf 1.210 kt, 64 % weniger als 2020.': 'In the base scenario, they fall to 1,210 kt by 2035, 64% less than in 2020.',
    'Verzögert sind es 2035 noch 1.640 kt, beschleunigt nur 950 kt.': 'If delayed, 1,640 kt remain in 2035; if accelerated, only 950 kt.'
  },
  horizont: {
    'Drei von acht Gemeinden erzeugen mehr Strom aus Wind und Sonne, als sie verbrauchen': 'Three of eight municipalities generate more electricity from wind and solar than they consume',
    'Wind- und Solarstrom in % des Verbrauchs je Gemeinde, gleitender Jahreswert, April 2018 bis Dezember 2026': 'Wind and solar power in % of consumption per municipality, rolling annual value, April 2018 to December 2026',
    'Netzbetreiber, Marktstammdaten, Beispieldaten': 'Grid operator, plant register, sample data',
    'Hagenmoor': 'Hagenmoor', 'Kiefernstedt': 'Kiefernstedt', 'Erlenweiler': 'Erlenweiler', 'Weidenbühl': 'Weidenbühl', 'Brunnhaupten': 'Brunnhaupten', 'Schwanenfurt': 'Schwanenfurt', 'Ludwigsrode': 'Ludwigsrode', 'Talstadt': 'Talstadt',
    'Jedes Band ist eine Gemeinde: Je dunkler, desto mehr eigener Strom aus Wind und Sonne; eine Stufe entspricht 80 %.': 'Each band is a municipality: the darker, the more of its own wind and solar power; one level equals 80%.',
    'Hagenmoor erzeugt seit August 2018 mehr, als es verbraucht, heute 239 %.': 'Since August 2018, Hagenmoor has generated more than it consumes, now 239%.',
    'Mit neuen Windrädern springt Kiefernstedt 2023 über 100 %, heute 164 %.': 'With new wind turbines, Kiefernstedt jumps above 100% in 2023, now 164%.',
    'Ein Solarpark hebt Erlenweiler Anfang 2022 über 100 %, heute 114 %.': 'A solar park lifts Erlenweiler above 100% in early 2022, now 114%.',
    'Weidenbühl wächst stetig von 27 auf 84 %.': 'Weidenbühl grows steadily from 27 to 84%.',
    'Brunnhaupten deckt heute gut die Hälfte seines Verbrauchs.': 'Brunnhaupten now covers just over half of its consumption.',
    'Schwanenfurt kommt auf ein Drittel.': 'Schwanenfurt reaches one third.',
    'Ludwigsrode liegt bei 22 %.': 'Ludwigsrode is at 22%.',
    'Die Kreisstadt Talstadt erzeugt erst 16 % ihres Verbrauchs selbst.': 'The district town of Talstadt generates only 16% of its consumption itself.'
  },
  lagebild: {
    'Lagebild Klima: Es wird wärmer, die Emissionen sinken, Wärme und Verkehr hängen noch an Öl und Gas': 'Climate situation report: it is getting warmer and emissions are falling, but heat and transport still rely on oil and gas',
    'Drei Blickwinkel auf den Weg der Region Nordtal zum Klimaziel': 'Three perspectives on the Nordtal region’s path to its climate target',
    'Wetterstationen, Treibhausgasbilanz, Energiebilanz; Beispieldaten': 'Weather stations, greenhouse gas inventory, energy balance; sample data',
    'Erwärmung seit 1961 in °C': 'Warming since 1961 in °C', 'Emissionen und Szenarien in kt': 'Emissions and scenarios in kt', 'Energieflüsse 2026 in GWh': 'Energy flows 2026 in GWh',
    'Das Lagebild verbindet Erwärmung, Emissionen und Energieflüsse der Region.': 'The situation report combines warming, emissions and energy flows in the region.',
    'Erwärmung': 'Warming', 'Die Region ist seit den 1960er-Jahren um rund 1,8 Grad wärmer geworden.': 'The region has warmed by around 1.8 degrees since the 1960s.',
    'Emissionen': 'Emissions', 'Die Emissionen sinken, im Basisszenario bis 2035 auf 1.210 kt.': 'Emissions are falling, to 1,210 kt by 2035 in the base scenario.',
    'Energieflüsse': 'Energy flows', 'Strom kommt schon zu 78 % aus Wind und Sonne, Wärme und Verkehr noch überwiegend aus Öl und Gas.': '78% of electricity already comes from wind and solar, while heat and transport still mainly use oil and gas.'
  }
});
