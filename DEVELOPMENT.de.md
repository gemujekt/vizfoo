# vizfoo: Weiterentwicklung

*English version: [DEVELOPMENT.md](DEVELOPMENT.md). Die deutschen Bezeichner im Code erklärt [GLOSSARY.md](GLOSSARY.md).*

Diese Anleitung beschreibt, wie vizfoo aufgebaut ist, wie Sie es bauen und testen, wie Sie neue Darstellungen (Module) ergänzen und wie Sie eine eigene Edition mit Ihrem Branding anlegen.

## Grundsatz: Kern und Edition

Der **Kern** (`source/src/`) enthält die gesamte Funktion, aber keine Marke: keine Farbwerte, keine Schriftnamen, keine Symbole, kein Logo. Alles Markenspezifische liefert eine **Edition**. Der Build bettet ihre Daten als `<script id="data-edition">` (Gestaltungen, Schriften, Symbolsätze, Logo, Vorgaben, Texte) und `data-symbole` (SVG der Symbole) in die HTML-Datei ein.

Daraus folgt für Beiträge zum Kern:

- Farben nur über Farbrollen der Gestaltung (`T.c.primary`, `T.series`, `T.grau.g100` …), nie als Hex-Wert.
- Schrift nur über `T.font` (`css`, `w()`, `face()`, `metrik`).
- Symbole nur über Begriffe (`cloud`, `server` …) oder `GS.ikonRef(name)`, nie über den Schlüssel eines bestimmten Symbolsatzes.
- Oberflächenfarben nur über CSS-Variablen (`var(--leit)`, `var(--g300)` …).
- Keine Bezeichner, Kommentare oder Texte mit Bezug zu einer bestimmten Marke.

## Inhalt des Repositorys

| Pfad | Inhalt |
|---|---|
| `source/build.py` | Build: setzt Kern und Edition zu einer HTML-Datei zusammen |
| `source/package.json`, `package-lock.json` | Abhängigkeiten mit festen Versionen |
| `source/src/` | Kern (siehe unten) |
| `source/assets/` | PDF-Schriften als Teilmengen (Inter, Liberation Sans; SIL OFL) |
| `source/vendor/` | Kopie der Bibliotheksdateien mit Lizenzen; erlaubt den Build ohne Internet |
| `source/tests/testsuite.js` | 50 automatische Prüfungen; Referenzbilder liegen je Edition in `<edition>/tests/referenz.json` |
| `source/tests/teil-*.js` | Teilprüfungen je Bereich (Oberfläche, Inspektor, Einfügen eigener Zahlen mit Rundlauf über alle Formen, Werkzeuge, p&c mit Fallsammlung in `tests/pc-cases/`, KI-Anbindung mit MCP-Server und Folienanteilen, Folien aus mehreren Teilen und Storyline, Module in beiden Sprachen, Generator für neue Formen, npm-Paket des MCP-Servers, Formseiten); die Testsuite ruft sie am Ende auf (`--ohne-teile` lässt sie weg) |
| `source/tools/` | `schrift-teilmenge.py` (Teilschriften für das PDF aus der vollen Inter, ohne weitere Pakete), `modulbild.js` (Module als PNG), `beispielbild.js` (Beispielprojekte zeichnen und prüfen), `sprache.js` (Wörterbuchvorlagen, Prüfung der englischen Fassung, Übersetzervorlage für weitere Sprachen), `new-form.js` (neue Form aus der Vorlage in `tools/form-template/` anlegen und entfernen), `geodaten.js` (Geodaten aus zwei Dateien von Natural Earth neu erzeugen), `lucide-uebernehmen.js` (Symbole der neutralen Edition), `vendor-pruefen.js` (vendor/ gegen npm), `sbom.js` (Stückliste), `ki-werkzeuge.js` (Werkzeugliste des MCP-Servers aus dem Build), `mcp-paket.js` (npm-Paket `vizfoo-mcp` und MCP Bundle `.mcpb`, `npm run mcp:pack`; `--set-version` trägt die Version in `mcp/` ein, `--check` vergleicht), `catalog.js` (Formenkatalog als `dist/catalog.json`), `form-pages.js` (statische Seite je Form auf Englisch und Deutsch für GitHub Pages, `npm run site:forms`) |
| `mcp/` | lokaler MCP-Server `vizfoo-mcp.js` (Node.js, ohne Abhängigkeiten), Werkzeugliste `werkzeuge.json` (erzeugt mit `node tools/ki-werkzeuge.js`), Anleitung `README.md` |
| `.github/` | Workflows (`ci.yml`, `release.yml`, `scorecard.yml`), Dependabot, Vorlagen für Fehlerberichte, Wünsche und Pull Requests |
| `editions/neutral/` | neutrale Edition, Standard für Build und Tests |
| `manual/` | Generator für Benutzerhandbuch und Kurzanleitung: `handbuch.py`, Kapitel in `chapters/*.py`, englisch in `chapters-en/*.py`, Abbildungen per `bilder.js`, Begleitdateien (p&c, Beispiele) per `liefern.js` |
| `pages/` | Dateien, die der Release unverändert ins Hauptverzeichnis der Website kopiert, etwa die Bestätigungsdatei der Google Search Console (siehe `pages/README.md`) |

## Bauen

Ohne Internet und ohne npm (nur Python 3):

```
cd source
python3 build.py                                  # neutrale Edition → ../dist/vizfoo.html
python3 build.py --edition ../../meine-edition    # andere Edition → Ausgabe laut edition.json
python3 build.py --edition … --ausgabe ziel.html  # Ausgabedatei überschreiben
```

Der Build nimmt die Bibliotheken aus `vendor/`. Ohne esbuild bleibt der eigene Code unverdichtet; die Datei wird etwas größer und funktioniert gleich.

Mit npm (empfohlen für die Entwicklung, verdichtet den Code und bringt Playwright für die Tests):

```
cd source
npm install
npx playwright install chromium
npm run build
```

Liegt `node_modules` vor, nimmt der Build die Bibliotheken von dort, sonst aus `vendor/`.

## Testen

```
npm test                                   # neutrale Edition, 50 Prüfungen, einige Minuten
node tests/testsuite.js --edition ../../meine-edition
npm run test:schnell                       # ohne Video, GIF und Bildvergleich (englisch: npm run test:quick)
npm run test:referenz                      # Referenzbilder nach gewollten Gestaltungsänderungen neu anlegen (test:reference)
node tests/teil-m1.js                      # eine einzelne Teilprüfung
node tests/teil-regelwerk.js --lang        # Regelwerk mit zehnmal so vielen Zufallsläufen
```

