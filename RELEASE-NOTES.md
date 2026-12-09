# Versionshinweise

## 2.6.0 (9. Dezember 2026)

Erste öffentliche Version auf GitHub. Neuer Name, englische Ordner- und Dateinamen, Einstiegslinks und die Korrekturen aus dem p&c-Praxistest. Alle Funktionen von 2.5.0 bleiben; Projektdateien sind austauschbar.

### Neu und verbessert

- **Neues Projekt:** „Neues Projekt …“ im Menü „Mehr“ beginnt mit einer Darstellung, mit p&c oder aus Projektvorlagen und ersetzt die bisherigen Grafiken in einem Rückgängig-Schritt; Design, Bausteine und Versionen bleiben. Die p&c-Übernahme bietet „Als neues Projekt übernehmen“.
- **Einstiegslinks:** `vizfoo.html#module=<schlüssel>` legt die Form mit Beispielinhalt an, `#example=<id>` öffnet ein Beispielprojekt, `#gallery` die Galerie; eine unbekannte Form oder ein unbekanntes Beispielprojekt meldet sich mit einem Weg zur Galerie bzw. zu den Beispielprojekten. `?lang=en` oder `?lang=de` legt die Sprache der Oberfläche für diesen Aufruf fest, ohne die gemerkte Wahl zu ändern. Die Bilder im README führen so direkt in die jeweilige Form, auf Englisch.
- **Prüfung:** Zu langer Text in Kästen freier Szenen wird eingepasst oder als Überlauf gemeldet. Ein einzelnes Wort, das zufällig wie im Beispiel heißt, gilt nicht mehr als Beispieltext. Als Annahme gekennzeichnete Grafiken erhalten den Hinweis, Werte vor der Weitergabe zu belegen.
- **Standortschema:** Kästen wachsen mit zweizeiligen Namen samt Statuszeile.
- **PowerPoint:** Die vorab genannte Folienzahl entspricht der exportierten Datei, in allen drei Ablaufarten.
- **p&c:** Die Anweisung verlangt erkennbar runde Platzhalter und keine erfundenen Bewertungen.
- **Startsprache:** Ohne gemerkte Wahl und ohne Vorgabe der Edition startet die Oberfläche in der Sprache des Browsers: Deutsch bei `de*`, sonst Englisch (bisher immer Deutsch). Editionen legen die Sprache weiter mit `vorgaben.sprache` fest.
- **Galerie-Suche:** sucht nach einzelnen Wörtern, übergeht Füllwörter wie „Diagramm“ oder „chart“ und kennt gängige Namen: „Torte“ und „pie“ finden den Donut, „Gantt“ den Umsetzungsplan.
- **Dateinamen beim Export** enden an einem Satzteil (Komma, Doppelpunkt, Gedankenstrich) oder an einem ganzen Wort ohne hängendes Füllwort, nicht mehr mitten im Satz.
- **Erklärungen:** Der Prüfknopf sagt im Tooltip, was seine Zahl zählt (Fehler und Warnungen; Hinweise stehen im Panel). Der Knopf p&c sagt, was er tut. Nach dem Speichern als Download sagt die Meldung, dass künftig die neue Datei zu öffnen ist.
- **Schmale Bildschirme:** Bis 1360 px Breite bleibt „Exportieren“ beschriftet, und die Reiter des Inspektors passen in eine Zeile.
- **Wanderung zwischen Gruppen (Alluvial):** Fehlt einer mittleren Stufe der Platz, etwa als Kachel im Lagebild, steht dort nur die Zahl; der Name steht an der ersten und letzten Stufe. Beschriftungen laufen nicht mehr ineinander.
- **Beispielprojekt Stadtmobilität:** Die Datenlandschaft hat eine schwach genutzte Haltestelle „Stadtpark“ zwischen den beiden Gipfeln. So sind die zwei Gipfel aus dem Titel in jedem Format zu sehen, nicht nur in 16:9.
- **Datenlandschaft:** Der Titel des Beispielinhalts verspricht keine zwei Gipfel mehr, die das Bild nicht zeigt; das README-Bild ist erneuert. In schmalen Formaten wie 1:1 bekommt der Hinweis zur Berechnung eine eigene Zeile und überlagert nicht mehr den Titel der x-Achse.
- **Grafikliste:** Die Nummer steht rechts oben und weicht beim Zeigen den Knöpfen, sie verdeckt den Titelanfang nicht mehr. Lange Projekttitel enden mit Auslassungszeichen.
- **Handbuch:** Das Kapitel „Neu in Version 2.6.0“ beschreibt alles seit 2.2. Benutzerhandbuch und Kurzanleitung gibt es jetzt auch auf Englisch, mit englischer Oberfläche und englischen Abbildungen: `Vizfoo-User-Guide.html` und `Vizfoo-Quick-Guide.html`; die deutschen heißen `Vizfoo-Benutzerhandbuch.html` und `Vizfoo-Kurzanleitung.html`. Jede Anleitung verweist auf die andere Sprache. GitHub Pages zeigt unter `guide/` das englische Handbuch und daneben alle vier Dateien.

