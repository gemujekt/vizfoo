# Versionshinweise

## 2.9.0 (1. Januar 2027)

Mehrere Personen können jetzt mit Dateien an einer Präsentation arbeiten. vizfoo führt ihre Änderungen zusammen, statt sie zu überschreiben, und bleibt dabei eine einzelne HTML-Datei ohne Server und ohne Netzverbindung.

### Neu

- **Speichern führt zusammen:** In Chrome und Edge liest vizfoo die Datei vor dem Schreiben erneut. Hat zwischenzeitlich eine andere Person gespeichert, werden beide Stände vereint. Eine Meldung nennt die übernommenen Änderungen, mit „Ansehen“ und „Zurücknehmen“.
- **Fassung einarbeiten:** Eine zweite Datei derselben Präsentation ziehen Sie in das Fenster oder wählen sie im Menü. vizfoo zeigt vorab, was sich ändert. Das funktioniert in jedem Browser, zum Beispiel mit Dateien aus E-Mails.
- **Zwei Fassungen:** Haben zwei Personen denselben Text oder dieselbe Zahl geändert, bleiben beide Eingaben erhalten. vizfoo stellt sie als fertige Folien gegenüber.
- **Entfernt:** Entfernte Folien stehen unter der Folienliste und lassen sich zurückholen, auch nach dem Speichern.
- **Bereinigte Kopie:** Für die Weitergabe erstellt vizfoo eine Datei ohne entfernte Inhalte, zweite Fassungen und frühere Werte.
- **Eigene Präsentation:** Aus einer Vorlage entsteht eine Datei, die nicht mehr mit dem Original zusammengeführt wird.

### Behoben

- **Große Werte:** Sehr große Zahlen, Tabellen und Texte blockieren das Fenster nicht mehr. vizfoo begrenzt sie nur für die Darstellung und weist darauf hin.
- **Blockierte Grafiken:** Hat eine Grafik das Fenster blockiert, erscheint nach dem Neuladen ein Platzhalter. Der Rest des Projekts bleibt erreichbar.
- **Unbekannte Formen** aus neueren Versionen bleiben mit allen Inhalten erhalten.
- **Datentabelle:** Eine Eingabe erreicht immer die Zeile, in der sie begonnen wurde.
- **Freie Szene:** Breite Beschriftungen liegen nicht mehr auf benachbarten Knoten.

### Geändert

- **Studio-Datei:** Sie enthält jetzt auch frühere Werte und Entferntes, damit sich Dateien zusammenführen lassen. Verwenden Sie für die Weitergabe die bereinigte Kopie. Empfängerfassungen und alle Exporte enthalten diese Angaben nicht.
- **Erstes Speichern:** Nach dem Öffnen per Doppelklick wählen Sie die Datei einmal je Fenster aus, weil vizfoo sie vor dem Schreiben liest.
- **Beispiele:** Die Beispielinhalte sind neutral und einheitlich, die Texte auf Deutsch und Englisch überarbeitet.

## 2.8.1 (28. Dezember 2026)

Diese Version sorgt dafür, dass eigene Zahlen dort ankommen, wo sie hingehören. Haben Sie mit 2.8.0 oder früher Tabellen mit zwei Textspalten eingefügt (Sankey, Wasserfall, Heatmap, Treemap, Gewinnschwelle), eine Spalte mit Jahreszahlen oder eine der unten genannten Formen genutzt, prüfen Sie diese Grafiken bitte.

### Behoben