Jeder npm-Befehl hat einen englischen Namen neben dem deutschen: `test:quick` (`test:schnell`), `test:reference` (`test:referenz`), `check:vendor` (`pruefen:vendor`), `symbols:lucide` (`symbole:lucide`); dazu `new:form` für neue Formen.

Die Suite lädt das Studio und baut alle Module in allen Gestaltungen der Edition. Sie vergleicht sie mit den Referenzbildern und prüft auf Textüberlauf. Sie exportiert in alle Formate und prüft die Dateisignaturen. Sie spielt die PowerPoint-Klickfolge aller Module gegen die Schrittbilder des Studios nach. Außerdem prüft sie das Empfänger-HTML unter der Sicherheitsrichtlinie, Speichern und Wiederladen, die Übernahme aus p&c und den Excel-Import.

Nach jeder Änderung an einem Modul: `npm run build`, dann `node tools/modulbild.js <schluessel> [gestaltung] 1600` (Bild in `source/module-images/`) ansehen, in jeder Gestaltung wiederholen, dann `npm run test:referenz` und `npm test`. Prüfen Sie Änderungen am Kern zusätzlich mit mindestens einer zweiten Edition.

Neue oder geänderte Texte brauchen eine englische Fassung (siehe [LANGUAGES.de.md](LANGUAGES.de.md)): Oberflächentexte mit `GS.t`, Texte in Grafiken mit `B.t`, Module über `node tools/sprache.js vorlage <moduldatei.js>` und `node tools/sprache.js pruefen <moduldatei.js>`. Die Testsuite prüft alle Module auch auf Englisch (Aufbau, Überläufe, fehlende Übersetzungen) und den Sprachwechsel.

## Editionen

Eine Edition ist ein Ordner mit `edition.json`. Pfade darin sind relativ zum Edition-Ordner. Mit `kern:` beginnen sie in `source/`, mit `npm:` in `node_modules/` beziehungsweise `vendor/`.

### edition.json

```json
{
  "schema": "vizfoo-edition/1",
  "id": "meine",
  "name": "vizfoo",
  "beschreibung": "Text für <meta name=description>",
  "ausgabe": "dist/vizfoo.html",
  "logo": "logo.svg",
  "favicon": "favicon.svg",
  "oberflaeche": "interface.css",
  "gestaltungen": "designs.json",
  "symbole": "symbols/symbols.json",
  "webschriften": [{ "familie": "Inter", "schnitt": 400, "datei": "npm:@fontsource/inter/files/inter-latin-400-normal.woff2" }],
  "pdfschriften": { "Inter": { "normal": "kern:assets/Inter-400Regular-subset.ttf", "bold": "kern:assets/Inter-600SemiBold-subset.ttf" } },
  "vorgaben": { "gestaltung": "hell", "klassifizierung": "intern" },
  "pruefung": { "abkuerzungen": "ABC XYZ" },
  "texte": { "symbolbibliothek": "Symbolbibliothek", "produktImSatz": "vizfoo" }
}
```

| Feld | Bedeutung |
|---|---|
| `name` | Name in Kopfleiste und Fenstertitel |
| `logo` | SVG ohne `width`/`height`, erscheint 26 × 26 px in der Kopfleiste |
| `favicon` | SVG mit `xmlns`; ohne Angabe wird das Logo verwendet |
| `oberflaeche` | CSS, das nach `app.css` eingefügt wird; überschreibt die Token in `:root` |
| `webschriften` | Schriften für Bildschirm und Textmessung, eingebettet als WOFF2 |
| `pdfschriften` | TTF-Dateien je Familie für die PDF-Einbettung (`normal`, `bold`) |
| `vorgaben.gestaltung` | Gestaltung für neue Projekte; ohne Angabe die erste |
| `vorgaben.sprache` | Sprache der Oberfläche beim ersten Start (`de` oder `en`), solange im Browser keine Wahl gemerkt ist; ohne Angabe gilt die Sprache des Browsers (Deutsch bei `de*`, sonst Englisch) |
| `pruefung.abkuerzungen` | zusätzliche zulässige Versalwörter, durch Leerzeichen getrennt |
| `format` | Kennung des Projektformats in gespeicherten Dateien und Antworten der KI-Brücke (Standard `vizfoo`; `vizfoo` und `vizpat` werden immer gelesen) |
| `texte` | Beschriftungen, die je Edition abweichen dürfen: `symbolbibliothek`, `assistent` (Name der KI-Brücke, Standard „p&c“), `produktImSatz` (Name im Fließtext, z. B. „vizfoo“ oder „das Studio“), `hilfeHinweis` (Kasten in der Kurzanleitung); englische Fassungen unter `texte.en` mit denselben Schlüsseln |

### designs.json

```json
{
  "schriften": {
    "inter": {
      "css": "Inter, Arial, sans-serif", "pdf": "Inter", "pdfErsatz": "helvetica", "lh": 1.22,
      "metrik": { "asc": 0.96875, "desc": 0.2421 },
      "schnitte": [
        { "ab": 600, "css": 600, "office": "Inter SemiBold" },
        { "ab": 0, "css": 400, "office": "Inter" }
      ]
    }
  },
  "gestaltungen": [
    { "id": "hell", "name": "Hell", "kurz": "Hell", "dark": false, "symbolsatz": "lucide", "schrift": "inter",
      "c": { "bg": "#FFFFFF", "text": "#16181D", "primary": "#0B6E79", "…": "…" },
      "series": ["…"], "seq": ["…"], "seq2": ["…"], "div": ["…"], "risk": ["…"],
      "status": { "gut": "…", "warnung": "…", "kritisch": "…", "offen": "…", "info": "…" },
      "grau": { "g100": "…", "g150": "…", "g200": "…", "g300": "…", "g400": "…", "g800": "…", "g1000": "…" },
      "themeXml": { "dk1": "16181D", "lt1": "FFFFFF", "dk2": "0B6E79", "lt2": "F1F3F6", "acc": ["…"], "hl": "…", "fhl": "…" } }
  ]
}
```