### Neuer Name Vizfoo

Vizpat heißt jetzt **Vizfoo**. Die Anwendung liegt als `vizfoo.html` vor, der MCP-Server als `mcp/vizfoo-mcp.js` (Umgebungsvariablen `VIZFOO_APP`, `VIZFOO_PORT`, `VIZFOO_EXPORT`, Exportordner `~/Vizfoo-Export`), die Werkzeuge heißen `vizfoo_*`, Browser-Agenten finden sie unter `window.vizfoo`. Neue Projekte tragen `"format": "vizfoo"`, Designdateien enden auf `.vizfoo-design.json`, Editionen geben `"schema": "vizfoo-edition/1"` an.

- **Englische Datei- und Ordnernamen**, passend zur zweisprachigen Anwendung: `source/` (darin `tools/`, `src/i18n/`, `src/examples/`, `src/styles/`, `tests/pc-cases/`), `manual/` (Kapitel in `manual/chapters/`), `editions/` (`designs.json`, `interface.css`, `symbols/symbols.json`, `manual/manual.json`), `DEVELOPMENT.md`, `LANGUAGES.md`, `EXTENSIONS.md`, `RELEASE-NOTES.md`. Die englischen Handbücher heißen `Vizfoo-User-Guide.html` und `Vizfoo-Quick-Guide.html`, die Lieferung enthält `examples/` (`Example-Project-DE.pdf`, `-Animation.pptx`, `-Morph.pptx`, `-Interactive.html`, `.json`) und die p&c-Dateien `Vizfoo-Instructions-DE.md`, `Vizfoo-Module-Catalog-DE.md` sowie ihre `-EN`-Gegenstücke. Quelldateien behalten ihre Namen.
- **Bestehende MCP-Einträge anpassen:** Servername `vizfoo`, Pfad `mcp/vizfoo-mcp.js`.
- **Alte Dateien bleiben lesbar:** Projekte mit `"format": "vizpat"`, Designdateien mit `"format": "vizpat-design/1"`, die gemerkte Oberflächensprache und die gespeicherte Designbibliothek werden weiter übernommen. Beispieldaten und Beispielprojekte sind unverändert, bis auf eine zusätzliche Haltestelle in der Datenlandschaft der Stadtmobilität (siehe oben).

## 2.5.0 (8. Dezember 2026)

Zwanzig neue Darstellungsformen, damit 256 Module. Jede rechnet aus den Daten eine eigene Auswertung, schreibt daraus einen Kernsatz und baut sich in Schritten mit echten Übergängen auf. Alle Funktionen von 2.4.4 bleiben; Projektdateien sind austauschbar.

### Besondere Darstellungsformen (Projektvorlage „Besondere Darstellungsformen“)

- **Kursverlauf mit Kerzen** (`kerzen`): Eröffnung, Hoch, Tief und Schluss je Periode mit gleitenden Durchschnitten und Umsatz; Veränderung, Schwankung pro Jahr, Kreuzungen der Durchschnitte und Lage zum langen Durchschnitt.
- **Q-Q-Diagramm** (`qqplot`): Messwerte gegen die Erwartung einer Normalverteilung mit exaktem 95-%-Band, Schiefe, Wölbung, Jarque-Bera-Test und Rändern jenseits von 2 und 3 Standardabweichungen.
- **Rangfolge im Zeitraffer** (`rangrennen`): ein Schritt je Zeitpunkt, die Balken gleiten auf ihren neuen Platz; Führungswechsel, Auf- und Absteiger, Wachstum des Spitzenreiters.
- **Marey-Diagramm** (`marey`): Durchläufe durch Stationen über die Zeit; Durchlaufzeiten, Liegezeit und Engpass, Überholungen, Takt der Starts, Anteil im Soll.
- **Nightingale-Rose** (`rose`): flächentreu gestapelte Keile je Monat oder Richtung mit Kreisstatistik (mittlere Richtung, Konzentration).
- **Einflussmatrix nach Vester** (`einflussmatrix`): von der Bewertungsmatrix ins Rollenfeld mit Aktiv- und Passivsumme; Hebel, kritischer Faktor und Indikator.
- **Netzwerkanalyse** (`netzwerk`): Gruppen, wichtigste Verbinder und Personen, deren Ausfall das Netz trennt.
- **Kreiskartogramm** (`kreiskarte`): flächentreue Kreise an der Lage der Bundesländer, der EU-Länder oder frei gesetzter Orte; Konzentration und Veränderung zum Vorjahr.
- **Fieberkurve** (`fieberkurve`): Pufferverbrauch gegen Fortschritt der kritischen Kette in drei Zonen mit Prognose je Projekt.
- **Morphologischer Kasten** (`morphkasten`): Konzepte als Pfade durch Parameter und Ausprägungen; Größe des Lösungsraums, Unterschiede, Übereinstimmung je Paar, Empfehlung.

