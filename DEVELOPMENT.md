# vizfoo: development

*Deutsche Fassung: [DEVELOPMENT.de.md](DEVELOPMENT.de.md). The German names used in the code are explained in [GLOSSARY.md](GLOSSARY.md).*

This guide describes how vizfoo is built, how to build and test it, how to add new visualizations (modules, called forms in the app) and how to create your own edition with your branding.

The code keeps German identifiers and comments; German is also the source language of all visible texts. You do not need to speak German to contribute: the glossary explains the names you meet most often, and the tools below write the files you need.

<a id="grundsatz-kern-und-edition"></a>
## Principle: core and edition

The **core** (`source/src/`) contains all functionality but no brand: no color values, no font names, no icons, no logo. Everything brand-specific comes from an **edition**. The build embeds its data in the HTML file as `<script id="data-edition">` (designs, fonts, icon sets, logo, defaults, texts) and `data-symbole` (the SVG of the icons).

For contributions to the core this means:

- Colors only through the color roles of the design (`T.c.primary`, `T.series`, `T.grau.g100` …), never as hex values.
- Fonts only through `T.font` (`css`, `w()`, `face()`, `metrik`).
- Icons only through terms (`cloud`, `server` …) or `GS.ikonRef(name)`, never through the key of a particular icon set.
- Interface colors only through CSS variables (`var(--leit)`, `var(--g300)` …).
- No identifiers, comments or texts that refer to a particular brand.

<a id="inhalt-des-repositorys"></a>
## Repository contents