- **Spalten behalten beim Einfügen ihre Rolle:** „Von, Nach, Menge“ im Sankey-Diagramm, „Art“ im Wasserfall oder „fix, variabel“ in der Gewinnschwelle geraten nicht mehr durcheinander. Stimmen die Überschriften, ist die Reihenfolge der Spalten egal, auf der Bühne und beim Ersetzen der Tabelle im Reiter Daten. Eine zusätzliche Spalte wie „Kommentar“ stört die übrigen nicht, und passt nur ein Teil der Überschriften, behalten die anderen Spalten ihren Platz der Reihe nach. Zustimmungsskalen mit eigenen Bezeichnungen kommen vollständig an, auch wenn sie mit „stimme voll zu“ beginnen.
- **Jahre sind Beschriftungen:** „Jahr, Umsatz“ ergibt eine Reihe über 2021 bis 2024. Dasselbe gilt für Monate, laufende Nummern und Postleitzahlen.
- **Jahr und Monat in zwei Spalten** (auch Quartal oder Woche) ergeben eine gemeinsame Zeitachse: „Jan 2025“, „Feb 2025“ und so weiter. „Arbeitsstunden pro Jahr“ oder „Zeit“ gelten dagegen als Messwerte.
- **Summen sind keine eigenen Säulen:** Eine Zeile oder Spalte „Gesamt“ oder „Summe“ steht in einfachen Formen nicht mehr neben den Monaten oder Regionen, und der Titelvorschlag vergleicht sie nicht mehr mit ihnen. Entspricht die letzte Zeile eines Wasserfalls der Summe der Zeilen davor, erscheint sie als Ergebnis.
- **Titelvorschlag:** Ein leerer letzter Monat zählt nicht mehr als null („sinkt um 100 Prozent auf 0“). Beginnt die Tabelle mit dem jüngsten Jahr, liest der Titel sie in der richtigen Richtung. Von einem negativen Wert aus nennt er keine Prozente.
- **Einheit, Ziele und Budgets des Beispiels** gelten nicht mehr für Ihre Zahlen. Die Einheit kommt aus der Überschrift („Umsatz in Mio. Euro“, „Quote (%)“) oder aus den Zellen, auch wenn Sie im Reiter Daten die ganze Tabelle ersetzen.
- **Datenlandschaft:** Die Flächen stimmen auch dort, wo eine Höhenstufe den Rand berührt. Betroffen war die dritte Grafik im Beispielprojekt des ersten Starts.
- **Rechenweg:** Punkt vor Strich, 20 + 3 × 4 ergibt 32. Kleine Faktoren stehen nicht mehr als 0 da, eine Division durch null wird gemeldet. Haben Sie sich auf die alte Reihenfolge von links nach rechts verlassen, prüfen Sie das Ergebnis.
- **Ereignisbaum:** Versagenswahrscheinlichkeiten sind immer Prozent, 1 heißt 1 %. Haben Sie Anteile wie 0,05 eingetragen, tragen Sie stattdessen 5 ein.
- **Risikoappetit** erkennt Untergrenzen, etwa Liquiditäts- und Eigenkapitalquoten: Fallen die Grenzen vom Appetit zur Kapazität, gilt höher ist besser.
- **Emissionsbudget:** Pfade in Fünfjahresschritten werden Jahr für Jahr aufgefüllt, statt jede Zeile als ein Jahr zu zählen.
- **Jahresdauerlinie:** Die Ersparnis stimmt auch für Lasten in MW und GW, kleine Lasten behalten ihre Nachkommastellen.
- **Mehrere Fenster ohne Speichern geschlossen,** etwa nach einem Absturz: vizfoo bietet alle Stände an. Stellen Sie einen wieder her, bleiben die anderen gesichert.
- **Fremde Projektdateien** können über Kennungen oder Farben kein HTML mehr in das Studio einschleusen und Sie so auf eine andere Website leiten.
- **MCP-Server:** Er läuft weiter, wenn viele KI-Sitzungen offen sind. Sind die üblichen Ports belegt, nimmt er einen beliebigen freien.

### Neu

- **Der Dialog „Einfügen“ sagt, was fehlt:** welche Reihen die gewählte Form weglässt, welche Angaben sie nicht kennt, welche Spalten sie nur der Reihe nach zugeordnet hat („Alpha als ‚Investition‘“) und welche Zahlen nicht aus Ihrer Tabelle stammen („Preis je Stück 49“).
- **Eine einzelne Zahlenspalte** lässt sich direkt auf der Bühne einfügen.

## 2.8.0 (27. Dezember 2026)

Diese Version bringt Karten für jedes Land und zwei neue Gruppen: Betrieb und Lieferkette sowie Nachhaltigkeit und Energie. Haben Sie in 2.7.2 oder früher eine einzelne Spalte mit Dezimalkommas eingefügt, prüfen Sie diese Zahlen bitte.

### Neu