### Karten, Größen und Zeit (Projektvorlage „Karten, Größen und Zeit“)

- **Ströme zwischen Orten** (`stroeme`), **Entfernungsringe** (`entfernung`), **zwei Merkmale je Region** (`bivariat`), **Höhenvergleich** (`hoehenvergleich`), **Füllform** (`fuellform`), **Prognosen gegen das Ist** (`prognosen`), **Takt** (`takt`), **Geschichte als ein Tag** (`eintag`), **24-Stunden-Uhr** (`tagesuhr`) und **Blasenleiste** (`blasenleiste`).

### p&c

- Kurze Hinweise zu den neuen Schlüsseln in der Anweisung; sie bleibt unter 7.900 Zeichen.

### Release und Dokumentation

- **Stückliste (SBOM):** Release-Zip und Übergabepakete enthalten `SBOM.cdx.json` im Format CycloneDX 1.5 mit allen eingebauten Bibliotheken, Version, Lizenz, Herkunft und Prüfsumme; aus denselben Quellen entsteht dieselbe Datei.
- **Erklärung zur KI-Verordnung:** `AI-ACT-STATEMENT.md` beschreibt, warum Vizfoo nach Einschätzung des Herausgebers kein KI-System ist (kein Modell, keine Verbindung) und welche Pflichten bei Nutzern liegen, die Vizfoo mit einem KI-Assistenten oder einer KI-Anwendung einsetzen.
- **Rückmeldung zu Inhalten:** `CONTENT-FEEDBACK.md` und die GitHub-Vorlage „Content feedback“ für Rechnungen, Texte, Übersetzungen, Barrierefreiheit und Darstellung der Beispielinhalte.
- **Sicherheitsrichtlinie:** unterstützt wird die Version 2.5.x.

### Stand

- 256 Module, 23 Projektvorlagen, 50 automatische Prüfungen, Benutzerhandbuch mit 27 Kapiteln.

## 2.4.4 (6. Dezember 2026)

Erste Version mit GitHub-Repository und automatischem Release-Bau. Sie enthält alle Funktionen von 2.4.3 unverändert; Projektdateien sind austauschbar.

### Dokumentation

- **Changelog:** Die Verweise am Ende von `CHANGELOG.md` zeigen nur auf Versionen, die auf GitHub veröffentlicht sind. Frühere Versionen stehen ohne Verweis in der Liste; 2.4.4 enthält sie vollständig.

### Stand

- 236 Module, 50 automatische Prüfungen, Benutzerhandbuch mit 27 Kapiteln und 56 Abbildungen.

## 2.4.3 (6. Dezember 2026)

Die Arbeit über den MCP-Server bleibt sichtbar, auch wenn die Adresse des Studios ein zweites Mal geöffnet oder das Fenster neu geladen wird. Alle Funktionen von 2.4.2 bleiben; Projektdateien sind austauschbar.

### KI-Anbindung

- **Projekt geht auf ein neues Fenster über:** Das verbundene Fenster meldet dem Server den Stand des Projekts, nach jedem Aufruf eines Werkzeugs und etwa zwei Sekunden nach einer Änderung von Hand. Ein neu geöffnetes oder neu geladenes Fenster bekommt diesen Stand mit der Seite und zeigt dieselben Folien; bisher begann es mit dem Beispielprojekt. Das Ergebnis des nächsten Aufrufs sagt, dass ein anderes Fenster übernommen hat und dasselbe Projekt zeigt.
- **Nur im laufenden Server:** Der Stand liegt im Speicher des Servers, nicht auf der Festplatte. Endet die KI-Anwendung, bleibt das Projekt im geöffneten Fenster; dauerhaft sichert es wie bisher „Speichern“ oder ein Export.
- **Direkt geöffnete Datei unverändert:** Ohne den Server baut die Datei weiterhin keine Netzverbindung auf; das Projekt steht nach „Speichern“ in der Datei selbst.

### Stand

- 236 Module, 50 automatische Prüfungen, Benutzerhandbuch mit 27 Kapiteln und 56 Abbildungen.

## 2.4.2 (6. Dezember 2026)