| Path | Contents |
|---|---|
| `source/build.py` | Build: combines core and edition into one HTML file |
| `source/package.json`, `package-lock.json` | Dependencies with pinned versions |
| `source/src/` | Core (see below) |
| `source/src/forms/` | New forms, one file each, picked up by the build automatically (see [Create a new module](#create-a-new-module)) |
| `source/assets/` | PDF fonts as subsets (Inter, Liberation Sans; SIL OFL) |
| `source/vendor/` | Copy of the library files with licenses; allows building without internet |
| `source/tests/testsuite.js` | 50 automatic checks; reference images per edition in `<edition>/tests/referenz.json` |
| `source/tests/teil-*.js` | Sub-tests per area (interface, inspector, pasting your own numbers with a round trip for every form, tools, p&c with the case collection in `tests/pc-cases/`, AI connection with MCP server and slide parts, slides made of several parts and storyline, modules in both languages, generator for new forms, npm package of the MCP server, form pages); the test suite runs them at the end (`--ohne-teile` skips them) |
| `source/tools/` | `schrift-teilmenge.py` (font subsets for the PDF from the full Inter, no extra packages), `modulbild.js` (modules as PNG), `beispielbild.js` (draw and check sample projects), `sprache.js` (dictionary templates, check of the English version, translator template for further languages), `new-form.js` (create and remove a new form from the template in `tools/form-template/`), `geodaten.js` (rebuild the geodata from two Natural Earth files), `lucide-uebernehmen.js` (icons of the neutral edition), `vendor-pruefen.js` (vendor/ against npm), `sbom.js` (bill of materials), `ki-werkzeuge.js` (tool list of the MCP server from the build), `mcp-paket.js` (npm package `vizfoo-mcp` and MCP Bundle `.mcpb`, `npm run mcp:pack`; `--set-version` carries the version into `mcp/`, `--check` compares), `catalog.js` (form catalog as `dist/catalog.json`), `form-pages.js` (static page per form in English and German for GitHub Pages, `npm run site:forms`) |
| `mcp/` | Local MCP server `vizfoo-mcp.js` (Node.js, no dependencies), tool list `werkzeuge.json` (written by `node tools/ki-werkzeuge.js`), guide `README.md`, npm package `package.json`, MCP Registry entry `server.json`, MCP Bundle manifest `manifest.json` and `icon.png` |
| `.github/` | Workflows (`ci.yml`, `release.yml`, `scorecard.yml`), Dependabot, templates for bug reports, feature requests and pull requests |
| `editions/neutral/` | Neutral edition, default for build and tests |
| `manual/` | Generator for the user guide and quick guide: `handbuch.py`, chapters in `chapters/*.py` (German) and `chapters-en/*.py` (English), images via `bilder.js`, companion files (p&c, samples) via `liefern.js` |
| `pages/` | Files the release copies unchanged into the root of the website, such as the Google Search Console verification file (see `pages/README.md`) |

<a id="bauen"></a>
## Build

Without internet and without npm (Python 3 only):

```
cd source
python3 build.py                                  # neutral edition → ../dist/vizfoo.html
python3 build.py --edition ../../my-edition       # other edition → output as set in edition.json
python3 build.py --edition … --ausgabe out.html   # override the output file
```

The build takes the libraries from `vendor/`. Without esbuild your own code is not minified; the file gets a little larger and works the same.

With npm (recommended for development; it minifies the code and brings Playwright for the tests):

```
cd source
npm install
npx playwright install chromium
npm run build
```

If `node_modules` exists, the build takes the libraries from there, otherwise from `vendor/`.

<a id="testen"></a>
## Test

```
npm test                                   # neutral edition, 50 checks, a few minutes
node tests/testsuite.js --edition ../../my-edition
npm run test:quick                         # without video, GIF and image comparison (the check the CI runs)
npm run test:reference                     # regenerate reference images after intended design changes
node tests/teil-m1.js                      # a single sub-test
node tests/teil-regelwerk.js --lang        # rule set with ten times as many random runs
```

Every npm command has an English name next to the German one; both work: `test:quick` (`test:schnell`), `test:reference` (`test:referenz`), `check:vendor` (`pruefen:vendor`), `symbols:lucide` (`symbole:lucide`), plus `new:form` for new forms.

The suite loads the studio and builds every module in every design of the edition. It compares them with the reference images and checks for text overflow. It exports to all formats and checks the file signatures. It replays the PowerPoint click sequence of every module against the step frames of the studio. It also checks the recipient HTML under the content security policy, saving and reloading, import from p&c and Excel import.

After every change to a module: `npm run build`, then look at `node tools/modulbild.js <key> [design] 1600` (image in `source/module-images/`), repeat in every design, then `npm run test:reference` and `npm test`. Check changes to the core with at least one other edition as well.

New or changed texts need an English version (see [LANGUAGES.md](LANGUAGES.md)): interface texts with `GS.t`, texts in graphics with `B.t`, modules through `node tools/sprache.js vorlage <module-file.js>` and `node tools/sprache.js pruefen <module-file.js>`. The test suite also checks every module in English (build, overflow, missing translations) and the language switch.

<a id="editionen"></a>
## Editions

An edition is a folder with `edition.json`. Paths in it are relative to the edition folder. Paths starting with `kern:` start in `source/`, paths starting with `npm:` in `node_modules/` or `vendor/`. The field names are German; the table below explains them.

### edition.json

```json
{
  "schema": "vizfoo-edition/1",
  "id": "meine",
  "name": "vizfoo",
  "beschreibung": "Text for <meta name=description>",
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

| Field | Meaning |
|---|---|
| `name` | Name in the header bar and window title |
| `beschreibung` | Description for `<meta name="description">` |
| `ausgabe` | Output file of the build, relative to the edition folder |
| `logo` | SVG without `width`/`height`, shown at 26 × 26 px in the header bar |
| `favicon` | SVG with `xmlns`; without it the logo is used |
| `oberflaeche` | CSS inserted after `app.css`; overrides the tokens in `:root` |
| `gestaltungen` | Designs (color sets) and fonts, see designs.json |
| `symbole` | Icon sets, see symbols/symbols.json |
| `webschriften` | Fonts for screen and text measurement, embedded as WOFF2 (`familie` family, `schnitt` weight, `datei` file) |
| `pdfschriften` | TTF files per family for PDF embedding (`normal`, `bold`) |
| `vorgaben.gestaltung` | Design for new projects; without it the first one |
| `vorgaben.sprache` | Interface language at first start (`de` or `en`) as long as no choice is stored in the browser; without it the browser language applies (German for `de*`, English otherwise) |
| `pruefung.abkuerzungen` | Additional allowed all-caps words, separated by spaces |
| `format` | Identifier of the project format in saved files and in answers of the AI bridge (default `vizfoo`; `vizfoo` and `vizpat` are always read) |
| `texte` | Labels that may differ per edition: `symbolbibliothek` (icon library), `assistent` (name of the AI bridge, default “p&c”), `produktImSatz` (name in running text, for example “vizfoo” or “the studio”), `hilfeHinweis` (box in the quick guide); English versions under `texte.en` with the same keys |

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

- **Font** (`schriften`): `metrik` holds ascender and descender as a share of the font size; they define the baseline. `schnitte` (weights) map a requested weight (from `ab`) to the CSS weight and the Office font name. With `officeFett: true` PowerPoint also sets bold. `pdf` names the family from `pdfschriften`; if it is missing, `pdfErsatz` (fallback) applies.
- **Color roles `c`**: `bg`, `text`, `muted`, `subtle`, `line`, `lineStrong`, `achse` (axis), `panel`, `panel2`, `panel3`, `flaeche` (area), `primary`, `primaryDark`, `onPrimary`, `accent`, `accentText`, `accentSoft`, `title`, `focus`, `compare`, `context`, `pos`, `neg`, `posText`, `negText`, `grenze` (limit), `hinweis` (note). Text roles need a contrast of at least 4.5:1 on `bg`, `panel2` and `flaeche`.
- **Palettes**: `series` for data series, `seq`/`seq2` sequential, `div` diverging, `risk` for risk matrices, `status` for traffic lights (`gut` good, `warnung` warning, `kritisch` critical, `offen` open).
- **`grau`**: neutral grays of light designs. Without them they are derived from the color roles.
- **`themeXml`**: color scheme of the PowerPoint file (without `#`).
- **`en`**: optional `{ "name": …, "kurz": … }`, English display name of the design; without it the dictionary translates the German name.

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

- **`begriffe`** (terms): vocabulary of the modules and the AI bridge (key) with display names. Modules only use these terms. An edition should cover all terms of the neutral edition.
- **Set** (`saetze`): `art` is `linie` (line icons with `currentColor`) or `flaeche` (filled icons). For filled icons, `platzhalter: { "leit": "#…", "akzent": "#…" }` names the colors in the SVG that are replaced when coloring. `begriffe` maps every term to a key of the set. With `ersetzbar: true`, icons of the set are replaced by the version of another set in designs that use it. `auswahl: true` shows the set in the icon picker.
- **File formats**: `svg-meta` = `{"svg": {key: svg}, "meta": [[key, name, tags], …]}`, `begriffe` = `{key: {"b": name, "svg": svg}}`, otherwise `{key: svg}`.
- **`oberflaeche`** (interface): set for the icons of the user interface. `zuordnung` maps the names the core uses (`save`, `close`, `chevron-small-left` …) to keys; alternatively `muster` (for example `"system/{name}"`) forms the key. The full list of names is in `editions/neutral/symbols/symbols.json`.
- References in projects: term (`cloud`), `<set>:<key>` or just `<key>`.

### interface.css

Overrides the tokens from `source/src/app.css`:

```css
:root {
  --leit: #0B6E79; --leit-700: …; --leit-500: …; --leit-400: …; --leit-300: …; --leit-200: …; --leit-100: …;
  --pos: …; --pos-text: …; --neg: …; --neg-text: …; --warn: …; --warn-text: …; --warn-100: …; --fokus: …;
  --text: …; --g800: …; --g700: …; --g600: …; --g500: …; --g400: …; --g300: …; --g200: …; --g100: …; --weiss: #FFFFFF;
  --praes-bg: …;
  --font: Inter, Arial, sans-serif;
}
```

`--leit` is the lead color of the interface.

### Create a new edition

1. Copy `editions/neutral` into a folder or repository of your own.
2. Change `id`, `name`, `logo.svg`, `favicon.svg`.
3. Set colors in `designs.json` and `interface.css` and check the contrasts.
4. Optionally add your own fonts (`webschriften`, `pdfschriften`) and your own icon set.
5. `python3 build.py --edition <folder>`, then `node tests/testsuite.js --edition <folder> --referenz` and `node tests/testsuite.js --edition <folder>`.

<a id="beispielprojekte"></a>
## Sample projects

Bundled projects with ten graphics each; the one with the lowest rank appears at first start, all of them are under “More functions”, “Sample projects …”.

- A project is a file `source/src/examples/<id>.js` that registers with `GS.Beispiele.add({ id, rang, titel, kurz, module, grafiken(H) })` (`source/src/27-beispiele.js`). The helpers `H.neu(modul, { titel, untertitel, quelle, felder, daten, perioden })` and `H.ut(grafik, [[titel, text], …])` create graphics and captions; texts go through the module dictionary.
- English texts are in `source/src/i18n/en-beispiel-<id>.js`: title and short text in general, all texts of the graphics per module. Identical German texts must be translated identically in all projects.
- Check: `node tools/beispielbild.js <id> [de,en] [folder] [html]` draws every graphic as PNG and reports steps, warnings, overflow, missing translations and a wrong number of captions. Also look at small tiles in the situation report in the image; not every overlap counts as overflow.
- `VIZFOO_BEISPIELE=<id>,<id> python3 build.py` builds only these projects, for example to develop several projects side by side (with `--ausgabe` into separate files).
- Titles and captions must match the data; recalculate the numbers in them. All data is invented and carries “Beispieldaten” (sample data) in the source.

<a id="benutzerhandbuch"></a>
## User guide

User guide and quick guide are generated for every edition from the core, with images of the built app. Images are not versioned (`manual/images/` of the edition); they are created anew:

```
cd source
python3 build.py [--edition …]
node ../manual/bilder.js [--edition …]        # images to <edition>/manual/images/
node ../manual/bilder.js --sprache en         # English images to <edition>/manual/images-en/
cd ../manual
python3 handbuch.py [--edition …]               # all languages of the edition next to the app: English “<Name>-User-Guide.html”
                                                # and “<Name>-Quick-Guide.html”, German “<Name>-Benutzerhandbuch.html” and
                                                # “<Name>-Kurzanleitung.html” (chapters: chapters/, English chapters-en/)
python3 handbuch.py [--edition …] --pruefen     # missing images, references, placeholders, em dashes
cd ../source
node ../manual/liefern.js [--edition …] --ziel <folder>   # p&c instructions and module catalog (DE/EN), sample outputs
```

The chapters are in `manual/chapters/*.py` (calls of `kap(id, titel, html)`, images through `bild(name, alt, …)`). The text is edition-neutral; the generator fills placeholders such as `§NAME§`, `§DATEI§`, `§SYMBOLE§`, `§GESTALTUNGEN§` from `edition.json`, `designs.json` and the optional `<edition>/manual/manual.json` (description of the designs, additional design rules, colors and font of the guide, commands for the chapter for maintainers). An edition can add chapters of its own with `<edition>/manual/zusatz.py` (English `zusatz-en.py`). The English version is in `manual/chapters-en/*.py` with the same chapters, identifiers and image names; `"sprachen": ["en", "de"]` in `manual.json` produces both, without it only the German one is produced. After changes to the interface, take the images again in both languages and update the affected chapters in both versions.

<a id="aufbau-der-laufzeit"></a>
## Runtime structure

The HTML file contains gzip-compressed parts in `<script type="application/x-gs-gzip">`. A small loader unpacks them on opening in a fixed order: icons, d3, elkjs, `gs-core`, `gs-studio`, Office libraries, media libraries. The edition data lies uncompressed in `data-edition`. A content security policy allows only the loader and the unpacked parts (SHA-256). Office and media libraries are loaded on demand; exports wait for them (`E.warte`).

| File in `src/` | Task |
|---|---|
| `00b-sprache.js` | Languages: `GS.t`, `GS.tn`, `GS.tm` (interface), `GS.tg`, `GS.tmg`, `B.t` (content of the graphics), dictionaries, examples per language (`GS.beispielVon`), translation of unchanged sample texts on a language switch; rules in [LANGUAGES.md](LANGUAGES.md) |
| `00-core.js` | Basics: numbers and formats (`GS.fmt`, `GS.fmtS`, `GS.mitEinheit`), colors and contrast (`GS.mix`, `GS.auf`, `GS.kontrast`), edition and designs (`GS.EDITION`, `GS.THEMES`, `GS.STANDARD`), icon sets (`GS.iconRef`, `GS.ikon`), text measurement and line breaking (`GS.wrap` with soft hyphens) |
| `01-szene.js` | Scene model and builder `B` (`rect`, `circle`, `ellipse`, `line`, `poly`, `path`, `text`, `icon`, `image`), module registry `GS.modul`, groups `GS.GRUPPEN`, `GS.resolve` |
| `02-render.js` | Output as SVG and canvas |
| `03-anim.js` | Animation schedule (`GS.Zeitplan`), step and end frames |
| `04-rahmen.js` | Axes and scales (`GS.lin`, `GS.band`, `GS.nice`, `GS.wertAchse`, `GS.katAchse`), cards and badges |
| `10-…19b-m-*.js` | Modules, spread over files by topic; every module sets its group in the library itself (`gruppe`, see `GS.GRUPPEN`) |
| `10b-m-verlaeufe.js`, `10c-m-anteile.js`, `17b-m-topo.js`, `19c-m-vorlagen.js` | Extension by 35 modules: data landscape with contour lines (`topo`, marching squares in `GS.A.konturen`), distribution shapes, detailed trends, shares and flows, networks, status and assessment |
| `10d-m-einblicke.js`, `19d-m-einblicke.js` | 15 modules with their own analysis: topic flow, return triangle (annualized return per period), UpSet, conversion funnel, balance sheet structure with ratios, quantile dot plot (inverse of the normal distribution), survival (Kaplan-Meier), connected scatter, cluster heatmap (hierarchical clustering with average distance), tile map (`KARTEN`: German states, EU), fishbone, value stream, lead times with percentiles, fault tree (AND/OR computed), Wardley map. The data column `periode` is reserved in the core for periods and must not be used differently in your own modules |
| `10e-m-evidenz.js`, `10f-m-modelle.js`, `10g-m-erklaeren.js`, `10h-m-produkt.js`, `10i-m-wachstum.js`, `19e-m-entscheiden.js` | 30 modules from research and product presentation: evidence and uncertainty, model quality, explaining with morphing shapes, product and growth, markets, processes and committees |
| `19f-m-entscheiden.js`, `19g-m-abwaegen.js`, `19h-m-beschliessen.js` | 15 modules for decision papers: derivation, profile, must criteria, criteria weights, recommendation, assumptions, tipping points, risks per option, cost and benefit, scenarios, cost of waiting, dependencies, motion, sign-off, next steps. Shared building blocks in `GS.E` (`pille`, `kern`, `haken`, `kreuz`, `kopf`) |
| `10j-m-maerkte.js`, `10k-m-zeitraffer.js`, `17c-m-muster.js`, `19j-m-netze.js`, `19k-m-steuern.js` | 10 special forms: candlesticks with moving averages, Q-Q plot, bar chart race, Marey chart, Nightingale rose, influence matrix after Vester, network analysis (Louvain, betweenness, cut vertices), circle cartogram, fever chart of the critical chain, morphological box. Force layouts with d3-force, deterministic through their own pseudo random numbers |
| `10l-m-karten.js`, `10m-m-zeit.js` | 10 modules of editorial infographics: flows between places, distance rings (great circle), bivariate tile map, height comparison, fill shape, forecasts against actuals, beat, time lapse onto one day, 24-hour clock, bubble strip. Shared table of places `ORTE` with coordinates in `10l`, time helpers (`uhr`, `datum`, `sig`) in `10m` |
| `09-geo.js`, `09b-geo-daten.js`, `10n-m-laender.js` | Countries and continents: map core `GS.GEO` (areas, name recognition with suggestions, equal-area projections, extents with inset maps, outlines, globe), geodata from `tools/geodaten.js`, six modules: choropleth map, quantities, shares, trends, outlines, country profile. New map forms use `GS.GEO.karte(gebiet, box)` and draw one shape per country |
| `19l-m-felder.js`, `19n-m-betrieb.js`, `19o-m-nachhaltigkeit.js` | Operations and supply chain, sustainability and energy: shared building blocks `GS.TF` (axes that thin out their labels, hatching, key sentence) and 30 modules |
| `14-szene-frei.js` | Free scene and situation report composition |
| `forms/*.js` | New forms, one per file; their dictionaries next to them as `<key>.en.js`; the build includes them without an entry in `KERN` |
| `20-player.js` | Playback, steps, time slider |
| `20d-zeichenschutz.js` | Upper limits right before drawing (numbers, texts, rows, lists), placeholder for unknown types, marker against freezes |
| `20a-annahme.js`, `20b-regelwerk.js`, `20c-buch.js` | Acceptance, rule set and book for [working together](#gemeinsam-arbeiten); pure calculation, also runs in Node |
| `21-app.js` | Interface, project, project templates (`A.VORLAGEN`), contents of the saved file (`A.standDatei`, `A.serialisieren`) |
| `21b-sprache.js` | Language switch of the application: interface and language of the graphics together or separately, one undo step |
| `21c-sicherung.js` | Automatic backup in the browser (IndexedDB); restoring merges |
| `21d-anschluss.js` | Turns every `A.commit` into a packet, undo and redo, works in changes by others |
| `i18n/*.js` | Dictionaries (English) per area and module file; templates with `node tools/sprache.js vorlage <module-file.js>` |
| `styles/*.css` | Additional style sheets per area, loaded after `app.css` |
| `22-inspektor.js` | Inspector tabs Content, Data, Steps, Design, icon picker |
| `24-sammel.js` | Edit multiple graphics: kinds of change (`GS.Sammel.ARTEN`), find and replace in free texts only, assistant in three steps, apply as one undo step |
| `25-design.js` | Own designs: generator from brand colors (`GS.Design.erzeugen`, readability through OKLCH lightness at the same hue), check (contrast, distinctness, color vision deficiency), import from color codes, PowerPoint template, image and design file (`vizfoo-design/1`), selection menu and editor. Designs live in `meta.designs` of the project, `GS.theme()` finds them through `GS.designQuelle`; the browser also keeps them under “My designs” |
| `23-pruefung.js` | Check rules (writing rules, contrast, minimum size, overflow, slanted connectors, list of abbreviations `P.ABK`) |
| `29-fassungen.js`, `29b-datei.js` | Two versions and removed items; saving with merging, merging a version, shared file, clean copy |
| `30-export.js` | SVG, PNG, PDF, PowerPoint (animation on one slide or morph per step), draw.io, CSV, Excel, JSON, HTML, GIF, WebM, MP4 |
| `40-copilot.js` | AI bridge p&c: instructions, knowledge file, briefs, import with report |
| `41-ki.js` | AI connection: tools (`GS.KI.WERKZEUGE`) for AI applications you bring along, reachable through the local MCP server (bridge), `window.vizfoo`, WebMCP and the dialog “AI connection” |
| `app.css` | Interface with neutral default tokens |

<a id="ki-anbindung"></a>
## AI connection

`41-ki.js` defines the tools once (`werkzeug(name, beschreibung, eigenschaften, pflicht, fn)`); each returns `{ daten }`, `{ text }`, `{ bild }` or `{ datei }`, errors are raised with `fehler('…')` and come back as `{ fehler }`. `GS.KI.aufruf(name, argumente)` runs calls one after the other. Changes to the project go through `A.commit` so the user can undo them; content from the AI passes the tolerant reader of the AI bridge (`CP.lesen`).

Four ways use these tools: the MCP server (`mcp/vizfoo-mcp.js`) through the bridge `GS.KI.bruecke` (long polling to the path from `<meta name="vizfoo-bruecke">`, which only the server puts into the page it serves), `window.vizfoo` for agents with script access, WebMCP (`document.modelContext.registerTool`) and the dialog `GS.KI.dialog`.

Rules for changes:

- Names of tools and keys follow the project format (German); descriptions for the AI are English and name neither product nor edition, so that `mcp/werkzeuge.json` applies to every edition.
- After changes to tools: `npm run build`, then `node tools/ki-werkzeuge.js`; `node tests/teil-ki.js` checks that they match, the tools in the page and the server all the way into the opened page.
- The server gets no tools for files, commands or the network; it only writes exports into the export folder and checks `Host` and `Origin` of every request.
- The file opened directly makes no connection: the bridge starts only with the meta element and under `http:`; without the replacement by the server (`connect-src 'self'`) the security policy of the file allows no request.

<a id="gemeinsam-arbeiten"></a>
## Working together

One set of rules merges files of the same presentation, without a server.

| Part | Task |
|---|---|
| **Rule set** (`20b-regelwerk.js`) | `R.ableiten(before, after)` derives small changes (`ops`) from two projects, `R.anwenden(S, packet)` applies them. The same packets in the same order give the same state everywhere. |
| **Acceptance** (`20a-annahme.js`) | Checks packets and states from others roughly: paths, sizes, kinds of values. Value ranges of single forms belong in the drawing guard (`20d-zeichenschutz.js`), which never changes the state. |
| **Book** (`20c-buch.js`) | Starting state plus packets, each with a stamp (window, counter) and a logical clock. `B.vereinen` puts the packets of two files together, sorts them by clock and window and replays them. Beyond 4,000 packets, or about 2 million characters, the older half is folded into the starting state. |
| **Connection to the app** (`21d-anschluss.js`) | `A.commit` stays the only way to change the project. The packet is derived from the difference, so modules and dialogs need nothing of their own. |

**The rules in short**

- Every change names the value the person has seen. If it still applies, the change takes effect. If not, text and numbers become a second version (`S.fass`), and settings such as color or position take the last value (`R.istInhalt` decides which is which).
- Removed items go to the basket (`S.korb`) and still accept changes that arrive later.
- A change of form applies as a whole or not at all; every form of a graphic has its own number.
- Undo is the reversal of your own change and leaves alone what others have changed since.
- Without a shared book (files from 2.8.1 and earlier, recipient versions), every difference is kept as a second version, and nothing counts as deleted.

**The book in the file:** `app-state` contains `buch` next to `projekt`. If the project was changed by hand or by a tool, the project counts, and the difference is added to the book. Earlier releases ignore the field and drop it when saving. The book contains earlier values and removed items; `B.uebergeben` creates the clean copy without them.

**Rules for changes to the code**

- Change `A.p` only inside `A.commit`. Pass `neuesProjekt: true` when a different project takes its place; otherwise everything old would count as deleted when merging.
- Do not remember row or slide numbers across a pause; others may have moved them. Use the identifiers.
- Changes by others are worked into the existing objects of `A.p`, so contents can change between two events. Look a graphic up again with `A.g()` instead of keeping it. The graphic someone is typing or dragging in stays untouched for that time (`N.gehalten`).
- Applying and accepting must give the same result in every release with the same number: no dates, no random numbers, no language in there.

**Number of the rule set:** `NUMMER` in `20b-regelwerk.js` (now 1) rises as soon as the same packets would give a different state, or acceptance would decide differently. It does not rise for new forms, texts, the interface or the drawing guard. What the number does:

- A file with a higher number is not merged and not overwritten. vizfoo asks the person to open the newer file and merge there.

**Tests**

| Sub-test | Checks |
|---|---|
| `teil-regelwerk.js` | Rule set and book in Node: random runs with an independent referee (`hilfen/zufall-gemeinsam.js`), counter-checks that must fail, single cases. Needs no build. |
| `teil-anschluss.js` | Every change in the app gives a packet that reproduces the project exactly, for every form |
| `teil-fassungen.js` | Saving, merging, two versions, removed items, clean copy and backup with real files in several windows |

<a id="folienanteile"></a>
## Slide parts

Formats with `folie` in `GS.FORMATE` (halb, zweidrittel, drittel, halb-quer, viertel: half, two thirds, third, half landscape, quarter) fill part of a 16:9 slide. `GS.folienPlatz(g)` returns slide, position, room and scale; `GS.formatGr(g)` the area the module builds on (share divided by the scale `g.massstab`). Modules need nothing of their own for this: they build on `B.W` × `B.H` as in every format. Only the PowerPoint export converts (`E.pptxFolie` with offset and scale, motion paths in shares of the whole slide).

<a id="ein-neues-modul-anlegen"></a>
## Create a new module

The shortest way is the forms folder. One command creates a working, commented example:

```
cd source
npm run new:form -- <key> --group <group>     # src/forms/<key>.js and src/forms/<key>.en.js, build, preview, checks
npm run new:form -- --groups                   # list the groups
npm run new:form -- --remove <key>             # delete both files again and rebuild
```

The build includes every file in `src/forms/` in alphabetical order after the other modules and before `14-szene-frei.js`, and their dictionaries (`<key>.<lang>.js`) after all other dictionaries. No shared list changes. While the folder holds no `.js` files, `dist/vizfoo.html` is byte-for-byte the same. `tests/teil-neue-form.js` checks the way from creating to removing. The step-by-step guide is in [CONTRIBUTING.md](CONTRIBUTING.md#your-first-form-in-30-minutes).

For modules in the core (topic files directly under `src/`):

1. Create a file under `src/` or extend an existing group file. Add the file to the list `KERN` in `build.py`, before `'14-szene-frei.js'`.
2. Choose the group by purpose: what should the graphic show? The groups are in `GS.GRUPPEN` (`01-szene.js`). Create a new group only if no purpose fits, and then add it before `'frei'`. Names describe what you see or what you need it for; technical terms follow in parentheses, for example “Mengenflüsse (Sankey)”.
3. Register the module:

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

**Numbers and gaps:** `GS.num(v)` returns 0 for anything it cannot read. An empty cell is not 0, though. Name the required number columns in the module definition (`daten: { spalten: […], pflicht: ['wert'] }`); `B.zeilen()` then leaves out rows without that value and reports how many. With several series, check each cell with `GS.zahlLesen(v)` (a number or `null`), leave out missing values and report them with `B.luecke(n)`.

In words: `key` is the unique key, `gruppe` the group, `name` and `kurz` (short text) appear in the library, `daten.spalten` defines the data columns (`k` key, `label`, `typ` type: `text` or `zahl` = number), `felder` the fields of the Content tab (`std` default value), `plaene` the animation plans, `beispiel` the sample content, and `build(g, B)` draws the graphic with the builder `B`. The template in `tools/form-template/form.js` explains every line.

**Large numbers:** If a number field controls how often a loop runs (steps, levels, years), give the sensible range with `grenze: [from, to]` in the field or column description; the drawing guard (`20d-zeichenschutz.js`) limits the value for drawing only. For scales use `GS.stufen(hi)`. If drawing time grows quickly with the number of rows or entries, add the module to `Z.JE_FORM`; `tests/teil-schutz.js` checks every module with 5,000 rows and very large numbers.

Text fields with `vorschlag: 'gebiet'` get a suggestion list (`N.VORSCHLAEGE` in `22-inspektor.js`), `daten.orte: '<column>'` shows “Fill in countries”.

Important properties of the elements: `id` (unique, meaningful), `st` (step in which the element appears), `ord` (order within the step), `ef` (effect: einblenden fade in, wachsen grow, zeichnen draw, gleiten slide, aufdecken reveal, zaehlen count up, pfad follow path, sofort at once), `ori` (direction), `dl` (delay), `zv` (state from step k, colors as hex), `aus` (step in which it disappears), `dim: false` (not dimmed when highlighting), `grp` and `kat` (highlighting and filtering), `tip` (tooltip), `bind` (path for editing directly in the graphic), `role` (achse axis, raster grid, legende legend, referenz reference, tabelle table, connector).

Helpers for modules: `B.fs('titel'|'text'|'label'|'klein')` (font sizes, never below 20 px), `B.f`, `B.fn`, `B.fb` (read a field as text, number, boolean), `B.liste`, `B.zeilen` (data rows), `B.reihen` (number columns), `B.spalten`, `B.legende`, `B.hebe(step, ids)` (highlight), `B.mass(text, size, weight, w)` (measure), `GS.S` (building blocks for templates: `nummer`, `kopf`, `harvey`, `chevron`, `busNachUnten`, `platziere`, `umMarke`), `GS.A` (`stufe` for color steps, `marke` and `FORMEN` for brand shapes, `quadranten`), `GS.statusMarke` (status in shape and color).

Reserved: a data column with the key `periode` switches on the time slider. Use other keys for months or years if you do not want a time slider.

4. AI bridge p&c: for lesser-known modules add an entry to `CP.HINWEISE` in `40-copilot.js` (key, short purpose) and the English version in the dictionary `_pc` in `i18n/en-ui-pc.js`. Keep both instructions (German, English) below 7,900 characters, checked in `tests/teil-pc.js`. Every module adds its key to the instructions (`CP.katalogKurz`), so the room shrinks with each new module; `npm run new:form` reports the remaining characters. The knowledge file is generated automatically from `kurz`, fields, columns and example.
5. Slanted lines: modules whose connectors are slanted by design (leader lines, fishbones) carry `schraegErlaubt: true`; otherwise the check reports “Schräger Verbinder” (slanted connector) (built-in exceptions in `P.SCHRAEG`, `23-pruefung.js`).
6. English: `node tools/sprache.js vorlage <module-file.js>` (for the forms folder `forms/<key>.js`), fill in the translations, wrap texts created in the graphic with `B.t`, then `node tools/sprache.js pruefen <module-file.js> --bilder` (see [LANGUAGES.md](LANGUAGES.md)).
7. Optionally a project template in `A.VORLAGEN` (`21-app.js`).
8. Build, look at the images in all designs, `npm run test:reference`, `npm test`.

<a id="gestaltungsregeln-die-jedes-modul-einhält"></a>
## Design rules for every module

- Colors only from the color roles and palettes of the design. The lead color (`primary`) carries the message, the accent (`accent`) highlights and stays sparse.
- Color is never the only signal: add a shape, a line style or a word.
- Text contrast at least 4.5:1 (`GS.auf` picks the text color on areas), minimum font size 20 px.
- Connectors straight or right-angled; several sources to one target through a shared bus.
- Icons only through terms from `GS.BEGRIFFE`.
- No shadows.
- Language: action titles as full sentences, polite address („Sie“) in German, no em dashes, no all caps except abbreviations, German number formats in German („12 %“, „−3“).

<a id="prüfung-der-powerpoint-dateien"></a>
## Checking the PowerPoint files

The test suite checks structure and timing of every slide. For an additional schema check, validate the slides against `pml.xsd` from ISO/IEC 29500; LibreOffice (`soffice --headless --convert-to pdf`) shows whether all effects are imported.

<a id="lizenzen"></a>
## Licenses

vizfoo is licensed under the MIT license. The license texts of the bundled libraries are in `source/vendor/<package>/LICENSE`; an overview is in `THIRD-PARTY-NOTICES.md`.

<a id="mitgelieferte-bibliotheken-prüfen-und-aktualisieren"></a>
## Check and update bundled libraries

`source/vendor/` contains the same files as `node_modules` after `npm ci`, so the build works without internet. CI and the release workflow check this byte by byte:

```
npm run check:vendor                       # every file in vendor/ against the npm package from package-lock.json
npm run check:vendor -- --update           # after an update: take over differing files from node_modules
npm run sbom                               # bill of materials in CycloneDX format to ../dist/vizfoo-<version>.cdx.json
```

License texts that an npm package does not ship (elkjs, gifenc) come from the source repository and are only reported as a note. After a Dependabot update, `vendor/` must follow, otherwise CI fails.

<a id="release"></a>
## Release

A release is created only in GitHub Actions from a version tag (signed if a key is set up):

1. Set the version: `source/package.json` and `source/package-lock.json` (two places), `GS.VERSION` (`source/src/00-core.js`), placeholders in `.github/ISSUE_TEMPLATE/*.yml` and `CONTENT-FEEDBACK.md`, table in `SECURITY.md` for a new major or minor version.
2. Add to `CHANGELOG.md` (section `## [x.y.z] - date`, links at the end) and `RELEASE-NOTES.md`.
3. Build, then `node tools/ki-werkzeuge.js` (writes `mcp/werkzeuge.json` with the new version), `npm run mcp:pack -- --set-version` (version in `mcp/package.json`, `server.json`, `manifest.json`), `npm run mcp:pack -- --check` and `npm test`.
4. `git tag -s vx.y.z -m "vizfoo x.y.z"` (without a key `git tag -a`) and `git push origin vx.y.z`.
5. `.github/workflows/release.yml` checks that tag and version match, checks `vendor/`, builds, tests, generates user guide, quick guide and p&c files, writes `SHA256SUMS` and the bill of materials, creates the provenance attestation (`actions/attest-build-provenance`), publishes the release with the section from `CHANGELOG.md`, deploys the app as live demo on GitHub Pages together with the form pages (`forms/`, `de/forms/`, `sitemap.xml`), and attaches the MCP package (`vizfoo-mcp-x.y.z.tgz`) and bundle (`.mcpb`). With the repository variables `NPM_PUBLISH` and `MCP_REGISTRY_PUBLISH` set to `true`, it also publishes the package to npm (trusted publishing with provenance) and to the official MCP Registry; see [mcp/README.md](mcp/README.md).

The build is reproducible: `npm ci && npm run build` from the tag gives the same `vizfoo.html` as the release. CI builds twice on every change and compares. The image comparison of the test suite runs only locally because fonts rasterize differently on Linux; CI runs the quick suite (`npm run test:quick`, the same as `npm run test:schnell`).