- **Sechs Karten für Länder und Kontinente:** Welt, Kontinente, Ländergruppen wie die EU und jedes einzelne Land mit seinen Regionen. Sie zeigen Werte je Land als Flächenkarte, Mengen als Kreise, Anteile als Ringe, Verläufe neben der Karte, Umrisse im Größenvergleich und ein Länderprofil. Grenzen, Namen, Einwohnerzahlen und Wirtschaftsleistung sind eingebaut, alles funktioniert offline.
- **Gebiet eintippen, Länder eintragen lassen:** Nennen Sie das Gebiet, zum Beispiel „Kenia“ oder „Südostasien“. „Länder eintragen“ im Reiter Daten schreibt die passenden Namen in die Tabelle. Namen werden auf Deutsch, Englisch und als ISO-Code erkannt, bei Tippfehlern kommt ein Vorschlag.
- **15 Formen für Betrieb und Lieferkette:** darunter Anlageneffektivität (OEE), Taktabstimmung, Prozessfähigkeit, Bestandsverlauf mit Bestellpunkt, ABC-XYZ-Analyse, Maschinenbelegung, Termintreue, Auslastung und Wartezeit, Bestellmenge und FMEA mit Aufgabenpriorität.
- **15 Formen für Nachhaltigkeit und Energie:** darunter doppelte Wesentlichkeit, Treibhausgase nach Scope, Minderungspfad, Emissionsbudget, Dekarbonisierungspfad für Gebäude, Jahresdauerlinie, Einsatzreihenfolge, Residuallast, Eigenverbrauch mit Speicher, Taxonomie-Quoten, Ökobilanz, Klimarisiken und Energieklassen.
- **Fünf Projektvorlagen:** Länder und Kontinente, Produktion und Qualität, Bestand und Lieferkette, Nachhaltigkeitsbericht, Energie und Gebäude.

### Behoben

- **Nachkommastellen beim Einfügen:** Eine einzelne Spalte aus Excel behält ihre Nachkommastellen, aus „40,5“ wird nicht mehr 40. Eine Überschrift über der Spalte wird zum Spaltennamen, auch wenn sie ein Komma enthält („Umsatz, Mio. Euro“).
- **Runde Ecken in PowerPoint:** Der Radius entspricht jetzt dem im Studio. Schmale Balken und kleine Etiketten erscheinen auch in anderen Programmen richtig, zum Beispiel in der Vorschau von macOS.
- **Zahlen in PowerPoint bleiben in einer Zeile,** auch wenn beim Empfänger die Schrift fehlt: „11“ bricht nicht mehr in zwei Zeilen um.

### Geändert

- **Englische Texte** der Orts- und Zeitformen folgen wie der Rest von vizfoo der amerikanischen Schreibung.

## 2.7.2 (22. Dezember 2026)

Diese Version sorgt dafür, dass die Grafik genau das zeigt, was Ihre Zahlen sagen.

### Behoben

- **Zahlen richtig gelesen:** „0.125“ bleibt beim Einfügen ein Achtel, „+5.000“ behält seinen Wert, Datumsangaben und Uhrzeiten gelten nicht mehr als Zahlen. Zeigt ein Wert der Tabelle das Dezimalzeichen eindeutig, liest vizfoo die mehrdeutigen ebenso.
- **Eine leere Zelle ist ein fehlender Wert, keine Null:** Diagramme lassen die Lücke offen, Auswertungen rechnen ohne sie, und die Prüfung nennt die Zahl der fehlenden Werte. „n/a“, „k. A.“, „–“ und „#NV“ gelten als leer.
- **Berichtigte Auswertungen:** Konfidenzintervall des Gesamtwerts, Grenzen der Regelkarte, Amortisation im Business Case, Überlebenskurve bei gleichen Zeitpunkten, Median und Klassen des Histogramms, Kipppunkte bei null, Entscheidungsbäume mit unvollständigen Wahrscheinlichkeiten, Richtung von Prognosefehlern, Kohortenmittel, Gini-Koeffizient bei wenigen Einheiten, Plan-Ist mit negativem Plan, Index ohne Basiswert, zweiseitige Heatmaps um null und flächentreue Füllformen. Balken zeigen jetzt auch negative Werte.
- **PDF mit allen Buchstaben:** Mittel- und osteuropäische, türkische, vietnamesische, griechische und kyrillische Zeichen erscheinen im PDF. Zeichen, die keine eingebaute Schrift kennt, stehen als Bild an ihrer Stelle und verschwinden nicht mehr.
- **Eigene Zahlen ohne fremden Titel:** Wer Zahlen auf eine Beispielgrafik einfügt, übernimmt nicht mehr Titel, Quelle und Schritte des Beispiels.
- **HTML für Empfänger enthält nur, was sie brauchen:** Storyline, Zielgruppe und Aussagen anderer Folien bleiben bei Ihnen.
- **ZIP-Exporte behalten alle Dateien,** auch wenn Grafiken gleich heißen.
- **PowerPoint und Video:** Grafiken verschiedener Formate werden auf die Folie eingepasst, MP4 funktioniert in 1440p, und Hochformatvideos haben die angegebene Auflösung.
- **MCP-Server:** Er reagiert sofort, wenn der Tab des Studios geschlossen wurde, exportiert nur die genannte Grafik und beantwortet die Frage nach dem Katalog viel kürzer.
- **CSV und Excel:** Umlaute aus CSV-Dateien im Windows-Format stimmen, Prozentwerte und Uhrzeiten kommen so an, wie Excel sie zeigt.