Der MCP-Server sagt der KI-Anwendung, in welchem Fenster die Arbeit erscheint, und meldet einen veralteten Stand. Alle Funktionen von 2.4.1 bleiben; Projektdateien sind austauschbar.

### KI-Anbindung

- **Adresse des Studios:** Die Anmeldung des Servers und das erste Ergebnis nennen die Adresse des Studios (zum Beispiel `http://127.0.0.1:4747/`), dazu Produkt, Version und Projekt des verbundenen Fensters. Die KI-Anwendung kann damit sagen, wo die Folien entstehen: nur dort, nicht in einer direkt geöffneten Datei und nicht unter einem anderen Port.
- **Schon geöffnetes Fenster:** Verbindet sich ein Fenster aus einer früheren Sitzung wieder, öffnet der Server kein neues (das geöffnete Projekt bliebe sonst zurück). Das Ergebnis sagt dann, dass kein Fenster nach vorn gekommen ist. Übernimmt später ein anderes Fenster die Verbindung, steht auch das im Ergebnis.
- **Veralteter Stand:** Hat die geöffnete Seite einen anderen Stand als die Werkzeugliste (Fenster vor einer Aktualisierung geöffnet oder veraltete Anwendungsdatei), steht das in jedem Ergebnis, mit dem Pfad der Anwendungsdatei. Bisher fehlten dann Werkzeuge und Module ohne Erklärung.

### Stand

- 236 Module, 50 automatische Prüfungen, Benutzerhandbuch mit 27 Kapiteln und 56 Abbildungen.

## 2.4.1 (5. Dezember 2026)

Keine Balken am linken Rand mehr: Hervorhebungen und Hinweise tragen eine klare Kennzeichnung. Alle Funktionen von 2.4.0 bleiben; Projektdateien sind austauschbar.

### Grafiken

- **Rahmen statt Balken:** Hervorgehobene Felder tragen einen Rahmen in der Akzentfarbe statt eines Balkens am linken Rand: Kernsatz der Entscheidungsvorlagen, empfohlene und robuste Option, Folgerung der Kernbotschaft, Karten im Zeitstrahl und in den Erklärgrafiken, stärkster Faktor im Umfeld, Kennzahlen und Summenzeile der Beschlussvorlagen.
- **Abhängigkeiten:** Die Gruppe eines Knotens zeigt der Rahmen in der Gruppenfarbe.
- **Ticker:** Die Schwere eines Ereignisses zeigt ein Punkt in der Statusfarbe; das Wort steht weiter rechts in der Zeile.

### Oberfläche und Handbuch

- **KI-Anbindung:** Der Status im Dialog hat einen Rahmen und einen Statuspunkt (grau: nicht verbunden, Leitfarbe: verbunden).
- **Handbuch und Kurzanleitung:** Hinweise haben einen Rahmen und ein Zeichen: „i“ für einen Hinweis, „!“ für Wichtiges. Die Navigation hebt den Eintrag unter dem Mauszeiger mit einer Fläche hervor.

### Stand

- 236 Module, 50 automatische Prüfungen, Benutzerhandbuch mit 27 Kapiteln und 56 Abbildungen.

## 2.4.0 (5. Dezember 2026)

Freizuhaltende Flächen für fremde Vorlagen und Vorschaubilder in den Projektvorlagen. Alle Funktionen von 2.3.0 bleiben; Projektdateien sind austauschbar.

### Freizuhaltende Flächen

- **Am Design festlegen:** Schreibt eine fremde Vorlage in Bereiche der Folie (Logo, Fußzeile, Seitenzahl) oder müssen Bereiche frei bleiben, legt „Freizuhaltende Flächen …“ im Menü des Designs sie einmal fest: Randstreifen oben, unten, links und rechts, Rechtecke in den Ecken und Angaben, die die Vorlage selbst schreibt (Quelle, Kennzeichnung, Klassifizierung). Die Angabe liegt im Projekt und gilt für alle Grafiken mit diesem Design.
- **Je Folie abweichen:** Im Reiter „Grafik“ wählt „Freizuhaltende Flächen“ für eine einzelne Folie „wie im Design“, „keine“ oder eigene Flächen, etwa für eine Titelfolie mit großem Logo.
- **Wirkung:** Titel, Grafik, die Felder einer Folie aus mehreren Teilen und die Fußzeile nutzen nur die übrige Fläche; der Titel weicht einem Rechteck in der Ecke aus. In der Bearbeitung erscheinen die Flächen gestrichelt, in allen Exporten bleiben sie leer.
- **Prüfung:** meldet Elemente, die in eine freizuhaltende Fläche ragen.
- **KI-Werkzeuge:** `freiflaechen` im Werkzeug für Einstellungen (Design) und im Werkzeug zum Ändern (einzelne Folie).
- **Editionen:** Eine Edition kann die Flächen je Design vorgeben (`sperre` in `designs.json`).

