# vizfoo: Erweiterungsliste für tiefere Datenvisualisierung

*In English: this German file records which visualizations the core covers, which gaps were found and which modules each extension added; section 4 lists ideas for further forms. Some of them have been built since: `paarvergleich`, `risikowanderung`, `sensitivitaet` and the streamgraph `themenfluss`, and the swimlane process `bahnen` already draws decisions with yes and no paths. The calendar plan with a capacity band per team is still open and makes a good contribution (see [CONTRIBUTING.md](CONTRIBUTING.md#your-first-form-in-30-minutes)).*

Stand November 2026. Diese Liste hält fest, welche Darstellungen der Kern bisher abdeckt, wo Lücken für eine ausgefeiltere Visualisierung von Datenformationen liegen und welche Vorlagen dafür ergänzt wurden. Da der Kern markenfrei ist, gelten alle Ergänzungen zugleich für die neutrale Edition (`editions/neutral`, Ausgabe `dist/vizfoo.html`) und für jede weitere Edition. Beide Editionen bauen aus denselben Quellen; nur Farben, Schriften, Symbole und Logo unterscheiden sich.

## 1 Bestand vor der Erweiterung (139 Module)

| Gruppe | Module | Schwerpunkt bisher |
|---|---|---|
| Zahlen und Verläufe | 11 | Linie, Säulen, Flächen, Streifen, Kalender, Kennzahlkachel, Sparklines, Vielfache, Log-Skala |
| Vergleiche und Rangfolgen | 14 | Balken, Rangliste, Hantel, Neigung, Bullet, Plan-Ist, Spinne, Reifegrad, Benchmark, Wertkurve |
| Anteile und Zusammensetzung | 14 | Treemap, Marimekko, Sankey, Sunburst, Waffel, Wasserfall, Venn, Isotype, Ringe |
| Verteilungen und Zusammenhänge | 15 | Histogramm, Boxplot, Kammlinien, Streuung, Heatmap, Korrelation, Pareto, Regelkarte, Tornado |
| Strukturen und Architekturen | 18 | C4, Datenfluss, Netzzonen, Hierarchie, Nabe, Abhängigkeit, DSM, Lieferkette, Fähigkeiten |
| Abläufe und Erklärungen | 16 | Prinzipbild, Bahnen, Sequenz, Zustandsautomat, Trichter, Kundenreise, Eisberg |
| Pläne und Projekte | 14 | Roadmap, Phasen, Netzplan, Earned Value, MTA, OKR, Horizonte, Migrationswellen |
| Risiko und Kontrolle | 8 | Heatmap 5×5, Bowtie, Ereignisbaum, ATT&CK, Risikoappetit, Statusliste |
| Entscheiden und Priorisieren | 14 | Matrizen, Optionen mit Harvey Balls, Entscheidungsbaum, Business Case, RACI, TIME |
| Strategie und Argumentation | 13 | Pyramide, SCQA, SWOT, PESTEL, Strategiehaus, Werttreiber, Radar |
| Zusammenstellen | 2 | Lagebild, freie Szene |

## 2 Erkannte Lücken

Die Analyse hat die Module gegen den Kanon der Datenvisualisierung (Verlauf, Vergleich, Anteil, Verteilung, Zusammenhang, Netz, Hierarchie, Fluss) und gegen typische Management- und Steuerungsfragen geprüft. Offen waren:

1. **Dichte und Oberfläche zweidimensionaler Daten**: Es gab Streuung und Heatmap auf Rastern, aber keine kontinuierliche Landschaft mit Höhenlinien und keine Dichte-Aggregation vieler Punkte (Waben).
2. **Form einer Verteilung aus Rohwerten**: Boxplot und Kammlinien zeigen Kennwerte, aber nicht die Einzelwerte (Schwarm) oder die geschätzte Dichteform (Violine).
3. **Konzentration und Ungleichheit**: Pareto klassifiziert, misst aber keine Konzentration (Lorenzkurve, Gini).
4. **Mehrdimensionale Vergleiche**: Spinne und Polaritätsprofil decken wenige Dimensionen ab; parallele Koordinaten, Punktmatrix und Streumatrix fehlten.
5. **Kompakte Verläufe vieler Reihen**: Vielfache und Sparklines, aber kein Horizontgraph, kein indexierter Verlauf, kein Stufenverlauf, kein Zyklus im Kreis, keine Differenzfläche, kein Spannenband.
6. **Beziehungsnetze**: Abhängigkeitsgraph und Nabe, aber kein Chord, kein Bogen-Diagramm, kein radialer Baum und keine Netztopologie nach Ebenen.
7. **Hierarchie als Streifen und Kreise**: Treemap und Sunburst, aber kein Icicle und keine Kreispackung; kein einfacher Ring mit Kennzahl (Donut); keine Wanderung zwischen Gruppen über mehrere Zeitpunkte (Alluvial).
8. **Agile Steuerung**: Earned Value und MTA, aber kein Burn-down und kein kumulierter Fluss.
9. **Risiko über die Zeit**: Statusliste zeigt den Stand, nicht den Verlauf (Ampelband) und nicht das Alter offener Punkte.
10. **Bewertung mit Gewichten**: Optionsbewertung mit Harvey Balls, aber keine Nutzwertanalyse mit gewichteten Kriterien; keine Balanced Scorecard; keine Pro-und-Kontra-Waage.
11. **Kompositionsdaten**: keine Darstellung dreier Anteile in einem Dreieck (Ternär).
12. **Zusammenhang mit Modell**: Streuung ohne Trendlinie, Residuen und Bestimmtheitsmaß; keine Zielerreichung als Tacho.

## 3 Neue Vorlagen (35 Module)

Die Topo-Visualisierung ist das Leitmodul der Erweiterung. Alle Module rechnen aus den Rohdaten (Interpolation, Dichteschätzung, Regression, Gini, Normierung) und folgen den Gestaltungsregeln des Kerns: Farbrollen statt Hex-Werte, Farbe nie als einziges Merkmal, Mindestschrift 20 px, rechtwinklige oder gerade Verbinder, keine Schatten.

### Verteilungen und Zusammenhänge (Datei `17b-m-topo.js`)

| Schlüssel | Name | Was neu ist |
|---|---|---|
| `topo` | **Datenlandschaft mit Höhenlinien (Topo)** | Aus verstreuten Messpunkten (x, y, Wert) entsteht per Kernglättung ein Raster, daraus mit Marching Squares gefüllte Höhenstufen und Isolinien. Zwei Modi: Höhe (interpolierter Wert) und Dichte (Summe). Aufbau Höhenstufe für Höhenstufe, dann die Messpunkte mit Namen. Skala mit Stufenwerten. |
| `hexbin` | Punktdichte als Wabenraster | Viele Punkte werden in Sechsecke gezählt; Farbe nach Dichte, Zahl in dichten Waben. |
| `violine` | Verteilungsform je Gruppe (Violine) | Kerndichteschätzung aus Rohwerten, gespiegelt, mit Median und Quartilen innen. |
| `schwarm` | Einzelwerte je Gruppe (Bienenschwarm) | Jeder Wert ein Punkt, kollisionsfrei gestreut, Median als Linie, Hervorhebung eines Falls. |
| `lorenz` | Konzentration (Lorenzkurve mit Gini) | Kumulierte Anteile gegen die Gleichverteilung, Gini-Koeffizient, Aussage „die obersten 20 % tragen x %“. |
| `streumatrix` | Paarweise Zusammenhänge (Streumatrix) | Bis zu vier Merkmale: unten Streudiagramme, oben Korrelationen in Farbe und Zahl. |
| `dreieck` | Drei Anteile im Dreieck (Ternär) | Zusammensetzungen aus drei Teilen auf 100 %, Rasterlinien, Positionen mit Namen. |
| `regression` | Zusammenhang mit Trendlinie und Residuen | Kleinste Quadrate, Geradengleichung, Bestimmtheitsmaß, Residuen als Striche, Band der Streuung. |

### Zahlen und Verläufe, Vergleiche (Datei `10b-m-verlaeufe.js`)

| Schlüssel | Name | Was neu ist |
|---|---|---|
| `horizont` | Viele Verläufe kompakt (Horizontgraph) | Je Reihe ein schmales Band, Werte in drei Farbstufen gefaltet, negative Werte gespiegelt. |
| `zyklus` | Jahreszyklus im Kreis (Radialverlauf) | Monate oder Phasen im Kreis, jede Reihe ein geschlossener Verlauf; Saisonalität auf einen Blick. |
| `differenz` | Zwei Verläufe mit Differenzfläche | Fläche zwischen zwei Linien, positiv und negativ unterschiedlich gefärbt, Schnittpunkte berechnet. |
| `index` | Indexierter Verlauf (Basis 100) | Alle Reihen auf eine Basisperiode normiert; Endwerte als Index und Veränderung. |
| `stufen` | Stufenverlauf (Treppe) | Werte, die bis zur nächsten Änderung gelten (Zinssätze, Schwellen, Bestände). |
| `spanne` | Verlauf mit Spanne und Mittelwert | Band von Minimum bis Maximum, Mittel als Linie, Ist-Wert darüber. |
| `zeitprofil` | Tages- und Wochenprofil | Stunde × Wochentag als Raster mit Farbstufen und Zahlen in dichten Feldern. |
| `tacho` | Zielerreichung als Tacho | Halbkreis mit Bereichen, Zeiger, Zielmarke und Wert; bis zu drei Anzeigen. |
| `parallel` | Mehrere Merkmale je Option (Parallele Koordinaten) | Jede Achse normiert, jede Option ein Linienzug, eine Option hervorgehoben. |
| `punktmatrix` | Werte als Punktmatrix | Zeilen × Kennzahlen, Kreisgröße nach Wert je Spalte, Zahl im Kreis. |
| `radialbalken` | Rangfolge als Radialbalken | Konzentrische Bögen nach Wert, Beschriftung am Anfang, Wert am Ende. |

### Anteile, Abläufe und Pläne (Datei `10c-m-anteile.js`)

| Schlüssel | Name | Was neu ist |
|---|---|---|
| `donut` | Anteile als Ring mit Kennzahl (Donut) | Ring mit Summe oder Kennzahl in der Mitte, Beschriftung außen entzerrt, Halbring möglich. |
| `alluvial` | Wanderung zwischen Gruppen (Alluvial) | Stufen mit gestapelten Gruppen und Bändern zwischen den Stufen, Farbe folgt der Gruppe. |
| `icicle` | Hierarchie als Schichtstreifen (Icicle) | Pfade wie „Bereich / Team / System“ mit Wert, Breite nach Summe, Ebene für Ebene. |
| `kreispackung` | Gruppen als Kreispackung | Kreise in Kreisen, Fläche nach Wert, Gruppen als Ringe. |
| `kreislauf` | Kreislauf in Schritten | Schritte im Kreis mit Pfeilen, Symbol je Schritt, Kern in der Mitte. |
| `burndown` | Burn-down mit Ideallinie und Prognose | Restaufwand je Zeitpunkt, ideale Linie, Prognose aus der Steigung mit erwartetem Ende. |
| `kumuliert` | Kumulierter Fluss der Arbeit (CFD) | Gestapelte Zustände über die Zeit, Durchlaufzeit und Bestand in Arbeit abgelesen. |

### Strukturen, Risiko, Entscheidung und Strategie (Datei `19c-m-vorlagen.js`)

| Schlüssel | Name | Was neu ist |
|---|---|---|
| `topologie` | Netztopologie mit Ebenen | Knoten nach Ebenen (Internet, DMZ, intern, Daten), Symbole, Status, Verbindungen rechtwinklig mit Art. |
| `chord` | Beziehungen im Kreis (Chord) | Mengen zwischen Beteiligten als Bänder zwischen Kreisbögen, Bogenlänge nach Summe. |
| `radialbaum` | Hierarchie im Kreis (Radialbaum) | Baum von der Mitte nach außen, Ebenen als Ringe. |
| `bogen` | Verbindungen als Bögen | Knoten auf einer Linie, Verbindungen als Halbkreise mit Stärke nach Wert. |
| `ampelband` | Statusverlauf je Thema (Ampelband) | Themen × Zeitpunkte mit Status in Form, Farbe und Wort; Verbesserungen und Rückfälle sichtbar. |
| `alterung` | Alter offener Punkte nach Klassen | Gestapelte Altersklassen je Schweregrad, Anteil über der Frist. |
| `nutzwert` | Nutzwertanalyse mit Gewichtung | Kriterien mit Gewicht, Punkte je Option, gewichtete Summe als gestapelter Balken, Rangfolge. |
| `scorecard` | Balanced Scorecard | Vier Perspektiven mit Zielen, Kennzahl, Ist, Soll und Status. |
| `waage` | Pro und Kontra als Waage | Argumente mit Gewicht, Balken neigt sich nach der Summe. |

## 4 Weitere Ideen (nicht umgesetzt)

- Flussdiagramm mit Verzweigungen auf Basis des vorhandenen Graph-Layouts (ELK)
- Streamgraph (gestapelte Flächen um eine Mittelachse)
- Paarweiser Vergleich (Matrix „A besser als B“) als Vorstufe der Nutzwertanalyse
- Kalenderplan mit Kapazitätsband je Team
- Risikowanderung: Risiken mit Pfeil vom Vorquartal zur heutigen Position in der Heatmap
- Sensitivitätsspinne (mehrere Einflussgrößen gegen die Ergebnisgröße)

## 5 Auswirkungen

- `source/build.py`: vier neue Dateien in `KERN` vor `14-szene-frei.js`
- `40-copilot.js`: Zeile „Wahl des Moduls“ ergänzt; die Wissensdatei entsteht automatisch
- `21-app.js`: drei neue Projektvorlagen (Datenlandschaft, Verläufe im Detail, Netz und Beziehungen)
- `02-render.js`: Füllregel `evenodd` für Pfade mit Löchern (Höhenstufen)
- Referenzbilder der Editionen neu angelegt (`npm run test:referenz`, `node tests/testsuite.js --edition <ordner> --referenz`)

## 6 Zweite Erweiterung: Einblicke mit Finesse (15 Module, Stand 189)

Dateien `10d-m-einblicke.js` und `19d-m-einblicke.js`. Jedes Modul bringt eine eigene Auswertung mit, die über das Zeichnen hinausgeht.

| Schlüssel | Gruppe | Darstellung | Auswertung im Modul |
|---|---|---|---|
| `themenfluss` | Zahlen und Verläufe | Themen im Zeitverlauf (Streamgraph) | Mittelachse, größte Themen innen, Beschriftung im breitesten Abschnitt |
| `renditedreieck` | Zahlen und Verläufe | Rendite je Kauf- und Verkaufsjahr | annualisierte Rendite je Zeitraum, kürzeste Haltedauer ohne Verlust |
| `upset` | Anteile | Schnittmengen vieler Gruppen | Mengengrößen aus den Kombinationen, größte Schnittmenge |
| `konversion` | Anteile | Konversionstrichter | Quote je Übergang, Anteil vom Start, größter Verlust |
| `bilanz` | Anteile | Bilanzstruktur | Eigenkapitalquote, Anlagendeckung, Liquidität dritten Grades |
| `quantilpunkte` | Verteilungen | Unsicherheit als Punkte | Quantile aus Normalverteilung oder eigenen Werten, Schwelle auf Klassengrenze |
| `verweildauer` | Verteilungen | Überlebenskurve | Kaplan-Meier, Median, Zahl der Beobachteten |
| `pfadstreuung` | Verteilungen | Verbundene Streuung | Wendepunkte, Richtung, zeitliche Abstufung der Farbe |
| `clustermatrix` | Verteilungen | Cluster-Heatmap | hierarchische Gruppierung von Zeilen und Spalten, Schnitt in Gruppen |
| `kachelkarte` | Strukturen | Kachelkarte | Bundesländer und EU ohne Geodaten, Ranglisten |
| `fischgraete` | Abläufe | Ursache-Wirkungs-Diagramm | Anordnung der Gräten, Hauptursachen |
| `wertstrom` | Abläufe | Wertstrom | Durchlaufzeit, Anteil wertschöpfender Zeit, Engpass |
| `durchlaufzeit` | Pläne | Durchlaufzeiten als Punktwolke | Perzentile als Zusagen, Ausreißer |
| `fehlerbaum` | Risiko | Fehlerbaum | Wahrscheinlichkeiten über UND und ODER, stärkster Treiber |
| `wardley` | Strategie | Wardley-Karte | Reifephasen, Abhängigkeiten, erwartete Entwicklung |

Reserve für später: Kano-Modell, Gewinnschwellen-Diagramm, Prozessvarianten als Häufigkeitsgraph, Unterwasserkurve für Wertverluste.

## 7 Dritte Erweiterung: Forschung und Produktpräsentation (30 Module, Stand 219)

Recherchiert an Spitzenreferenzen: animierte Übergänge nach Heer und Robertson (gestaffelt, Identität bleibt erhalten), Unsicherheit nach Kale, Hullman und Kay (Hypothetical Outcome Plots), Schätzdiagramme nach Ho et al. (Nature Methods 2019), redaktionelle Grafik von NYT, FT und Our World in Data, Produktpräsentation im Stil von Keynotes (eine Aussage je Bild, Formwandel). Jedes Modul rechnet eine eigene Auswertung, schreibt daraus einen Kernsatz und baut sich in drei bis sieben Schritten mit mindestens einem echten Übergang auf. Zufall ist deterministisch (eigener Pseudozufall mit festem Startwert). Gebaut von sechs Agenten in getrennten Worktrees, je Datei unabhängig geprüft (Mathematik nachgerechnet, Randfälle, Bilder in fünf Gestaltungen, Zwischenbilder der Animation).

| Schlüssel | Datei | Darstellung | Auswertung im Modul |
|---|---|---|---|
| `hops` | `10e-m-evidenz.js` | Mögliche Ergebnisse nacheinander | Ziehungen aus Normalverteilungen, Anteil A vor B, Spuren früherer Ziehungen |
| `schaetzplot` | `10e-m-evidenz.js` | Gruppenunterschied mit Schätzintervall (Gardner-Altman) | Bootstrap-Perzentilintervall, Dichte der Differenzen |
| `forest` | `10e-m-evidenz.js` | Forest-Plot | Inverse Varianz, DerSimonian-Laird, I², τ², Raute aus den Quadraten |
| `pfadbuendel` | `10e-m-evidenz.js` | Monte-Carlo-Pfade mit Schwelle | geometrische Brownsche Bewegung, Quantilband, Schwellenwahrscheinlichkeit |
| `kalibrierung` | `10e-m-evidenz.js` | Kalibrierung von Prognosen | Brier-Score mit Murphy-Zerlegung, Über- oder Unterschätzung |
| `roc` | `10f-m-modelle.js` | ROC-Kurve mit Schwelle | AUC, Youden-Punkt, Konfusionsmatrix je Schwelle |
| `abtest` | `10f-m-modelle.js` | A/B-Test | Beta-Posteriors, P(B besser), erwarteter Uplift |
| `haeufigkeiten` | `10f-m-modelle.js` | Natürliche Häufigkeiten | Bayes, positiver Vorhersagewert, Sortieren per Morph |
| `aehnlichkeit` | `10f-m-modelle.js` | Ähnlichkeitskarte (MDS) | klassische MDS, Gruppen mit Hüllen, erklärte Varianz |
| `randverteilung` | `10f-m-modelle.js` | Streuung mit Randverteilungen | Kerndichte je Achse, Korrelation, Mediane |
| `formwandel` | `10g-m-erklaeren.js` | Dieselben Werte in vier Formen | Balken, Waffel, Ring, Kreise mit gleicher Identität |
| `massstab` | `10g-m-erklaeren.js` | Größenordnungen | Zehnerpotenzen, Faktor je Ebene, Zoom über Schritte |
| `zerlegung` | `10g-m-erklaeren.js` | Trend, Saison und Rest | gleitender Durchschnitt, Saisonfiguren, Stärke der Komponenten |
| `pvm` | `10g-m-erklaeren.js` | Preis, Menge und Mix | Effektzerlegung als Fläche und Brücke |
| `skalierung` | `10g-m-erklaeren.js` | Skalierungsgesetz log-log | Potenzfit, Exponent, R², Extrapolation mit Band |
| `leistungskurve` | `10h-m-produkt.js` | Leistung je Energie | gleiche Leistung mit x % weniger Energie, x % mehr Leistung |
| `skurve` | `10h-m-produkt.js` | Verbreitung (S-Kurve) | logistischer Fit, Wendepunkt, Sättigung, Phasen nach Rogers |
| `kano` | `10h-m-produkt.js` | Kano-Modell | Auswertungstabelle, Koeffizienten nach Berger |
| `gewinnschwelle` | `10h-m-produkt.js` | Gewinnschwelle | Schnittpunkt, Sicherheitsabstand, Deckungsbeitrag |
| `sensitivitaet` | `10h-m-produkt.js` | Sensitivitätsspinne | Elastizität im Basispunkt, Rangfolge der Treiber |
| `kohortenschicht` | `10i-m-wachstum.js` | Umsatz nach Kundenjahrgängen | Net Revenue Retention, Anteil Bestandskunden |
| `wachstumsbilanz` | `10i-m-wachstum.js` | Wachstumsbilanz | Neu, Ausbau, Rückgang, Abgang, Quick Ratio |
| `blasenzeit` | `10i-m-wachstum.js` | Bewegte Blasen | Zeitregler über Spalte `periode`, Morph je Periode, Spur |
| `unterwasser` | `10i-m-wachstum.js` | Unterwasserkurve | maximaler Drawdown, Erholungsdauer |
| `eventstudie` | `10i-m-wachstum.js` | Ereignisstudie | Marktmodell, kumulierte abnormale Rendite, t-Wert |
| `prozessvarianten` | `19e-m-entscheiden.js` | Prozessvarianten | Graph der direkten Abfolgen, Hauptpfad, Varianten |
| `paarvergleich` | `19e-m-entscheiden.js` | Paarweiser Vergleich (AHP) | Eigenvektor, Konsistenzquote |
| `risikowanderung` | `19e-m-entscheiden.js` | Risikowanderung | Verschiebung, Netto-Trend der Risikowerte |
| `halbkreis` | `19e-m-entscheiden.js` | Sitzverteilung | minimale Gewinnkoalitionen |
| `zinskurve` | `19e-m-entscheiden.js` | Zinsstrukturkurve | Steilheit 10J minus 2J, Inversion, Zeitregler |

Weitere Änderungen: `build.py` (sechs Dateien in `KERN`), `21-app.js` (Projektvorlagen „Evidenz und Unsicherheit“, „Produkt und Wachstum“, „Erklären und Entscheiden“), `40-copilot.js` (die Zeile „Wahl des Moduls“ nennt nur noch Hinweise zu weniger bekannten Schlüsseln, weil die Liste aller Schlüssel ohnehin aus dem Katalog kommt; Anweisung jetzt rund 7.450 Zeichen, in Editionen mit längerem Namen etwas mehr), Referenzbilder der Editionen neu.

Bekannte Feinheiten für später: `massstab` endet bewusst mit einem fast leeren großen Quadrat; `pvm` beginnt die Brückenachse über null (mit Hinweis); `blasenzeit` hat keine Größenlegende; in `wachstumsbilanz` liegen zwei Führungslinien rechts eng beieinander.

## 8 Vierte Erweiterung: Entscheidungsvorlagen und Entscheidungsherleitungen (15 Module, Stand 234)

Dateien `19f-m-entscheiden.js` (Herleitung und Auswahl), `19g-m-abwaegen.js` (Abwägen und Absichern) und `19h-m-beschliessen.js` (Beschließen und Umsetzen). Die Module folgen dem Weg einer Vorlage durch ein Gremium: Frage und Herleitung, Vorauswahl, Vergleich, Bewertung, Absicherung, Empfehlung, Beschluss, Umsetzung. Sie ergänzen die vorhandenen Module `beschluss` (Vorlage auf einer Seite), `optionen` (Harvey Balls), `nutzwert`, `paarvergleich`, `waage`, `businesscase`, `tornado`, `sensitivitaet` und `entscheidungsbaum`, ohne sie zu wiederholen. Wo gerechnet wird, schreibt das Modul das Ergebnis als Kernsatz unter die Grafik. Alle sichtbaren Texte und Datenzellen tragen `bind` und lassen sich direkt in der Grafik bearbeiten.

| Schlüssel | Gruppe | Darstellung | Auswertung im Modul |
|---|---|---|---|
| `herleitung` | Strategie | Herleitung der Empfehlung in Stufen: Frage, Stufen mit Aussage und Beleg, Sammelschiene zur Empfehlung | Schriftgröße und Kartenhöhe nach Zahl der Stufen |
| `optionssteckbrief` | Entscheiden | Optionen als Spalten mit denselben Merkmalen in Worten und Zahlen | empfohlene Spalte gerahmt, Kennzahlzeilen betont |
| `kokriterien` | Entscheiden | Muss-Kriterien je Option mit erfüllt, nicht erfüllt, offen | wer ausscheidet und woran, häufigster Ausschlussgrund |
| `kriteriengewichte` | Entscheiden | Kriterienbaum: Gruppen als Anteile von 100 %, Kriterien mit Gewicht und Messgröße | Umrechnung auf 100 %, Anteil der drei schwersten Kriterien |
| `empfehlung` | Entscheiden | Empfehlung mit Eckwerten, Gründen, Bedingungen und verworfenen Alternativen | keine, reine Argumentationsfolie |
| `annahmen` | Entscheiden | Annahmen mit Belegung und Tragweite als Liste und im Raster 5 × 5 | kritische Annahmen (Schwellen einstellbar), Rangfolge |
| `kipppunkt` | Entscheiden | Spanne, Basiswert und Kipppunkt je Annahme | Puffer in Prozent des Basiswerts, Urteil knapp, beachten, robust |
| `optionsrisiken` | Risiko | Risiken je Option in fünf Stufen mit Farbe, Wort und Balkenzeichen | Risikolast als Summe, Zahl hoher Risiken, geringste Last |
| `kostennutzen` | Entscheiden | Kosten nach links, Nutzen nach rechts je Option über die Laufzeit | Überschuss, Nutzen je Euro Kosten, Amortisationsdauer |
| `robustheit` | Entscheiden | Ergebnis je Option und Szenario mit Abstand zum Besten | Erwartungswert, schlechtester Fall, größtes Bedauern (Minimax-Regret), robuste Wahl |
| `verzug` | Entscheiden | Kosten des Abwartens als Treppe mit Fristen | Mittel je Zeitraum, Stand an jeder Frist |
| `vorbedingungen` | Entscheiden | Voraussetzungen, Entscheidung, Folgeschritte mit rechtwinkligen Sammelschienen | Stand der Voraussetzungen, offene Punkte mit Termin |
| `beschlusspunkte` | Entscheiden | Beschlussantrag in nummerierten Punkten mit Art, Betrag, Verantwortung, Frist | Freigabesumme, Zahl der Beschlüsse, Aufträge, Kenntnisnahmen |
| `mitzeichnung` | Entscheiden | Votum je Stelle mit Auflage und Datum, Stand als Leiste | Zahl je Votum, offene und ablehnende Stellen |
| `folgeplan` | Pläne | Schritte nach dem Beschluss mit Ergebnis, Verantwortung und Zeitachse in Abschnitten | Starts im ersten Abschnitt, Meilensteine, Ende |

Gemeinsame Bausteine für Entscheidungsfolien liegen in `GS.E` (`19f-m-entscheiden.js`): `pille` (Wortmarke wie „Empfehlung“), `kern` und `kernH` (Kernsatz mit Leitfarbenkante), `haken`, `kreuz`, `kopf` (kleine Spaltenüberschrift).

Weitere Änderungen: `build.py` (drei Dateien in `KERN`), `21-app.js` (Projektvorlage „Beschlussvorlage mit Herleitung“ mit allen 15 Modulen in der Reihenfolge einer Vorlage), `40-copilot.js` (sieben Hinweise in der Zeile „Wahl des Moduls“; Anweisung jetzt rund 7.900 Zeichen, die Grenze von 8.000 ist fast erreicht, weitere Module brauchen dort Kürzungen), Referenzbilder der Editionen neu.

Reserve für später: Liste offener Entscheidungen mit Frist und Folge bei Verzug, Entscheidungsprotokoll über mehrere Sitzungen, Stimmungsbild je Option im Gremium.

## 9 Fünfte Erweiterung: Besondere Darstellungsformen (10 Module, Stand 246)

Dateien `10j-m-maerkte.js`, `10k-m-zeitraffer.js`, `17c-m-muster.js`, `19j-m-netze.js` und `19k-m-steuern.js`. Ziel waren zehn Formen, die es im Katalog noch nicht gab, je mit einer eigenen Auswertung von Gewicht. Grundlage der Auswahl war ein Abgleich aller 236 Module gegen gängige Kataloge der Datenvisualisierung (Visual Vocabulary der FT, Graphic Continuum, Kanon aus Statistik, Finanzen, Projektsteuerung und Systemdenken). Jede Form ist in Geometrie und Zweck neu; der Kurztext jedes Moduls nennt die Abgrenzung zu den nächstgelegenen Modulen.

| Schlüssel | Gruppe | Darstellung | Auswertung im Modul | Abgrenzung |
|---|---|---|---|---|
| `kerzen` | Zahlen | Kursverlauf mit Kerzen und gleitenden Durchschnitten (Candlestick), Umsatz darunter | Veränderung, Hoch und Tief, Anteil steigender Perioden, annualisierte Schwankung aus Log-Renditen, Kreuzungen der Durchschnitte (interpoliert), Lage zum langen Durchschnitt, Bollinger-Band | `linie` und `spanne` zeigen einen Wert oder eine Spanne je Zeitpunkt, keine vier Kurswerte |
| `qqplot` | Verteilungen | Abweichung von der Normalverteilung (Q-Q-Diagramm) mit Histogramm zum Vergleich | Blom-Quantile, robuste Bezugslinie, punktweises 95-%-Band exakt aus Ordnungsstatistiken oder simuliert, Schiefe, Wölbung, Jarque-Bera, Ränder jenseits von 2 und 3 σ gegen die Erwartung mit Faktor | `verteilung`, `violine`, `kamm` zeigen Form, nicht den Abgleich mit einer Bezugsverteilung |
| `rangrennen` | Vergleiche | Rangfolge im Zeitraffer (Bar Chart Race), ein Schritt je Zeitpunkt | Rang je Zeitpunkt, Führungswechsel, Auf- und Absteiger, Neueinsteiger, Anteil der ersten drei, jährliche Wachstumsrate des Spitzenreiters | `rangverlauf` zeigt Ränge als ruhende Linien, `blasenzeit` zwei Merkmale |
| `marey` | Abläufe | Durchläufe durch Stationen über die Zeit (Marey-Diagramm) | Durchlaufzeit, Liegezeit je Station mit Engpassregel, Streuung je Teilstrecke, Überholungen mit Ort, Starttakt, Anteil im Soll | `wertstrom` aggregiert, `durchlaufzeit` zeigt nur die Gesamtdauer |
| `rose` | Anteile | Mengen im Kreis nach Monat oder Richtung (Nightingale-Rose), flächentreu gestapelt | Kreisstatistik (mittlere Richtung, Resultantenlänge R) gesamt und je Kategorie, stärkste Sektoren in Folge, Spitze zu Mittel, Erkennung von Monaten und Himmelsrichtungen | `zyklus` zeichnet Linien im Kreis, `radialbalken` eine Rangfolge als Bögen |
| `einflussmatrix` | Strategie | Einflussmatrix mit Rollen der Faktoren (Papiercomputer nach Vester), Übergang von der Matrix ins Rollenfeld | Aktiv- und Passivsumme, Quotient Q und Produkt P, Rollen (aktiv, kritisch, reaktiv, puffernd), Hebel, kritischer Faktor, Indikator; Strahlen gleichen Quotienten und Hyperbeln gleichen Produkts | `dsm` ordnet Abhängigkeiten, `wirkung` zeigt Schleifen, `matrix` frei gesetzte Positionen |
| `netzwerk` | Strukturen | Beziehungsnetz mit Gruppen und Brücken (Netzwerkanalyse), Kraftlayout | Gruppen nach Louvain mit Modularität, Zwischenzentralität nach Brandes, Schnittknoten nach Tarjan, Makler zwischen Gruppen, Dichte, Komponenten | `abhaengigkeit` ist gerichtet und geschichtet (ELK), `chord` und `bogen` zeigen Mengen ohne Analyse |
| `kreiskarte` | Strukturen | Werte je Region als Kreiskartogramm (Dorling), Bundesländer, EU oder frei | flächentreue Kreise an der Lage, Kollisionsauflösung, Anteil der größten drei, normierter Herfindahl-Index, Veränderung zum Vorjahr | `kachelkarte` zeigt gleich große Kacheln, `kreispackung` Hierarchie ohne Lage |
| `fieberkurve` | Pläne | Pufferverbrauch gegen Fortschritt (Fieberkurve der kritischen Kette) | Zone je Projekt, Verbrauchsrate gesamt und zuletzt, Richtung, Prognose bei 100 % Fortschritt, Verzug oder Reserve in Tagen | `mta`, `burndown`, `earnedvalue` steuern nach Terminen und Kosten, nicht nach Puffer |
| `morphkasten` | Entscheiden | Lösungsraum im morphologischen Kasten (nach Zwicky), Konzepte als rechtwinklige Pfade | Größe des Lösungsraums, Konsens und Unterschiede, ungenutzte Ausprägungen, eigene Wahl je Konzept, Übereinstimmung je Paar, Empfehlung | `optionssteckbrief` und `nutzwert` vergleichen fertige Optionen, nicht ihren Aufbau aus Ausprägungen |

Arbeitsweise: fünf Agenten in getrennten Worktrees (je zwei Module, eigene Datei), gemeinsame Arbeitsanweisung mit Qualitätsmaßstab. Jedes Modul rechnet seine Beispielzahlen in einem unabhängigen Skript nach, baut sich in mindestens drei Schritten mit einem echten Übergang auf (`zv`), ist in allen acht Gestaltungen und auf Englisch geprüft und hält die PowerPoint-Klickfolge ein. Kraftlayouts (`netzwerk`, `kreiskarte`) laufen mit d3-force über einen eigenen Pseudozufall und eine feste Zahl von Schritten, also bei jedem Aufbau gleich.

Verworfene Kandidaten wegen Nähe zu vorhandenen Modulen: Verlustüberschreitungskurve (schon `verlust`), Zeitspirale (Zweck wie `zyklus`), Mosaikdiagramm (Geometrie wie `mekko`), empirische Verteilungsfunktion (Form wie `verweildauer`), Kräftefeld nach Lewin (Zweck wie `waage`), Football-Field-Bewertung (Form wie `tornado` und `konfidenz`).

Weitere Änderungen: `build.py` (fünf Dateien in `KERN`), `21-app.js` (Projektvorlage „Besondere Darstellungsformen“ mit allen zehn Modulen), `40-copilot.js` (Hinweise zu den neuen Schlüsseln, ältere Hinweise gekürzt, beide Anweisungen unter 7.900 Zeichen), `tests/teil-m1.js`, `teil-m3.js`, `teil-m5.js` (neue Dateien in den Sprachprüfungen), Referenzbilder neu.

## 10 Sechste Erweiterung: Karten, Größen und Zeit (10 Module, Stand 256)

Dateien `10l-m-karten.js` (Orte, Regionen, Größen und Formen) und `10m-m-zeit.js` (Zeit verdichtet und erzählt). Die Module übernehmen Darstellungsformen redaktioneller Infografik: eine Aussage je Grafik, Orte an ihrer echten Lage, Mengen neben Bekanntem, Zeiträume in einem vertrauten Maß. Jedes Modul rechnet seine Kernaussage selbst aus und schreibt sie als Satz neben oder unter die Grafik. Vor dem Bau wurden alle 236 vorhandenen Module und die zehn Module aus Abschnitt 9 auf Überschneidungen geprüft. Abgegrenzt sind die Module so:

- `stroeme` ist keine `sankey`-, `chord`- oder `alluvial`-Form, weil die Orte an ihrer geografischen Lage stehen.
- `entfernung` misst auf der Kugel, `standorte` und `kachelkarte` ordnen nur schematisch an.
- `bivariat` mischt zwei Merkmale zu neun Klassen, `kachelkarte` zeigt ein Merkmal.
- `hoehenvergleich` und `fuellform` vergleichen mit bekannten Größen und Formen, `isotype` und `waffel` zählen Symbole.
- `prognosen` wertet viele alte Prognosen gegen das Ist aus. `faecher` zeigt eine Prognose mit Szenarien, `kalibrierung` Wahrscheinlichkeiten.
- `takt` und `eintag` übersetzen Mengen und Zeiträume in Zeitmaße, `massstab` zeigt Zehnerpotenzen.
- `tagesuhr` zeigt den 24-Stunden-Kreis mit Lücken, `zyklus` Werte im Jahreskreis.
- `blasenleiste` zeigt Einzelereignisse nach Größe, `ereignisse` Ereignisse auf einer Kurve, `blasenzeit` bewegte Blasen in zwei Achsen.

Abgleich mit den zehn Modulen aus Abschnitt 9, am Code und in einem Probe-Zusammenbau beider Zweige vor der Zusammenführung: `kreiskarte` zeigt einen Wert je Region als Kreisfläche, `bivariat` zwei Werte als Farbklassen. `netzwerk` ist ein ungerichtetes Beziehungsnetz ohne Geografie, `stroeme` zeigt gerichtete Mengen zwischen echten Orten. `rose` fasst Mengen je Monat oder Richtung zu Sektoren zusammen, `tagesuhr` zeigt Zeitspannen und Lücken, `entfernung` einzelne Orte mit genauer Richtung und Entfernung. `marey` zeigt Durchläufe durch Stationen, `tagesuhr` die Besetzung über den Tag. `kerzen` und `fieberkurve` zeigen Kurs und Pufferverbrauch, `prognosen` alte Prognosen gegen das Ist. `rangrennen` vergleicht Rangfolgen, `blasenleiste` Einzelereignisse nach Datum und Größe. Im Probe-Zusammenbau sind alle 256 Schlüssel eindeutig, kein deutscher oder englischer Modulname kommt doppelt vor, alle 2.048 Darstellungen sind in allen Gestaltungen aufbaubar, ohne Überläufe, und die p&c-Anweisung bleibt mit beiden Zehnergruppen unter der Grenze (DE 7.850, EN 7.822 Zeichen). Eine automatische Ähnlichkeitssuche über Datenspalten, Felder und Beschreibung findet nur Paare mit gleicher Datenform und anderer Darstellung, etwa `stroeme` und `sankey` (beide von, nach, Wert). Mit allen zwanzig Modulen und der Korrektur an `marey` (Beispielzeiten als Text) bestehen im Probe-Zusammenbau alle 50 Prüfungen.

| Schlüssel | Gruppe | Darstellung | Auswertung im Modul |
|---|---|---|---|
| `stroeme` | Anteile | gebogene Pfeile zwischen Orten auf einem Gradnetz, Breite nach Menge; eingebaute Ortstabelle (Bundesländer, Staaten, Städte) oder eigene Koordinaten | Zufluss, Abfluss und Saldo je Ort, gegenläufige Ströme getrennt oder verrechnet, Anteil der größten Ströme; Bögen weichen einander aus, kleine Ströme liegen oben |
| `entfernung` | Verteilungen | Orte in Ringen nach Entfernung und Himmelsrichtung um einen Mittelpunkt, Liste nach Entfernung | Großkreisentfernung und Richtung aus Ortsnamen oder Koordinaten, Mindest- oder Höchstabstand als Zone, Orte auf der falschen Seite gezählt |
| `bivariat` | Verteilungen | Kachelkarte mit neun Mischfarben aus zwei Merkmalen, beide Werte als Zahl auf jeder Kachel | Terzile oder eigene Grenzen, Zahl der Regionen je Klasse, Rangzusammenhang (Spearman), auffällige Ecken |
| `hoehenvergleich` | Vergleiche | Silhouetten auf gemeinsamer Grundlinie neben bekannten Bauwerken und Tiefen | Umrechnung von Mengen in Meter (Papier, Münzen), Auswahl passender Vergleiche, Faktor „so hoch wie 2,2 Fernsehtürme“ |
| `fuellform` | Anteile | bekannte Form (Münze, Glas, Akku, Schild, Server, Datenbank) füllt sich von unten | Zusammensetzung in Schichten nach Anteil oder Füllstand mehrerer Formen mit Zielmarke und Warnschwelle |
| `prognosen` | Zahlen | Ist als kräftige Linie, Prognosen der Jahrgänge setzen daran an (Igeldiagramm), Zukunft schattiert | Fehler je Vorlauf als Balken, Anteil zu hoch und zu niedrig, mittlere Abweichung absolut oder in Prozent |
| `takt` | Zahlen | gleiches Zeitfenster je Zeile, ein Strich je Ereignis, dichte Folgen als Fläche mit Zahl | Abstand als Satz („alle 3 Sekunden“), passendes Fenster automatisch, bei seltenen Ereignissen Wahrscheinlichkeit für mindestens eines je Fenster |
| `eintag` | Vergleiche | lange Zeiträume als ein Tag oder ein Jahr mit Uhrzeit je Ereignis, Nacht schattiert | Lupe auf die gedrängten letzten Stunden oder Monate, Maßstab „eine Stunde entspricht …“ |
| `tagesuhr` | Pläne | 24-Stunden-Zifferblatt mit einer Bahn je Schicht, Abdeckung außen, Ereignisse nach Uhrzeit | Dienste über Mitternacht und aus anderen Zeitzonen umgerechnet, abgedeckte Stunden, Lücken, Ereignisse in Lücken |
| `blasenleiste` | Verteilungen | flächentreue Kreise am Datum, die einander ausweichen, wahlweise in Bahnen je Gruppe | größte Ereignisse benannt, aufsummierte Menge als Stufenband, Anteil der größten an der Summe |

Alle Module haben Animationspläne mit einem Gedanken je Schritt, englische Texte (`i18n/en-10l-m-karten.js`, `i18n/en-10m-m-zeit.js`) und wurden in Standard- und Variantenbelegungen, im hellen und dunklen Thema und auf Englisch ohne Überlauf geprüft. Eine Farbe ist nie das einzige Merkmal: Werte stehen als Zahl, Linien unterscheiden sich durch Strichart, Bahnen durch Nummern.

Weitere Änderungen: `build.py` (zwei Dateien in `KERN`), `21-app.js` (Projektvorlage „Karten, Größen und Zeit“ mit allen zehn Modulen), `40-copilot.js` (Hinweise für `prognosen`, `takt` und `eintag`, acht Hinweise zu selbsterklärenden Schlüsseln gestrichen, sechs statt zehn Symbolbeispiele; Anweisung jetzt 7.745 Zeichen auf Deutsch und 7.717 auf Englisch, mit den zehn Schlüsseln aus Abschnitt 9 rund 100 mehr).

Reserve für später: Kartogramm mit flächentreuen Regionen, Wegstrecke als Linie mit Höhenprofil, Lebenszeit in Wochen als Raster.

## 11 Siebte Erweiterung: Länder und Kontinente (6 Module, Stand 262)

Datei `10n-m-laender.js` mit dem Kartenkern `09-geo.js` und den erzeugten Geodaten `09b-geo-daten.js`. Ziel waren echte Karten für Verhältnisse, Mengen, Anteile und Verläufe, die für jedes Gebiet gelten: Welt, sieben Kontinente, 20 Teilregionen nach der Gliederung der Vereinten Nationen, acht Ländergruppen und 236 Länder und Gebiete, bei einem einzelnen Land mit seinen Regionen (zusammen 3.328). Das Feld „Gebiet“ wählt den Ausschnitt, „Länder eintragen“ im Reiter „Daten“ schreibt die passenden Namen in die Tabelle.

| Schlüssel | Gruppe | Zeigt | Berechnung und Besonderheit | Abgrenzung |
|---|---|---|---|---|
| `flaechenkarte` | Verteilungen | Verhältniswerte als eingefärbte Karte | Klassen nach gleicher Zahl, gleichen Abständen oder eigenen Grenzen, auch zweiseitig um einen Mittelwert; Umrechnung je 1.000 Einwohner oder je km²; Verteilung auf die Klassen; Zeitregler | `kachelkarte` und `bivariat` zeigen gleich große Kacheln ohne Grenzen |
| `mengenkarte` | Vergleiche | Mengen als flächentreue Kreise am Ort | Anteil der größten an der Summe, Veränderung zum Vorjahr, Zeitregler | `kreiskarte` ordnet Kreise ohne Karte an und kennt nur Bundesländer und EU |
| `anteilkarte` | Anteile | Zusammensetzung je Land als Ring | Ringgröße nach Summe, Ringe weichen einander aus, dieselben Anteile als Balken | `donut` und `vielfache` ohne Ort |
| `verlaufkarte` | Zahlen | Liniendiagramme links und rechts, mit ihrem Land verbunden | Veränderung vom ersten zum letzten Zeitpunkt als Farbe der Karte, eigene oder gemeinsame Skala | `sparktabelle` und `vielfache` ohne Ort |
| `umrisse` | Vergleiche | Umrisse im gleichen Maßstab, darunter Verhältniswerte | größter gemeinsamer Maßstab, wahlweise Europa und Asien am Ural getrennt | `hoehenvergleich` vergleicht Höhen |
| `landprofil` | Zahlen | ein Land mit Globus, Steckbrief, Regionen und Rangliste | Einwohner, Fläche und Wirtschaftsleistung aus den eingebauten Daten | `optionssteckbrief` beschreibt Entscheidungsoptionen |

**Geodaten.** `tools/geodaten.js` erzeugt `09b-geo-daten.js` aus zwei gemeinfreien Dateien von Natural Earth: den Ländern in der Grenzfassung für Deutschland (`ne_10m_admin_0_countries_deu`) und den Regionen (`ne_10m_admin_1_states_provinces`). Regionen gehören zu dem Land, in dem sie laut Länderdatei liegen; so gehört die Krim auch auf der Ebene der Regionen zur Ukraine. Kosovo, Taiwan, Palästina und Westsahara sind eigene Flächen, Nordzypern gehört zu Zypern, Somaliland zu Somalia. Die Golanhöhen sind in der Länderdatei keinem Land zugeordnet und erscheinen neutral. Feine Einteilungen sind zu üblichen Regionen zusammengefasst (Frankreich, Italien, Spanien, Vereinigtes Königreich und neun weitere). Alle Grenzen bilden eine gemeinsame Topologie, Nachbarn passen deshalb ohne Lücken aneinander, und `GS.GEO.umriss` verschmilzt Länder zu einem Umriss, indem gemeinsame Grenzlinien entfallen.

**Grenzen der Daten.** Einwohner und Wirtschaftsleistung stammen überwiegend von 2019. Einzelne Länder haben in der Quelle eine ältere Einteilung, etwa Kenia mit acht Provinzen statt 47 Countys oder Norwegen vor der Reform von 2020. Kürzel, die die Quelle je Land mehrfach vergibt, entfallen.

**Projektionen.** Alle Karten sind flächentreu: Equal Earth für die Welt (Mittelmeridian 11° Ost, damit kein Land zerschnitten wird), sonst Lamberts azimutale Projektion um die Mitte des Ausschnitts. Abgelegene Landesteile wie Alaska oder die französischen Überseegebiete stehen in Nebenkarten.

Weitere Änderungen: `build.py` (drei Dateien in `KERN`), `21-app.js` (Projektvorlage „Länder und Kontinente“), `22-inspektor.js` (Textfeld mit Vorschlägen über `vorschlag`, Knopf „Länder eintragen“ über `daten.orte`, Dezimalkomma beim Einfügen einer einzelnen Spalte), `30-export.js` (Eckenradius in PowerPoint in Zoll statt als Verhältnis), `41-ki.js` (Katalog ohne Leerzeichen um das Gleichheitszeichen), `40-copilot.js` (acht Hinweise zu selbsterklärenden Schlüsseln gestrichen, zwei ergänzt), `tests/teil-karten.js` (Orte gegen unabhängige Koordinaten, Gebiete, Formate, Designs, schwierige Daten, Bedienung, Empfängerfassung, Englisch; mit `--alles` jedes Gebiet in jeder Form).

Reserve für später: aktuelle Einteilungen für Länder mit Reformen seit 2013, Einwohner je Region, Ströme zwischen Orten (`stroeme`) auf der Karte mit Grenzen.

## 12 Achte Erweiterung: Betrieb und Nachhaltigkeit (30 Module, Stand 292)

Zwei neue Gruppen für Berufsfelder, deren Berichte regelmäßig wiederkehren: `betrieb` (Betrieb und Lieferkette, Datei `19n-m-betrieb.js`) und `nachhaltigkeit` (Nachhaltigkeit und Energie, Datei `19o-m-nachhaltigkeit.js`), gemeinsame Bausteine in `19l-m-felder.js` (`GS.TF`). Jede Form rechnet die Aussage aus, die man sonst selbst ermitteln müsste, und nennt sie im Kernsatz.

### Betrieb und Lieferkette

| Schlüssel | Zeigt | Berechnung und Besonderheit | Abgrenzung |
|---|---|---|---|
| `anlageneffektivitaet` | Zeit einer Anlage in Stufen bis zu den guten Teilen | OEE aus Verfügbarkeit, Leistung und Qualität auf die geplante Belegungszeit, größter Verlust und OEE ohne ihn; TEEP mit Kalenderzeit | `wasserfall` ohne Stufenquoten |
| `taktabstimmung` | Arbeitsinhalt je Platz gegen den Kundentakt | Engpass, Austaktungsgrad, nötige Plätze, Plantakt mit Reserve | `kapazitaet` zeigt Zeiträume |
| `prozessfaehigkeit` | Messwerte gegen Toleranzgrenzen | Pp und Ppk aus Einzelwerten, Cp und Cpk nur mit Stichproben, einseitige Toleranz, erwarteter Anteil außerhalb | `verteilung` ohne Toleranz, `kontrollkarte` über die Zeit |
| `bestandsverlauf` | Lagerbestand mit Bestellpunkt und Lieferzeit | Fehlmenge, gedeckter Bedarf, nötiger Bestellpunkt, Sicherheitsbestand aus dem Servicegrad | `flaeche` ohne Bestelllogik |
| `bestandsklassen` | Artikel nach Wert (ABC) und Schwankung (XYZ) | Klassen mit einstellbaren Grenzen, Anteil am Wert je Feld | `pareto` nur nach Wert |
| `belegungsplan` | Aufträge je Maschine mit Rüsten | Belegung, Rüstanteil, Verspätung gegen Termin, Doppelbelegung | `roadmap` ohne Rüsten und Auslastung |
| `ausfallrate` | Ausfallrate über das Alter (Badewannenkurve) | Weibull-Anteile, günstigster Tauschzeitpunkt nur bei Verschleiß und teurem Ausfall | `verweildauer` schätzt aus Einzeldaten |
| `materialwege` | Wege im Hallenplan | Strecke je Beziehung aus Fahrten und Weg, Einsparung bei Nachbarschaft | `stroeme` auf der Landkarte |
| `termintreue` | Abweichung vom Termin je Lieferung | pünktlicher Anteil im Zeitfenster, OTIF mit Liefermenge, Streuung | `schwarm` ohne Termin und Ziel |
| `warteschlange` | Wartezeit über der Auslastung | Näherung nach Kingman, mehrere Bearbeiter mit Erlang C, Wirkung geringerer Auslastung | `skalierung` allgemein |
| `peitsche` | Bestellungen je Stufe der Lieferkette (Bullwhip) | Bestellmodell oder gemessene Reihen, Verhältnis der Standardabweichungen, Wirkung kürzerer Lieferzeit | `vielfache` ohne Modell |
| `reichweite` | Reichweite der Bestände gegen Wiederbeschaffung | Tage bis zur Lücke, offene Bestellungen, Sicherheitszeit | `bullet` ohne Zeitfolge |
| `fehlerorte` | Fehler auf einer Produktzeichnung | Häufung je Feld mit Prüfung gegen den Zufall | `streuung` ohne Zeichnung |
| `losgroesse` | Kosten über der Bestellmenge | wirtschaftliche Menge nach Andler, Spanne mit geringem Aufschlag, Rabattstaffel | `gewinnschwelle` andere Frage |
| `fehlermoeglichkeiten` | FMEA vor und nach Maßnahmen | Aufgabenpriorität nach AIAG und VDA oder Risikoprioritätszahl, schwere Folgen bleiben genannt | `risikomatrix` ohne Entdeckung |

### Nachhaltigkeit und Energie

| Schlüssel | Zeigt | Berechnung und Besonderheit | Abgrenzung |
|---|---|---|---|
| `wesentlichkeit` | Themen nach Auswirkung und finanzieller Bedeutung | wesentlich bei einer der beiden Richtungen, Schwelle je Achse, Kürzel E1 bis G1 | `matrix` ohne Regel |
| `emissionsquellen` | Treibhausgase nach Scope und Kategorie | Zuordnung über die Nummer der Scope-3-Kategorie, Scope 2 nach beiden Methoden, Vergleich zum Vorjahr | `sankey` und `treemap` ohne Scope |
| `minderungspfad` | Maßnahmen als Keile zwischen Entwicklung und Ziel | Lücke zum Ziel, Zwischenziel, Zertifikate getrennt | `hebelrampe` ohne Zielpfad |
| `restbudget` | Emissionen je Jahr und aufsummiert gegen ein Budget | Jahr der Ausschöpfung mit Unsicherheit, nötige jährliche Minderung | `burndown` für Arbeit |
| `gebaeudepfad` | Gebäude gegen einen Zielpfad | erstes Jahr über dem Pfad, Flächenanteil, Sanierungen; Pfad als Stützstellen wie bei CRREM | `linie` ohne Schnittpunkte |
| `dauerlinie` | Jahresdauerlinie der Last | Vollbenutzungsstunden, Jahresarbeit, Grundlast, Wirkung einer Kappung | `zeitprofil` in zeitlicher Folge |
| `einsatzreihenfolge` | Kraftwerke nach Grenzkosten gegen die Nachfrage | preissetzendes Kraftwerk in zwei Lagen (Merit-Order) | `kostenkurve` für Maßnahmen |
| `residuallast` | Verbrauch, Wind, Sonne und Rest über den Tag | Überschuss, steilster Anstieg, Schrittweite einstellbar | `differenz` mit zwei Reihen |
| `eigenverbrauch` | Erzeugung und Verbrauch mit Speicher | Speicher Schritt für Schritt, Autarkiegrad und Eigenverbrauchsanteil mit und ohne | `flaeche` ohne Speicher |
| `materialkreislauf` | Mengen im Kreislauf mit Verlusten | Anteil des Einsatzes aus dem Kreislauf, größtes Leck | `sankey` ohne Rückfluss |
| `taxonomie` | Taxonomiefähige und konforme Anteile | flächentreue Quadrate, Umsatz, Investitionen, Betriebsausgaben, ungeprüfter Anteil mit Grenze 10 % | `anteil` ohne Schachtelung |
| `oekobilanz` | Emissionen je Lebensphase und Variante | Summe der Module A bis C, Gutschriften aus Modul D getrennt | `balken` gestapelt ohne Module |
| `klimarisiken` | Klimarisiken je Standort heute und später | Vermögen an Standorten mit hohem Risiko, Szenario benannt | `heatmap` mit einem Wert je Feld |
| `energieklassen` | Fläche je Energieklasse heute und nach Plan | Skalen des Energieausweises für Wohn- und Nichtwohngebäude, Anteil schlechter Klassen | `balken` ohne Skala |
| `energiesignatur` | Verbrauch über der Außentemperatur | Heizgrenze, Bedarf je Grad, Ersparnis bei gleichem Wetter, Güte der Anpassung | `regression` ohne Knickpunkt |

**Fachliche Grundlagen, Stand Dezember 2026.** Aufgabenpriorität nach dem gemeinsamen Handbuch von AIAG und VDA; Themen und doppelte Wesentlichkeit nach den vereinfachten ESRS (Delegierte Verordnung (EU) 2026/1563); Scope 1 bis 3 nach dem GHG Protocol; Grenze von 10 % für ungeprüfte Tätigkeiten nach der Delegierten Verordnung (EU) 2026/73; Energieklassen nach Anlage 10 und, für Nichtwohngebäude ab 2027, Anlage 10a des Gebäudemodernisierungsgesetzes. Kostenpflichtige Normen (ISO 22400, ISO 22514, EN 15804, EN 15978) lagen nicht im Wortlaut vor. Ändern sich diese Regeln, sind die Hilfetexte und Vorgaben der genannten Formen zu prüfen.

**Leere Zellen und Grenzfälle.** Eine leere Zelle ist ein fehlender Wert und nie 0; unmögliche Werte werden mit Zeilenname gemeldet. Auf sehr flachen Flächen zeigen die Formen Kennzahlen statt einer gequetschten Zeichnung.

**Prüfungen.** `tests/teil-betrieb.js` und `tests/teil-nachhaltigkeit.js` vergleichen mit von Hand gerechneten Sollwerten und prüfen Formate, Designs, Folienteile, Schrittpläne, Englisch und PowerPoint.

Weitere Änderungen: `01-szene.js` (zwei Gruppen), `21-app.js` (vier Projektvorlagen), `40-copilot.js` (Schlüsselliste ohne Leerzeichen, Hinweise getauscht) und `41-ki.js` (kürzere Namen in der Übersicht, neue Zuordnungen für die Storyline).
