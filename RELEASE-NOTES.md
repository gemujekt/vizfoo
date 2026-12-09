# Versionshinweise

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