### Projektvorlagen

- **Vorschaubilder:** Unter „Grafiken wählen“ zeigt jede Grafik einer Vorlage ein Vorschaubild mit Beispielinhalt im aktuellen Design.

### Stand

- 236 Module, 50 automatische Prüfungen, Benutzerhandbuch mit 27 Kapiteln und 56 Abbildungen.

## 2.3.0 (5. Dezember 2026)

Folien aus mehreren Teilen, Storyline und die Anbindung der eigenen KI-Anwendung. Alle Funktionen von 2.2.0 bleiben; Projektdateien sind austauschbar.

### Folien aus mehreren Teilen

- **Neue Darstellung „Folie aus mehreren Teilen“:** Eine Folie mit gemeinsamem Aussage-Titel teilt ihre Fläche in Felder: zwei Hälften, zwei Drittel und ein Drittel (beide Richtungen), drei Spalten, oben und unten, links groß mit zwei kleinen, vier Felder. Jedes Feld nimmt eine beliebige Darstellung oder einen Textblock auf.
- **Neue Darstellung „Textblock mit Absätzen und Aufzählung“:** freier Text für Einordnung, Kernaussagen oder nächste Schritte, auf Wunsch mit großer Kennzahl; auch als eigene Grafik.
- **Bearbeiten:** Ein Klick auf einen Teil öffnet ihn wie jede Grafik, die übrige Folie bleibt sichtbar. Teile lassen sich in ein anderes Feld verschieben, verkleinern (100 bis 50 %) und wieder als eigene Grafik lösen; „Zu einer Folie mit mehreren Teilen machen“ nimmt eine bestehende Grafik als ersten Teil. Freie Felder füllen Sie per Klick.
- **Animation, Export, Prüfung:** Die Folie baut sich Teil für Teil auf, mit den Schritten jedes Teils oder zeigt alles zugleich; alle Exporte und die Präsentation behandeln sie als eine Grafik. Die Prüfung nennt freie Felder und Teile, die ihr Feld kaum füllen.
- **Folienanteile:** Die Formate „Halbe Folie“, „Zwei Drittel“, „Ein Drittel“, „Halbe Folie quer“ und „Viertel“ lassen eine einzelne Grafik nur einen Teil der 16:9-Folie füllen; PowerPoint setzt sie an ihren Platz und lässt den Rest frei.

### Storyline

- **Plan des Foliensatzes im Projekt:** Kernbotschaft, Zielgruppe, Anlass und je Folie eine Aussage mit Rolle, Beleg und geplanter Darstellung, unter „Weitere Funktionen“, „Storyline …“. Der Stand zeigt, welche Folien umgesetzt sind und wo Titel und Plan auseinanderlaufen.

### Mit der eigenen KI-Anwendung arbeiten

- **Lokaler MCP-Server** (`mcp/vizfoo-mcp.js`, Node.js ab 18, ohne Abhängigkeiten) für Claude, Cursor, VS Code, Codex und andere: Die KI liest den Katalog, plant die Storyline, legt Grafiken und Folien an, ändert, prüft, betrachtet und exportiert sie, sichtbar im geöffneten Studio und mit „Rückgängig“ zurückzunehmen. Anleitung: `mcp/README.md`.
- **Dieselben 14 Werkzeuge für Browser-Agenten** über `window.vizfoo` und, wo der Browser es anbietet, WebMCP; dazu der Dialog „KI-Anbindung …“ für Aufrufe als Text.
- **Sicherheit:** Der Server lauscht nur lokal, weist fremde Webseiten ab, hat keine Werkzeuge für Dateien oder Befehle und schreibt nur in den Exportordner. Die direkt geöffnete Datei baut weiterhin keine Netzverbindung auf.
- **p&c** liest und beschreibt jetzt auch Folien mit Teilen sowie Platz und Größe der Folienanteile.

### Verbesserungen an Darstellungen

- **Tabelle:** Statuswörter „hoch“, „mittel“, „niedrig“ erscheinen mit Farbe und Form und behalten ihr Wort; eigene Beschriftungen über die Optionen der Spalte; unbekannte Werte zeigen ihr Wort ohne Farbe und lösen eine Warnung aus.
- **Statusliste:** eigenes Statuswort je Eintrag.
- **Kennzahlkachel:** Der Zusatztext erscheint auch ohne Veränderung.
- **Plan-Ist:** bleibt in schmalen Flächen lesbar.
- **Prüfung:** meldet Wörter und Zahlen, die mitten getrennt werden.
- **Plan und Ist im schmalen Feld:** Die Summenzeile überlappt nicht mehr und erscheint erst ab zwei Zeilen.
- **KI-Werkzeuge:** Die Sprache der Grafiken lässt sich über das Werkzeug für Einstellungen umstellen; das Ändern einzelner Felder vergleicht mit dem gespeicherten Wert; ein Teil einer Folie mit Quelle wird nicht mehr nach einer eigenen Quelle gefragt.
- **Tabelle:** Eigene Wörter für die Stufen hoch, mittel, niedrig über die Optionen der Spalte.