- **Schrift**: `metrik` sind Ober- und Unterlänge als Anteil der Schriftgröße; sie bestimmen die Grundlinie. `schnitte` ordnen ein angefordertes Gewicht (ab `ab`) dem CSS-Gewicht und dem Office-Schriftnamen zu. Mit `officeFett: true` wird in PowerPoint zusätzlich fett gesetzt. `pdf` nennt die Familie aus `pdfschriften`; fehlt sie, gilt `pdfErsatz`.
- **Farbrollen `c`**: `bg`, `text`, `muted`, `subtle`, `line`, `lineStrong`, `achse`, `panel`, `panel2`, `panel3`, `flaeche`, `primary`, `primaryDark`, `onPrimary`, `accent`, `accentText`, `accentSoft`, `title`, `focus`, `compare`, `context`, `pos`, `neg`, `posText`, `negText`, `grenze`, `hinweis`. Textrollen brauchen auf `bg`, `panel2` und `flaeche` einen Kontrast von mindestens 4,5:1.
- **Paletten**: `series` für Datenreihen, `seq`/`seq2` sequenziell, `div` divergierend, `risk` für Risikomatrizen, `status` für Ampeln.
- **`grau`**: neutrale Grautöne heller Gestaltungen. Ohne Angabe werden sie aus den Farbrollen abgeleitet.
- **`themeXml`**: Farbschema der PowerPoint-Datei (ohne `#`).
- **`en`**: optional `{ "name": …, "kurz": … }`, englischer Anzeigename der Gestaltung; ohne Angabe übersetzt das Wörterbuch den deutschen Namen.

### symbols/symbols.json

```json
{
  "begriffe": { "cloud": "Cloud, Cloud-Dienst", "server": "Rechenzentrum, Server", "…": "…" },
  "oberflaeche": { "satz": "lucide", "zuordnung": { "save": "save", "close": "x", "…": "…" } },
  "saetze": [
    { "id": "lucide", "name": "Symbolbibliothek", "datei": "symbols/lucide.json", "format": "svg-meta",
      "art": "linie", "viewBox": "0 0 24 24", "strich": "1.75", "auswahl": true,
      "begriffe": { "cloud": "cloud", "server": "server", "…": "…" } }
  ]
}
```

- **`begriffe`**: Wortschatz der Module und der KI-Brücke (Schlüssel) mit Anzeigenamen. Die Module verwenden nur diese Begriffe. Eine Edition sollte alle Begriffe der neutralen Edition abdecken.
- **Satz**: `art` ist `linie` (Strichsymbole mit `currentColor`) oder `flaeche` (Flächensymbole). Bei Flächensymbolen nennt `platzhalter: { "leit": "#…", "akzent": "#…" }` die Farben im SVG, die beim Einfärben ersetzt werden. `begriffe` ordnet jedem Begriff einen Schlüssel des Satzes zu. Mit `ersetzbar: true` werden Symbole des Satzes in Gestaltungen mit anderem Satz durch deren Fassung ersetzt. `auswahl: true` zeigt den Satz in der Symbolauswahl.
- **Formate der Datei**: `svg-meta` = `{"svg": {schluessel: svg}, "meta": [[schluessel, name, schlagworte], …]}`, `begriffe` = `{schluessel: {"b": name, "svg": svg}}`, sonst `{schluessel: svg}`.
- **`oberflaeche`**: Satz für die Symbole der Bedienoberfläche. `zuordnung` ordnet die Namen, die der Kern verwendet (`save`, `close`, `chevron-small-left` …), den Schlüsseln zu; alternativ bildet `muster` (zum Beispiel `"system/{name}"`) den Schlüssel. Die vollständige Liste der Namen steht in `editions/neutral/symbols/symbols.json`.
- Referenzen in Projekten: Begriff (`cloud`), `<satz>:<schluessel>` oder nur `<schluessel>`.

### interface.css

Überschreibt die Token aus `source/src/app.css`:

```css
:root {
  --leit: #0B6E79; --leit-700: …; --leit-500: …; --leit-400: …; --leit-300: …; --leit-200: …; --leit-100: …;
  --pos: …; --pos-text: …; --neg: …; --neg-text: …; --warn: …; --warn-text: …; --warn-100: …; --fokus: …;
  --text: …; --g800: …; --g700: …; --g600: …; --g500: …; --g400: …; --g300: …; --g200: …; --g100: …; --weiss: #FFFFFF;
  --praes-bg: …;
  --font: Inter, Arial, sans-serif;
}
```

### Neue Edition anlegen

1. `editions/neutral` in einen eigenen Ordner oder ein eigenes Repository kopieren.
2. `id`, `name`, `logo.svg`, `favicon.svg` anpassen.
3. Farben in `designs.json` und `interface.css` setzen und die Kontraste prüfen.
4. Optional eigene Schriften (`webschriften`, `pdfschriften`) und einen eigenen Symbolsatz einbinden.
5. `python3 build.py --edition <ordner>`, dann `node tests/testsuite.js --edition <ordner> --referenz` und `node tests/testsuite.js --edition <ordner>`.

## Beispielprojekte

Mitgelieferte Projekte mit je zehn Grafiken; das mit dem kleinsten Rang erscheint beim ersten Start, alle stehen unter „Weitere Funktionen“, „Beispielprojekte …“.

- Ein Projekt ist eine Datei `source/src/examples/<id>.js`, die sich mit `GS.Beispiele.add({ id, rang, titel, kurz, module, grafiken(H) })` anmeldet (`source/src/27-beispiele.js`). Die Helfer `H.neu(modul, { titel, untertitel, quelle, felder, daten, perioden })` und `H.ut(grafik, [[titel, text], …])` legen Grafiken und Bildunterschriften an; Texte laufen über das Modulwörterbuch.
- Englische Texte stehen in `source/src/i18n/en-beispiel-<id>.js`: Titel und Kurztext allgemein, alle Texte der Grafiken je Modul. Gleiche deutsche Texte müssen in allen Projekten gleich übersetzt sein.
- Prüfen: `node tools/beispielbild.js <id> [de,en] [ordner] [html]` zeichnet jede Grafik als PNG und meldet Schritte, Warnungen, Überläufe, fehlende Übersetzungen und eine falsche Zahl von Bildunterschriften. Kleine Kacheln im Lagebild zusätzlich im Bild ansehen; nicht jede Überlappung gilt als Überlauf.
- `VIZFOO_BEISPIELE=<id>,<id> python3 build.py` baut nur diese Projekte ein, etwa um mehrere Projekte nebeneinander zu entwickeln (mit `--ausgabe` in getrennte Dateien).
- Titel und Bildunterschriften müssen zu den Daten passen; Zahlen darin nachrechnen. Alle Daten sind erfunden und tragen „Beispieldaten“ in der Quelle.

## Benutzerhandbuch

Handbuch und Kurzanleitung entstehen für jede Edition aus dem Kern, mit Abbildungen der gebauten App. Abbildungen sind nicht versioniert (`manual/images/` der Edition), sie entstehen neu:

```
cd source
python3 build.py [--edition …]
node ../manual/bilder.js [--edition …]        # Abbildungen nach <edition>/manual/images/
node ../manual/bilder.js --sprache en         # englische Abbildungen nach <edition>/manual/images-en/
cd ../manual
python3 handbuch.py [--edition …]               # alle Sprachen der Edition neben der App: englisch „<Name>-User-Guide.html“
                                                # und „<Name>-Quick-Guide.html“, deutsch „<Name>-Benutzerhandbuch.html“ und
                                                # „<Name>-Kurzanleitung.html“ (Kapitel: chapters/, englisch chapters-en/)
python3 handbuch.py [--edition …] --pruefen     # fehlende Abbildungen, Verweise, Platzhalter, Geviertstriche
cd ../source
node ../manual/liefern.js [--edition …] --ziel <ordner>   # p&c-Anweisung und Modulkatalog (DE/EN), Beispielausgaben
```

Die Kapitel stehen in `manual/chapters/*.py` (Aufrufe von `kap(id, titel, html)`, Abbildungen über `bild(name, alt, …)`). Der Text ist editionsneutral; Platzhalter wie `§NAME§`, `§DATEI§`, `§SYMBOLE§`, `§GESTALTUNGEN§` füllt der Generator aus `edition.json`, `designs.json` und der optionalen `<edition>/manual/manual.json` (Beschreibung der Gestaltungen, zusätzliche Gestaltungsregeln, Farben und Schrift des Handbuchs, Befehle für das Kapitel „Für Betreuende“). Eine Edition kann mit `<edition>/manual/zusatz.py` (englisch `zusatz-en.py`) eigene Kapitel ergänzen. Die englische Fassung steht in `manual/chapters-en/*.py` mit denselben Kapiteln, Kennungen und Abbildungsnamen; `"sprachen": ["en", "de"]` in `manual.json` erzeugt beide, ohne Angabe entsteht nur die deutsche. Nach Änderungen an der Oberfläche Abbildungen in beiden Sprachen neu aufnehmen und betroffene Kapitel in beiden Fassungen anpassen.

## Aufbau der Laufzeit

Die HTML-Datei enthält gzip-komprimierte Teile in `<script type="application/x-gs-gzip">`. Ein kleiner Lader entpackt sie beim Öffnen in fester Reihenfolge: Symbole, d3, elkjs, `gs-core`, `gs-studio`, Office-Bibliotheken, Medienbibliotheken. Die Edition-Daten liegen unkomprimiert in `data-edition`. Eine Inhaltssicherheitsrichtlinie erlaubt nur den Lader und die entpackten Teile (SHA-256). Office- und Medienbibliotheken werden bei Bedarf nachgeladen; Exporte warten darauf (`E.warte`).