### Neu

- **Automatische Sicherung:** vizfoo hält ungespeicherte Änderungen in Ihrem Browser fest und bietet sie nach einem Absturz zum Wiederherstellen an. Beim Speichern wird die Sicherung gelöscht, sie lässt sich ausschalten.
- **Barrierefreiheit:** PowerPoint-Folien haben einen echten Titel und Alternativtext. Im Studio erhalten Vorleseprogramme alle Werte einer Grafik, und die Pfeiltasten bewegen durch die Grafikliste.
- **Tablet und Telefon:** Die Grafik lässt sich wechseln, und alle Knöpfe sind erreichbar.
- **Neue Schalter:** „Mehr ist besser“ im Wasserfall und „Niedriger ist besser“ bei Zielwerten.
- **Linkvorschau:** Geteilte Links auf die Anwendung zeigen Bild und Beschreibung.

### Geändert

- **„p&c“ heißt in der Kopfleiste jetzt „KI-Assistent“.**
- **Neue Projekte tragen in der Fußzeile keine „Klassifizierung: intern“ mehr.** In den Projekt-Einstellungen lässt sie sich einschalten; vorhandene Projekte behalten ihre Einstellung.
- **Gründlichere Tests:** Die Testsuite prüft Rechenergebnisse, Zahlenformate, den Text exportierter Dateien sowie Texte und Lagen aller Beispielgrafiken.

## 2.7.1 (12. Dezember 2026)

### Geändert

- **Gründlichere Bereinigung:** Texte, die vizfoo aus Daten, KI-Antworten und eingelesenen Projekten übernimmt, werden noch gründlicher von HTML-Tags befreit, auch von verschachtelten Resten.
- **Werkzeuge für Entwickler:** Testaufrufe und Paketverweise entstehen, ohne fremden Text in Code oder Suchmuster einzusetzen.
- **Website:** Die Website trägt die Bestätigungsdatei der Google Search Console. Dateien für das Hauptverzeichnis der Website liegen in `pages/`, der Release kopiert sie mit.

## 2.7.0 (12. Dezember 2026)

vizfoo ist leichter zu finden, schneller mit dem eigenen KI-Assistenten verbunden und einfacher zu erweitern.

### Neu

- **KI-Assistent in einer Zeile anbinden:** Der MCP-Server erscheint als npm-Paket `vizfoo-mcp` mit der App darin, zum Beispiel `claude mcp add vizfoo -- npx -y vizfoo-mcp`. Die Anleitung in `mcp/README.md` beschreibt die Einrichtung für Claude Desktop, Claude Code, Cursor, VS Code, Codex und Gemini CLI. Neu sind auch `vizfoo-mcp --help` und `--version`.
- **Erweiterung für Claude Desktop:** Die Datei `vizfoo-mcp-2.7.0.mcpb` aus dem Release öffnen, und vizfoo ist mit einem Klick eingerichtet.
- **Eine Seite für jede Form:** Auf der Website der Live-Demo hat jede Form eine eigene Seite auf Englisch unter `forms/` und auf Deutsch unter `de/forms/`, mit Vorschau, Datenfeldern, drei Schritten, verwandten Formen und einem Knopf, der die Form in vizfoo öffnet. Übersichten nach Gruppen und eine `sitemap.xml` gehören dazu. Die Seiten kommen ohne JavaScript und ohne fremde Quellen aus.
- **Neue Formen in einer eigenen Datei:** Neue Formen liegen in `source/src/forms/`, jede in einer Datei mit ihren englischen Texten daneben. `npm run new:form -- <schlüssel>` legt ein lauffähiges, kommentiertes Beispiel an, baut es, zeichnet eine Vorschau und meldet Überläufe und fehlende Übersetzungen.
- **Englische Namen für die npm-Befehle:** `test:quick`, `test:reference`, `check:vendor`, `symbols:lucide` und `new:form`. Die deutschen Namen funktionieren weiter.
- **Vorlagen für eine weitere Sprache:** `node tools/sprache.js vorlage --lang xx` schreibt Übersetzungsvorlagen mit dem englischen Text neben jedem Eintrag.
- **Mehr Suchwörter in der Galerie** auf Englisch und Deutsch, etwa für Tachometer, Schwimmbahnen, Hierarchien, Mindmaps, Statusgrafiken und Zeitleisten.