### Stand

- 236 Module, 49 automatische Prüfungen, Benutzerhandbuch mit 27 Kapiteln und 56 Abbildungen.

## 2.2.0 (1. Dezember 2026)

Erste Version für die Veröffentlichung als Open Source: fünf Beispielprojekte, aktuelle Bibliotheken ohne bekannte Schwachstellen und ein eigenes Erscheinungsbild der neutralen Edition. Alle Funktionen von 2.1.1 bleiben; Projektdateien sind austauschbar.

### Fünf Beispielprojekte

- **Neues Startprojekt „Stadtmobilität“** statt des bisherigen Beispielprojekts: eine erfundene Stadt baut ihren Nahverkehr um, mit bewegten Blasen, Verkehrsmittelwechsel als Alluvial, Fahrgastlandschaft als Topo, Pendelströmen als Chord, Wochenprofil, Lagebild, Netzplan, Monte-Carlo-Kostenrisiko, Liniennetz-Roadmap und einer Szene zur Anschlusssicherung.
- **Vier weitere Projekte** mit je zehn Grafiken: Klima und Energie einer erfundenen Region, IT-Strategie eines erfundenen Pumpenherstellers, Ergebnisse einer erfundenen Landtagswahl und eine erfundene KI-Produktlinie von der Forschung bis zum Betrieb. Alle Daten sind erfunden und als Beispielwerte gekennzeichnet; Titel und Bildunterschriften stimmen mit den Daten überein.
- **Menüpunkt „Beispielprojekte …“** unter „Weitere Funktionen“: Auswahl mit Vorschaubild, öffnet das Projekt in einem Rückgängig-Schritt; Design, eigene Designs, Klassifizierung und Versionen bleiben.
- Alle Beispielprojekte vollständig auf Deutsch und Englisch, mit Bildunterschriften für Präsentation, Video und Lesefassung.
- Für Entwickelnde: Beispielprojekte liegen je in `source/src/examples/<id>.js` mit Wörterbuch `source/src/i18n/en-beispiel-<id>.js`; `node tools/beispielbild.js <id>` zeichnet und prüft sie, `VP_BEISPIELE=<id>` baut nur ausgewählte Projekte ein.

### Für die Veröffentlichung

- **Repository-Ausstattung:** `SECURITY.md` (vertraulicher Meldeweg), `CONTRIBUTING.md` mit Developer Certificate of Origin, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, Vorlagen für Fehlerberichte, Wünsche und Pull Requests; README mit englischem Hauptteil und Abschnitt „Verify your download“.
- **GitHub Actions:** Prüfung bei jeder Änderung (Build zweimal mit Vergleich, Testsuite), Release aus der Marke mit Prüfsummen, Herkunftsbestätigung und Stückliste, Live-Demo auf GitHub Pages, OpenSSF Scorecard, Dependabot; alle Actions mit fester Commit-Kennung.
- **Prüfbare Bibliotheken:** `npm run pruefen:vendor` vergleicht jede Datei in `source/vendor/` bitgenau mit dem npm-Paket aus `package-lock.json`; `npm run sbom` schreibt die Stückliste im Format CycloneDX.

### Erscheinungsbild der neutralen Edition

- **Neues Logo und Favicon:** Spektrum-Chamäleon mit Farbskala-Ast, kräftige Fassung für kleine Größen; gezeichnete Wortmarke statt Schriftzug.
- **Oberfläche „Werkbank“:** Tinte statt Petrol für Speichern, Abspielen, aktiven Schritt und Nummern; Petrol bleibt für Auswahl, Fokus und Fortschritt. Spektrumlinie unter der Kopfleiste, Ecken 8 px, Grafik auf der Bühne mit Schatten statt Rahmen.

### Sicherheit

- **Bibliotheken aktualisiert**, `npm audit` meldet keine Schwachstellen mehr:
  - jsPDF 2.5.2 → 4.2.1: behebt die gemeldeten Lücken (ReDoS, DoS, Path Traversal). DOMPurify kommt damit als 3.5.0 statt 2.5.9. jsPDF lädt es nur für `html()`, das Vizfoo nicht verwendet; in der gebauten Datei steckt es nicht.
  - svg2pdf.js 2.2.4 → 2.9.0, passend zu jsPDF 4
  - image-size → 2.3.0 per `overrides` in `package.json`: PptxGenJS 3.12 führt image-size als Abhängigkeit, verwendet es in seinen Builds aber nicht. Die mitgelieferte PowerPoint-Bibliothek bleibt deshalb unverändert.
  - esbuild 0.24 → 0.28 (nur Entwicklung): Die Meldung betrifft den Entwicklungsserver, den der Build nicht nutzt; esbuild verdichtet nur den eigenen Code.