| Datei in `src/` | Aufgabe |
|---|---|
| `00b-sprache.js` | Sprachen: `GS.t`, `GS.tn`, `GS.tm` (Oberfläche), `GS.tg`, `GS.tmg`, `B.t` (Inhalt der Grafiken), Wörterbücher, Beispiele je Sprache (`GS.beispielVon`), Übersetzung unveränderter Beispieltexte beim Sprachwechsel; Regeln in `LANGUAGES.de.md` |
| `00-core.js` | Grundfunktionen: Zahlen und Formate (`GS.fmt`, `GS.fmtS`, `GS.mitEinheit`), Farben und Kontrast (`GS.mix`, `GS.auf`, `GS.kontrast`), Edition und Gestaltungen (`GS.EDITION`, `GS.THEMES`, `GS.STANDARD`), Symbolsätze (`GS.iconRef`, `GS.ikon`), Textmessung und Umbruch (`GS.wrap` mit weichen Trennstellen) |
| `01-szene.js` | Szenenmodell und Builder `B` (`rect`, `circle`, `ellipse`, `line`, `poly`, `path`, `text`, `icon`, `image`), Modulregister `GS.modul`, Gruppen `GS.GRUPPEN`, `GS.resolve` |
| `02-render.js` | Ausgabe als SVG und Canvas |
| `03-anim.js` | Zeitplan der Animation (`GS.Zeitplan`), Schritt- und Endbilder |
| `04-rahmen.js` | Achsen und Skalen (`GS.lin`, `GS.band`, `GS.nice`, `GS.wertAchse`, `GS.katAchse`), Karten und Badges |
| `10-…19b-m-*.js` | Module, thematisch auf Dateien verteilt; die Gruppe in der Bibliothek legt jedes Modul selbst fest (`gruppe`, siehe `GS.GRUPPEN`) |
| `10b-m-verlaeufe.js`, `10c-m-anteile.js`, `17b-m-topo.js`, `19c-m-vorlagen.js` | Erweiterung um 35 Module: Datenlandschaft mit Höhenlinien (`topo`, Marching Squares in `GS.A.konturen`), Verteilungsformen, Verläufe im Detail, Anteile und Flüsse, Netze, Status und Bewertung |
| `10d-m-einblicke.js`, `19d-m-einblicke.js` | 15 Module mit eigener Auswertung: Themenfluss, Renditedreieck (annualisierte Rendite je Zeitraum), UpSet, Konversionstrichter, Bilanzstruktur mit Kennzahlen, Quantil-Punktdiagramm (Umkehrfunktion der Normalverteilung), Verweildauer (Kaplan-Meier), verbundene Streuung, Cluster-Heatmap (hierarchische Gruppierung mit mittlerem Abstand), Kachelkarte (`KARTEN`: Bundesländer, EU), Fischgräte, Wertstrom, Durchlaufzeiten mit Perzentilen, Fehlerbaum (UND/ODER durchgerechnet), Wardley-Karte. Die Datenspalte `periode` ist im Kern für Perioden reserviert und darf in eigenen Modulen nicht anders verwendet werden |
| `10e-m-evidenz.js`, `10f-m-modelle.js`, `10g-m-erklaeren.js`, `10h-m-produkt.js`, `10i-m-wachstum.js`, `19e-m-entscheiden.js` | 30 Module aus Forschung und Produktpräsentation: Evidenz und Unsicherheit, Modellgüte, Erklären mit Formwandel, Produkt und Wachstum, Märkte, Prozesse und Gremien |
| `19f-m-entscheiden.js`, `19g-m-abwaegen.js`, `19h-m-beschliessen.js` | 15 Module für Entscheidungsvorlagen: Herleitung, Steckbrief, Muss-Kriterien, Kriteriengewichte, Empfehlung, Annahmen, Kipppunkte, Risiken je Option, Kosten und Nutzen, Szenarien, Kosten des Abwartens, Abhängigkeiten, Beschlussantrag, Mitzeichnung, nächste Schritte. Gemeinsame Bausteine in `GS.E` (`pille`, `kern`, `haken`, `kreuz`, `kopf`) |
| `10j-m-maerkte.js`, `10k-m-zeitraffer.js`, `17c-m-muster.js`, `19j-m-netze.js`, `19k-m-steuern.js` | 10 besondere Darstellungsformen: Kerzen mit gleitenden Durchschnitten, Q-Q-Diagramm, Rangfolge im Zeitraffer, Marey-Diagramm, Nightingale-Rose, Einflussmatrix nach Vester, Netzwerkanalyse (Louvain, Zwischenzentralität, Schnittknoten), Kreiskartogramm, Fieberkurve der kritischen Kette, morphologischer Kasten. Kraftlayouts mit d3-force deterministisch über eigenen Pseudozufall |
| `10l-m-karten.js`, `10m-m-zeit.js` | 10 Module redaktioneller Infografik: Ströme zwischen Orten, Entfernungsringe (Großkreis), bivariate Kachelkarte, Höhenvergleich, Füllform, Prognosen gegen das Ist, Takt, Zeitraffer auf einen Tag, 24-Stunden-Uhr, Blasenleiste. Gemeinsame Ortstabelle `ORTE` mit Koordinaten in `10l`, Zeithilfen (`uhr`, `datum`, `sig`) in `10m` |
| `09-geo.js`, `09b-geo-daten.js`, `10n-m-laender.js` | Länder und Kontinente: Kartenkern `GS.GEO` (Gebiete, Namenserkennung mit Vorschlag, flächentreue Projektionen, Ausschnitte mit Nebenkarten, Umrisse, Globus), Geodaten aus `tools/geodaten.js`, sechs Module: Flächenkarte, Mengen, Anteile, Verläufe, Umrisse, Länderprofil. Neue Kartenformen nehmen `GS.GEO.karte(gebiet, box)` und zeichnen je Land eine eigene Form |
| `19l-m-felder.js`, `19n-m-betrieb.js`, `19o-m-nachhaltigkeit.js` | Betrieb und Lieferkette, Nachhaltigkeit und Energie: gemeinsame Bausteine `GS.TF` (Achsen, die ihre Beschriftung ausdünnen, Schraffur, Kernsatz) und 30 Module |
| `14-szene-frei.js` | freie Szene und Lagebild-Komposition |
| `20-player.js` | Abspielen, Schritte, Zeitregler |
| `20d-zeichenschutz.js` | Obergrenzen unmittelbar vor dem Zeichnen (Zahlen, Texte, Zeilen, Listen), Platzhalter für unbekannte Formen, Merker gegen Hänger |
| `20a-annahme.js`, `20b-regelwerk.js`, `20c-buch.js` | Annahme, Regelwerk und Buch für [gemeinsames Arbeiten](#gemeinsam-arbeiten); reine Rechnung, läuft auch in Node |
| `21-app.js` | Oberfläche, Projekt, Vorlagen (`A.VORLAGEN`), Inhalt der gespeicherten Datei (`A.standDatei`, `A.serialisieren`) |
| `21b-sprache.js` | Sprachwechsel der Anwendung: Oberfläche und Sprache der Grafiken gemeinsam oder getrennt, ein Rückgängig-Schritt |
| `21c-sicherung.js` | automatische Sicherung im Browser (IndexedDB); Wiederherstellen arbeitet ein |
| `21d-anschluss.js` | macht aus jedem `A.commit` ein Paket, Rückgängig und Wiederholen, arbeitet fremde Änderungen ein |
| `i18n/*.js` | Wörterbücher (Englisch) je Bereich und Moduldatei; Vorlagen mit `node tools/sprache.js vorlage <moduldatei.js>` |
| `forms/*.js` | neue Formen, je Datei eine; Wörterbücher daneben als `<schluessel>.en.js`; der Build bindet sie ohne Eintrag in `KERN` ein |
| `styles/*.css` | zusätzliche Stilblätter je Bereich, nach `app.css` geladen |
| `22-inspektor.js` | Reiter Inhalt, Daten, Schritte, Gestaltung, Symbolauswahl |
| `24-sammel.js` | Mehrere Grafiken ändern: Änderungsarten (`GS.Sammel.ARTEN`), Suchen und Ersetzen nur in freien Texten, Assistent in drei Schritten, Anwenden als ein Rückgängig-Schritt |
| `25-design.js` | Eigene Designs: Generator aus Markenfarben (`GS.Design.erzeugen`, Lesbarkeit über OKLCH-Helligkeit bei gleichem Farbton), Prüfung (Kontrast, Unterscheidbarkeit, Farbsehschwäche), Import aus Farbcodes, PowerPoint-Vorlage, Bild und Designdatei (`vizfoo-design/1`), Auswahlmenü und Editor. Designs liegen in `meta.designs` des Projekts, `GS.theme()` findet sie über `GS.designQuelle`; der Browser merkt sie zusätzlich unter „Meine Designs“ |
| `23-pruefung.js` | Prüfregeln (Schreibregeln, Kontrast, Mindestgröße, Überlauf, schräge Verbinder, Abkürzungsliste `P.ABK`) |
| `29-fassungen.js`, `29b-datei.js` | Zwei Fassungen und Entferntes; Speichern mit Vereinen, Fassung einarbeiten, gemeinsame Datei, bereinigte Kopie |
| `30-export.js` | SVG, PNG, PDF, PowerPoint (Animation auf einer Folie oder Morph je Schritt), draw.io, CSV, Excel, JSON, HTML, GIF, WebM, MP4 |
| `40-copilot.js` | KI-Brücke p&c: Anweisung, Wissensdatei, Aufträge, Übernahme mit Prüfbericht |
| `41-ki.js` | KI-Anbindung: Werkzeuge (`GS.KI.WERKZEUGE`) für mitgebrachte KI-Anwendungen, erreichbar über den lokalen MCP-Server (Brücke), `window.vizfoo`, WebMCP und den Dialog „KI-Anbindung“ |
| `app.css` | Oberfläche mit neutralen Standard-Token |

## KI-Anbindung

`41-ki.js` definiert die Werkzeuge einmal (`werkzeug(name, beschreibung, eigenschaften, pflicht, fn)`); jedes liefert `{ daten }`, `{ text }`, `{ bild }` oder `{ datei }`, Fehler entstehen mit `fehler('…')` und kommen als `{ fehler }` zurück. `GS.KI.aufruf(name, argumente)` führt Aufrufe nacheinander aus. Änderungen am Projekt laufen über `A.commit`, damit der Anwender sie zurücknehmen kann; Inhalte der KI gehen durch das tolerante Lesen der KI-Brücke (`CP.lesen`).

Vier Wege nutzen diese Werkzeuge: der MCP-Server (`mcp/vizfoo-mcp.js`) über die Brücke `GS.KI.bruecke` (Langabfrage an den Pfad aus `<meta name="vizfoo-bruecke">`, den nur der Server in die ausgelieferte Seite setzt), `window.vizfoo` für Agenten mit Skriptzugriff, WebMCP (`document.modelContext.registerTool`) und der Dialog `GS.KI.dialog`.

Regeln für Änderungen:

- Namen der Werkzeuge und Schlüssel folgen dem Projektformat (deutsch), Beschreibungen für die KI sind englisch und nennen weder Produkt noch Edition, damit `mcp/werkzeuge.json` für jede Edition gilt.
- Nach Änderungen an Werkzeugen: `npm run build`, dann `node tools/ki-werkzeuge.js`; `node tests/teil-ki.js` prüft die Übereinstimmung, die Werkzeuge in der Seite und den Server bis in die geöffnete Seite.
- Der Server bekommt keine Werkzeuge für Dateien, Befehle oder das Netz; er schreibt nur Exporte in den Exportordner und prüft `Host` und `Origin` jeder Anfrage.
- Die direkt geöffnete Datei baut keine Verbindung auf: Die Brücke startet nur mit dem Meta-Element und unter `http:`; die Sicherheitsrichtlinie der Datei lässt ohne die Ersetzung durch den Server (`connect-src 'self'`) keinen Abruf zu.

<a id="gemeinsam-arbeiten"></a>
## Gemeinsam arbeiten

Ein Regelwerk führt Dateien derselben Präsentation zusammen, ohne Server.

| Teil | Aufgabe |
|---|---|
| **Regelwerk** (`20b-regelwerk.js`) | `R.ableiten(vorher, nachher)` leitet aus zwei Projekten kleine Änderungen (`ops`) ab, `R.anwenden(S, paket)` wendet sie an. Dieselben Pakete in derselben Reihenfolge ergeben überall denselben Stand. |
| **Annahme** (`20a-annahme.js`) | Prüft fremde Pakete und Stände grob: Pfade, Größen, Arten von Werten. Wertebereiche einzelner Formen gehören in den Zeichenschutz (`20d-zeichenschutz.js`), der den Stand nie ändert. |
| **Buch** (`20c-buch.js`) | Ausgangsstand und Pakete, jedes mit Stempel (Fenster, Zähler) und logischer Uhr. `B.vereinen` legt die Pakete zweier Dateien zusammen, ordnet sie nach Uhr und Fenster und spielt sie nach. Ab 4.000 Paketen oder rund 2 Millionen Zeichen wandert die ältere Hälfte in den Ausgangsstand. |
| **Anschluss** (`21d-anschluss.js`) | `A.commit` bleibt der einzige Weg, das Projekt zu ändern. Das Paket entsteht aus dem Unterschied, Module und Dialoge brauchen dafür nichts Eigenes. |

**Die Regeln in Kürze**

- Jede Änderung nennt den Wert, den die Person gesehen hat. Stimmt er noch, gilt sie. Stimmt er nicht mehr, werden Text und Zahl zur zweiten Fassung (`S.fass`), bei Einstellungen wie Farbe oder Lage gilt der letzte Wert (`R.istInhalt` unterscheidet beides).
- Entferntes liegt im Korb (`S.korb`) und nimmt später eintreffende Änderungen weiter an.
- Ein Formwechsel gilt ganz oder gar nicht; jede Form einer Grafik trägt eine eigene Nummer.
- Rückgängig ist die Umkehrung der eigenen Änderung und lässt stehen, was andere seither geändert haben.
- Ohne gemeinsames Buch (Dateien aus 2.8.1 und älter, Empfängerfassungen) steht jede Abweichung als zweite Fassung daneben, und nichts gilt als gelöscht.

**Das Buch in der Datei:** `app-state` enthält `buch` neben `projekt`. Wurde das Projekt von Hand oder durch ein Werkzeug geändert, zählt das Projekt, und der Unterschied wird im Buch nachgetragen. Ältere Fassungen übergehen das Feld und lassen es beim Speichern weg. Das Buch enthält frühere Werte und Entferntes; `B.uebergeben` erzeugt die bereinigte Kopie ohne beides.

**Regeln für Änderungen am Code**

- Ändern Sie `A.p` nur in `A.commit`. Tritt ein anderes Projekt an dieselbe Stelle, geben Sie `neuesProjekt: true` mit; sonst gälte beim Zusammenführen alles Alte als gelöscht.
- Merken Sie sich über eine Pause hinweg keine Zeilen- oder Foliennummern, denn andere können sie verschoben haben. Nehmen Sie die Kennungen.
- Fremde Änderungen werden in die vorhandenen Objekte von `A.p` eingearbeitet, Inhalte können sich also zwischen zwei Ereignissen ändern. Holen Sie eine Grafik mit `A.g()` neu, statt sie aufzuheben. Die Grafik, in der jemand gerade schreibt oder zieht, bleibt solange unberührt (`N.gehalten`).
- Anwenden und Annehmen müssen in jeder Fassung mit derselben Nummer dasselbe ergeben: kein Datum, kein Zufall, keine Sprache.

**Nummer des Regelwerks:** `NUMMER` in `20b-regelwerk.js` (zurzeit 1) steigt, sobald dieselben Pakete einen anderen Stand ergäben oder die Annahme anders entschiede. Sie steigt nicht für neue Formen, Texte, die Oberfläche oder den Zeichenschutz. Das bewirkt die Nummer:

- Eine Datei mit höherer Nummer wird weder zusammengeführt noch überschrieben. vizfoo bittet darum, die neuere Datei zu öffnen und dort einzuarbeiten.

**Tests**

| Teilprüfung | Prüft |
|---|---|
| `teil-regelwerk.js` | Regelwerk und Buch in Node: Zufallsläufe mit unabhängigem Schiedsrichter (`hilfen/zufall-gemeinsam.js`), Gegenproben, die auffallen müssen, Einzelfälle. Braucht keinen Build. |
| `teil-anschluss.js` | Jede Änderung in der Anwendung ergibt ein Paket, das das Projekt genau wiedergibt, für jede Form |
| `teil-fassungen.js` | Speichern, Zusammenführen, zwei Fassungen, Entferntes, bereinigte Kopie und Sicherung mit echten Dateien in mehreren Fenstern |

## Folienanteile

Formate mit `folie` in `GS.FORMATE` (halb, zweidrittel, drittel, halb-quer, viertel) füllen einen Teil einer 16:9-Folie. `GS.folienPlatz(g)` liefert Folie, Lage, Platz und Maßstab; `GS.formatGr(g)` die Fläche, auf der das Modul aufbaut (Anteil geteilt durch den Maßstab `g.massstab`). Module brauchen dafür nichts Eigenes: Sie bauen wie in jedem Format auf `B.W` × `B.H`. Nur der PowerPoint-Export rechnet um (`E.pptxFolie` mit Versatz und Maßstab, Bewegungspfade in Anteilen der ganzen Folie).

## Ein neues Modul anlegen

Der kürzeste Weg ist der Formenordner: `npm run new:form -- <schluessel> --group <gruppe>` legt `src/forms/<schluessel>.js` mit einem lauffähigen, kommentierten Beispiel und `src/forms/<schluessel>.en.js` mit den englischen Texten an, baut, zeichnet ein Vorschaubild und meldet Überläufe, fehlende Übersetzungen und die Länge der p&c-Anweisung. `npm run new:form -- --remove <schluessel>` entfernt beides wieder. Der Build bindet alle Dateien in `src/forms/` alphabetisch nach den übrigen Modulen und vor `14-szene-frei.js` ein, ihre Wörterbücher (`<schluessel>.<sprache>.js`) nach allen anderen; gemeinsame Listen bleiben unberührt. Ohne Dateien im Ordner ist `dist/vizfoo.html` bitgleich. `tests/teil-neue-form.js` prüft den Weg vom Anlegen bis zum Entfernen. Die Schritt-für-Schritt-Anleitung auf Englisch steht in [CONTRIBUTING.md](CONTRIBUTING.md#your-first-form-in-30-minutes).

Für Module im Kern (thematische Dateien unter `src/`):

1. Datei unter `src/` anlegen oder ein bestehendes Gruppenmodul erweitern. Die Datei in `build.py` in die Liste `KERN` eintragen, vor `'14-szene-frei.js'`.
2. Die Gruppe nach dem Zweck wählen: Was soll die Grafik zeigen? Die Gruppen stehen in `GS.GRUPPEN` (`01-szene.js`). Eine neue Gruppe nur anlegen, wenn kein Zweck passt, und dann vor `'frei'` eintragen. Namen beschreiben, was man sieht oder wofür man es braucht; Fachbegriffe gehören in Klammern dahinter, zum Beispiel „Mengenflüsse (Sankey)“.
3. Modul registrieren:

```js
GS.modul({
  key: 'beispiel', gruppe: 'strategie', name: 'Name in der Bibliothek', symbol: 'strategie',
  kurz: 'Ein Satz, was die Darstellung zeigt (erscheint in Bibliothek, Handbuch und Wissensdatei der KI-Brücke).',
  daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }] },
  felder: [{ k: 'einheit', typ: 'text', label: 'Einheit', std: '' }],
  plaene: [['std', 'Schritt für Schritt'], ['alles', 'Alles auf einmal']],
  beispiel: { titel: 'Aussage als ganzer Satz', untertitel: 'Was, Einheit, Zeitraum', quelle: 'Quelle, Beispieldaten', felder: {}, daten: { spalten: [...], zeilen: [[...]] } },
  build(g, B) {
    const rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
    const box = B.box, sm = B.fs('klein');
    if (B.plan === 'std') B.schritt(1, 'Titel des Schritts');
    rows.forEach((r, i) => B.rect({ id: 'b:' + i, x: box.x, y: box.y + i * 40, w: 100, h: 30, fill: 'primary', st: B.plan === 'std' ? 1 : 0, ef: 'wachsen', ori: 'links', tip: GS.tip(r.name, [GS.fmt(GS.num(r.wert))]), bind: GS.D.cellBind(r, B, 'wert') }));
  }
});
```

**Zahlen und Lücken:** `GS.num(v)` ergibt für nicht Lesbares 0. Eine leere Zelle ist aber keine 0. Nennen Sie notwendige Zahlenspalten in der Moduldefinition (`daten: { spalten: […], pflicht: ['wert'] }`), dann lässt `B.zeilen()` Zeilen ohne diesen Wert aus und meldet ihre Zahl. Bei mehreren Reihen prüfen Sie jede Zelle mit `GS.zahlLesen(v)` (Zahl oder `null`), lassen fehlende Werte aus und melden sie mit `B.luecke(n)`.

**Große Zahlen:** Steuert ein Zahlenfeld die Zahl der Durchläufe einer Schleife (Stufen, Ebenen, Jahre), nennen Sie mit `grenze: [von, bis]` in der Feld- oder Spaltenbeschreibung den sinnvollen Bereich; der Zeichenschutz (`20d-zeichenschutz.js`) begrenzt den Wert nur für die Zeichnung. Für Skalen gibt es `GS.stufen(hi)`. Wächst der Aufbau stark mit der Zahl der Zeilen oder Einträge, gehört die Form in `Z.JE_FORM`; `tests/teil-schutz.js` prüft jede Form mit 5.000 Zeilen und riesigen Zahlen.

Textfelder mit `vorschlag: 'gebiet'` bekommen eine Vorschlagsliste (`N.VORSCHLAEGE` in `22-inspektor.js`), `daten.orte: '<spalte>'` blendet „Länder eintragen“ ein.

Wichtige Eigenschaften der Elemente: `id` (eindeutig, sprechend), `st` (Schritt, in dem das Element erscheint), `ord` (Reihenfolge im Schritt), `ef` (Effekt: einblenden, wachsen, zeichnen, gleiten, aufdecken, zaehlen, pfad, sofort), `ori` (Richtung), `dl` (Verzögerung), `zv` (Zustand ab Schritt k, Farben als Hex), `aus` (Schritt, in dem es verschwindet), `dim: false` (beim Hervorheben nicht abblenden), `grp` und `kat` (Hervorheben und Filtern), `tip` (Hinweis), `bind` (Pfad zum Bearbeiten direkt in der Grafik), `role` (achse, raster, legende, referenz, tabelle, connector).

Hilfen für Module: `B.fs('titel'|'text'|'label'|'klein')` (nie unter 20 px), `B.f`, `B.fn`, `B.fb`, `B.liste`, `B.zeilen`, `B.reihen`, `B.spalten`, `B.legende`, `B.hebe(schritt, ids)`, `B.mass(text, size, weight, w)`, `GS.S` (Bausteine für Vorlagen: `nummer`, `kopf`, `harvey`, `chevron`, `busNachUnten`, `platziere`, `umMarke`), `GS.A` (`stufe` für Farbstufen, `marke` und `FORMEN` für Markenformen, `quadranten`), `GS.statusMarke` (Status in Form und Farbe).

Reserviert: Eine Datenspalte mit dem Schlüssel `periode` schaltet den Zeitregler ein. Verwenden Sie für Monate oder Jahre andere Schlüssel, wenn kein Zeitregler gewünscht ist.

4. KI-Brücke p&c: bei weniger bekannten Modulen in `40-copilot.js` einen Eintrag in `CP.HINWEISE` ergänzen (Schlüssel, kurzer Zweck) und die englische Fassung im Wörterbuch `_pc` in `i18n/en-ui-pc.js`; beide Anweisungen (Deutsch, Englisch) unter 7.900 Zeichen halten, geprüft in `tests/teil-pc.js`. Die Wissensdatei entsteht automatisch aus `kurz`, Feldern, Spalten und Beispiel.
5. Schräge Linien: Module, deren Verbinder bauartbedingt schräg sind (Führungslinien, Gräten), tragen `schraegErlaubt: true`; sonst meldet die Prüfung „Schräger Verbinder“ (eingebaute Ausnahmen in `P.SCHRAEG`, `23-pruefung.js`).
6. Englisch: `node tools/sprache.js vorlage <moduldatei.js>` (für den Formenordner `forms/<schluessel>.js`), Übersetzungen eintragen, in der Grafik erzeugte Texte mit `B.t` einwickeln, dann `node tools/sprache.js pruefen <moduldatei.js> --bilder` (siehe `LANGUAGES.de.md`).
7. Optional eine Projektvorlage in `A.VORLAGEN` (`21-app.js`).
8. Bauen, Bilder in allen Gestaltungen ansehen, `npm run test:referenz`, `npm test`.

## Gestaltungsregeln, die jedes Modul einhält

- Farben ausschließlich aus Farbrollen und Paletten der Gestaltung. Die Leitfarbe (`primary`) trägt die Aussage, der Akzent (`accent`) hebt hervor und bleibt sparsam.
- Farbe nie einziges Merkmal: zusätzlich Form, Linienart oder Wort.
- Textkontrast mindestens 4,5:1 (`GS.auf` wählt Schrift auf Flächen), Mindestschrift 20 px.
- Verbinder gerade oder rechtwinklig; mehrere Quellen zu einem Ziel über eine gemeinsame Sammelschiene.
- Symbole nur über Begriffe aus `GS.BEGRIFFE`.
- Keine Schatten.
- Sprache: Aussage-Titel als ganze Sätze, Ansprache „Sie“, keine Gedankenstriche, keine Versalien außer Abkürzungen, deutsche Zahlenformate („12 %“, „−3“).

## Prüfung der PowerPoint-Dateien

Die Testsuite prüft Aufbau und Zeitsteuerung jeder Folie. Für eine zusätzliche Schemaprüfung lassen sich die Folien gegen `pml.xsd` aus ISO/IEC 29500 validieren; LibreOffice (`soffice --headless --convert-to pdf`) zeigt, ob alle Effekte importiert werden.

## Lizenzen

vizfoo steht unter der MIT-Lizenz. Die Lizenztexte der mitgelieferten Bibliotheken liegen jeweils als `LICENSE` in `source/vendor/<paket>/`; eine Übersicht steht in `THIRD-PARTY-NOTICES.md`.

## Mitgelieferte Bibliotheken prüfen und aktualisieren

`source/vendor/` enthält dieselben Dateien wie `node_modules` nach `npm ci`, damit der Build ohne Internet gelingt. Die CI und der Release-Workflow prüfen das bitgenau:

```
npm run pruefen:vendor                     # jede Datei in vendor/ gegen das npm-Paket aus package-lock.json (check:vendor)
npm run pruefen:vendor -- --aktualisieren  # nach einem Update: abweichende Dateien aus node_modules übernehmen (--update)
npm run sbom                               # Stückliste im Format CycloneDX nach ../dist/vizfoo-<version>.cdx.json
```

Lizenztexte, die ein npm-Paket nicht mitliefert (elkjs, gifenc), stammen aus dem Quell-Repository und werden nur als Hinweis gemeldet. Nach einem Dependabot-Update muss `vendor/` mitgezogen werden, sonst schlägt die CI fehl.

## Release

Ein Release entsteht ausschließlich in GitHub Actions aus einer Versionsmarke (signiert, wenn ein Schlüssel eingerichtet ist):

1. Version setzen: `source/package.json` und `source/package-lock.json` (zwei Stellen), `GS.VERSION` (`source/src/00-core.js`), Platzhalter in `.github/ISSUE_TEMPLATE/*.yml` und `CONTENT-FEEDBACK.md`, Tabelle in `SECURITY.md` bei neuer Haupt- oder Nebenversion.
2. `CHANGELOG.md` (Abschnitt `## [x.y.z] - Datum`, Verweise am Ende) und `RELEASE-NOTES.md` ergänzen.
3. Bauen, dann `node tools/ki-werkzeuge.js` (schreibt `mcp/werkzeuge.json` mit der neuen Version), `npm run mcp:pack -- --set-version` (Version in `mcp/package.json`, `server.json`, `manifest.json`), `npm run mcp:pack -- --check` und `npm test`.
4. `git tag -s vx.y.z -m "vizfoo x.y.z"` (ohne Schlüssel `git tag -a`) und `git push origin vx.y.z`.
5. `.github/workflows/release.yml` prüft, dass Marke und Version übereinstimmen, prüft `vendor/`, baut, testet, erzeugt Handbuch, Kurzanleitung und p&c-Dateien, schreibt `SHA256SUMS` und die Stückliste, erstellt die Herkunftsbestätigung (`actions/attest-build-provenance`), veröffentlicht das Release mit dem Abschnitt aus `CHANGELOG.md`, stellt die App samt Formseiten (`forms/`, `de/forms/`, `sitemap.xml`) als Live-Demo auf GitHub Pages und hängt MCP-Paket (`vizfoo-mcp-x.y.z.tgz`) und Bundle (`.mcpb`) an. Sind die Repository-Variablen `NPM_PUBLISH` und `MCP_REGISTRY_PUBLISH` auf `true` gesetzt, veröffentlicht er das Paket zusätzlich auf npm (Trusted Publishing mit Provenance) und im offiziellen MCP Registry; siehe [mcp/README.md](mcp/README.md).

Der Build ist reproduzierbar: `npm ci && npm run build` aus der Marke ergibt dieselbe `vizfoo.html` wie das Release. Die CI baut bei jeder Änderung zweimal und vergleicht. Der Bildvergleich der Testsuite läuft nur lokal, weil Schriften unter Linux anders gerastert werden; die CI nutzt `npm run test:quick` (gleich `npm run test:schnell`).