### Geändert

- **Entwicklerdoku auf Englisch:** `DEVELOPMENT.md` und `LANGUAGES.md` sind englisch, die deutschen Fassungen stehen in `DEVELOPMENT.de.md` und `LANGUAGES.de.md`. Das neue `GLOSSARY.md` erklärt die deutschen Namen im Code, und `CONTRIBUTING.md` führt durch „Your first form in 30 minutes“ und „Add a language“.
- **Mehr im Release:** Der Release enthält zusätzlich das npm-Paket und die Erweiterung für Claude Desktop, beide mit Herkunftsbestätigung und in `SHA256SUMS`. Das npm-Paket wird mit Trusted Publishing und Herkunftsnachweis veröffentlicht, ohne Token.

## 2.6.0 (9. Dezember 2026)

Erste öffentliche Version. vizfoo macht aus Aussage und Zahlen bewegte Grafiken für Präsentationen und Berichte: eine einzige HTML-Datei, offline im Browser, ohne Installation, ohne Server und ohne Konto.

### Was drin ist

- **256 Formen in 11 Gruppen,** vom Balkendiagramm bis zu Sankey, Wardley-Karte, Fehlerbaum und Netzplan. Jede Form rechnet eine eigene Auswertung und schlägt einen Kernsatz vor.
- **Folien aus mehreren Teilen** mit gemeinsamem Aussage-Titel, halbe und Drittel-Folien, Storyline-Planung für einen ganzen Foliensatz.
- **Schrittweise Animation** mit Zeitleiste, Zeitregler für Perioden, Präsentationsmodus und Lesefassung.
- **Export** nach PowerPoint (Animation oder Morph), PDF, SVG, PNG, WebM, MP4, GIF, draw.io, CSV, Excel, JSON und interaktives HTML, das Empfänger ohne Studio bearbeiten können.
- **Prüfung** von Kontrast, Mindestschriftgröße, Textüberlauf, Zahlenformaten, Aussage-Titeln und als Annahme gekennzeichneten Grafiken.
- **Deutsch und Englisch durchgängig:** Oberfläche, Grafiken, Zahlenformate, Benutzerhandbuch und Kurzanleitung. Oberfläche und Grafiken lassen sich getrennt umstellen.
- **KI-Anbindung:** die Brücke p&c für jeden Chat-Assistenten, ein MCP-Server mit 14 Werkzeugen für KI-Anwendungen und eine Schnittstelle für Browser-Agenten.
- **Designs** aus Farbcodes, einer PowerPoint-Vorlage oder einem Logo, mit freizuhaltenden Flächen für Logo, Seitenzahl oder Vermerk.
- **Fünf Beispielprojekte** mit je zehn Grafiken, 23 Projektvorlagen und Einstiegslinks: `#module=<schlüssel>`, `#example=<id>`, `#gallery`, `?lang=en` und `?lang=de`.
- **Reproduzierbarer Bau:** Der Bau aus den Quellen mit `npm ci && npm run build` ergibt dieselbe `vizfoo.html` wie der Release, dazu Prüfsummen, eine Stückliste der Bibliotheken und eine Herkunftsbestätigung.

### Lieferumfang

`vizfoo-2.6.0.zip` enthält `vizfoo.html`, Benutzerhandbuch und Kurzanleitung auf Englisch (`vizfoo-User-Guide.html`, `vizfoo-Quick-Guide.html`) und Deutsch (`vizfoo-Benutzerhandbuch.html`, `vizfoo-Kurzanleitung.html`), die p&c-Dateien in beiden Sprachen, den MCP-Server, die Stückliste `SBOM.cdx.json`, die Erklärung zur KI-Verordnung `AI-ACT-STATEMENT.md` und die Vorlage `CONTENT-FEEDBACK.md`.