- PDF-Export mit beiden Editionen geprüft: Seitengröße, eingebettete Schrift, Text und Grafik wie bisher; Testsuite 47 von 47.

## 2.1.1 (28. November 2026)

Korrekturen, die beim Schreiben des Benutzerhandbuchs aufgefallen sind. Alle Funktionen von 2.1.0 bleiben; Projektdateien sind austauschbar.

### Verbessert

- **Excel-Export** schreibt eine echte Arbeitsmappe (.xlsx) statt einer XML-Datei mit Endung .xls: keine Warnung beim Öffnen, ein Blatt je Tabelle, Zahlen als Zahlen, und die Datei lässt sich über „Datei laden“ wieder einlesen. Schalter stehen in Excel und CSV als Ja/Nein beziehungsweise Yes/No.
- **PowerPoint:** Der Eintrittseffekt „Pfad entlanglaufen“ läuft als echter Animationspfad statt als Einblenden.
- **Sprachwechsel:** Eigene Texte bleiben beim Umstellen der Sprache der Grafiken unverändert, auch einzelne Wörter, die zufällig im Wörterbuch stehen (etwa „Ziel“). Übersetzt werden nur unveränderte Beispiel- und Vorgabetexte, das Beispielprojekt, Standardschritte und Einheiten.
- **p&c:** Der Auftrag „Storyline über alle Grafiken“ ordnet die Antwort den bestehenden Grafiken zu; „Texte und Reihenfolge übernehmen“ setzt Titel, Untertitel und Bildunterschriften und die neue Reihenfolge, Daten und Darstellung bleiben. Die Szenensprache nennt die Datenreihen richtig.
- **Darstellung wechseln** übernimmt Titel, Texte und Werte; Beispielinhalt ist dort nicht mehr voreingestellt. „Andere Form“ übernimmt zusätzlich Tempo, Haltezeit, Interaktion und, bei gleicher Schrittzahl, die Bildunterschriften; die Meldung sagt, was entfällt.
- **Modulbibliothek:** Die Suche gilt für alle Gruppen und zeigt die Treffer je Gruppe. Entfernte Bausteine und gelöschte Stände kommen über „Rückgängig“ in der Meldung zurück, auch bei offenem Dialog.
- **Risiko-Heatmap:** Ein Risiko lässt sich auch an seiner Nummer in eine andere Zelle ziehen.
- **Prüfung:** meldet schräge Zusatzlinien und -pfeile mit Korrektur; die Übersicht nennt alle Prüfungen.
- **Mehrere Grafiken ändern:** Ein wieder geleertes Feld nimmt die Änderung zurück, statt alle Werte zu leeren; gewolltes Leeren sagt der Platzhalter an.
- **Versionen:** Der Vergleich nennt lesbare Stellen statt interner Pfade; Zeitpunkte erscheinen in der Sprache der Oberfläche.
- **Kleinere Korrekturen:** neue Grafiken ohne Beispielinhalt ohne Kennzeichnung „Beispielwerte“; PNG-Export nennt die Pixelbreite passend zum Format; Befehlszeile bietet Datenblatt und andere Formen nur bei Grafiken mit Datentabelle an; Mac-Kürzel einheitlich mit ⌘; „Design“ statt „Gestaltung“ in Einstellungen und Dialogen; Beispiel für eigene Abkürzungen, das die Prüfung wirklich meldet; Hinweise im Reiter „Inhalt“ passend zur Bearbeitungsstufe; Fehlermeldung des Laders auf Deutsch oder Englisch.

## 2.1.0 (27. November 2026)

### Neu

