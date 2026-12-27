# Versionshinweise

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