- **Deutsch und Englisch.** Die gesamte Anwendung ist zweisprachig: Oberfläche, Dialoge, Kurzanleitung, Prüfregeln, Exporte und p&c. Alle 234 Module haben englische Namen, Feldbezeichnungen und Beispielinhalte (rund 11.600 Übersetzungen). Der Sprachknopf in der Kopfleiste stellt Oberfläche und Grafiken um; die Sprache der Grafiken lässt sich getrennt wählen. Zahlen, Einheiten und Beträge folgen der Sprache der Grafik (1.234,5 oder 1,234.5; „EUR 18.6m“). Der Wechsel ist ein Rückgängig-Schritt, unveränderte Beispieltexte kehren beim Zurückwechseln exakt zurück, eigene Texte bleiben unverändert. Die Empfängerfassung öffnet in der Sprache des Projekts.
- **Mehrere Vorlagen auf einmal.** In „Neue Grafik“ mehrere Vorlagen auswählen („Mehrere auswählen“, ⌘/Strg- und Umschalt-Klick, Leertaste) und gemeinsam anlegen. Projektvorlagen lassen sich kombinieren, einzelne Grafiken abwählen und zum laufenden Projekt hinzufügen; die Versionen bleiben erhalten.
- **Benutzerhandbuch und Kurzanleitung.** Neu geschrieben für 2.1: 27 Kapitel mit 54 Abbildungen, darunter Deutsch und Englisch, Arbeiten direkt auf der Grafik, Designs, p&c und alle 234 Module. Beide entstehen für jede Edition aus dem Kern, mit Abbildungen der jeweiligen App; die Kurzanleitung in der App verweist auf beide Dateien.
- **Grafiken per Ziehen ordnen.** Karten in der Grafikliste ziehen; eine Linie zeigt die Einfügestelle, ausgewählte Grafiken wandern gemeinsam, Esc bricht ab, Alt+Pfeil verschiebt mit der Tastatur.

### Verbessert

- **p&c-Übernahme.** Antworten von KI-Assistenten werden fehlertolerant gelesen: englische und gemischte Schlüssel, Modulnamen statt Schlüssel, viele Datenformen (Objektlisten, Tabellen, Reihen, Knoten und Kanten, Chart.js), Zahlen mit Einheiten in beiden Schreibweisen, Skalenwörter, Zeitabschnitte, Emoji-Ampeln, Quellenmarken, abgebrochene Antworten. Auswahl je Grafik, Übernahmebericht mit jeder Korrektur, Hinweis bei abweichender Antwortsprache. Anweisung, Wissensdatei und Aufträge auf Deutsch und Englisch. Auf 73 Testantworten steigt die korrekte Übernahme von 41,7 % auf 99,7 %.
- **Zuverlässigkeit.** Gut 80 Fehler behoben, darunter: Reiter „Schritte“ zeigte nach einem Grafikwechsel die vorige Grafik und beschädigte beim Bearbeiten die Daten; „Rückgängig“ in Meldungen nahm fremde Schritte zurück; Tastenkürzel wirkten hinter Dialogen; Sprachwechsel während der Wiedergabe; Doppelklick in der Empfängerfassung verfälschte englische Zahlen; verwaiste Lagebild-Kacheln; JSON-Import mit null Grafiken; Zahlen wie „3,2 Mio.“ wurden als 3 gelesen.
- **Module.** Die Waage neigt sich zur schwereren Seite, das Rechteck der Lorenzkurve verdeckt die Kurve nicht mehr, Beispieltitel passen zu ihren Daten, Prozentdifferenzen stehen in Prozentpunkten. 37 deutsche Beispielgrafiken haben sich dadurch gewollt verändert.
- **Prüfung.** Englische Prüfregeln für englische Inhalte; keine Fehlermeldung mehr bei bauartbedingt schrägen Linien; lesbare Bezeichnungen statt interner Pfade.
- **Build ohne npm.** Ein frischer Checkout oder das Quellcode-Paket baut wieder nur mit Python 3: Die Bibliotheksdateien in `source/vendor/*/dist` waren durch eine zu weite Regel in `.gitignore` nicht versioniert.

### Für Entwickler

- Sprachregeln, Helfer und Glossar in `LANGUAGES.md`; Wörterbücher in `source/src/i18n/`; Werkzeug `node tools/sprache.js vorlage|pruefen|ui`.
- Testsuite mit 47 Prüfungen je Edition, darunter Englisch für alle Module, Sprachwechsel und neun Teilprüfungen (`source/tests/teil-*.js`, p&c-Fallsammlung in `source/tests/pc-cases/`).
- Zusätzliche Stilblätter je Bereich in `source/src/styles/`.
- Handbuch-Generator in `manual/`: `bilder.js` nimmt die Abbildungen auf, `handbuch.py` erzeugt Handbuch und Kurzanleitung, `liefern.js` die p&c-Dateien und Beispielausgaben (siehe DEVELOPMENT.md).

### Prüfstand

| | Neutrale Edition | Zweite Edition (Prüfung des Kerns) |
|---|---|---|
| Automatische Prüfungen | 47 von 47 | 47 von 47 |
| Referenzbilder | 1.872 | 702 |
| p&c-Anweisung (Grenze 8.000 Zeichen) | 7.775 (Englisch 7.741) | 7.813 |

## 2.0.0

Ausgangsstand: Kern und Editionen getrennt, 234 Module.
