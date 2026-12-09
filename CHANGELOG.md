# Changelog

All notable changes to Vizfoo are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/). Detailed German release notes are in [RELEASE-NOTES.md](RELEASE-NOTES.md).

## [Unreleased]

## [2.6.0] - 2026-12-09

First public release on GitHub. It contains everything since 2.0.0; the entries below list what changed since 2.5.0.

### Changed
- The project is renamed from Vizpat to Vizfoo. The application file is `vizfoo.html`, the MCP server `mcp/vizfoo-mcp.js` (environment variables `VIZFOO_APP`, `VIZFOO_PORT`, `VIZFOO_EXPORT`, export folder `~/Vizfoo-Export`), the tools are called `vizfoo_*`, browser agents find them as `window.vizfoo`. New projects are saved with `"format": "vizfoo"`, design files as `.vizfoo-design.json`, editions declare `"schema": "vizfoo-edition/1"`.
- Existing MCP entries must point to `mcp/vizfoo-mcp.js` and use the server name `vizfoo`.
- English names for folders, documentation and delivered files: `source/` (with `tools/`, `src/i18n/`, `src/examples/`, `src/styles/`, `tests/pc-cases/`), `manual/`, `editions/` (`designs.json`, `interface.css`, `symbols/symbols.json`, `manual/manual.json`), `DEVELOPMENT.md`, `LANGUAGES.md`, `EXTENSIONS.md`, `RELEASE-NOTES.md`; manuals `Vizfoo-User-Guide.html` and `Vizfoo-Quick-Guide.html`; delivery folder `examples/` and p&c files `Vizfoo-Instructions-DE.md`, `Vizfoo-Module-Catalog-DE.md` with their `-EN` counterparts. Source file names are unchanged.
- New README with demo and download on the first screen and a gallery; the user guide and the quick guide are published on GitHub Pages under `guide/`.
- p&c instruction: placeholders must be recognisably round numbers, and no invented assessments.
- Manual: the chapter "New in version" describes everything since 2.2.
- Without a remembered choice and without an edition default, the interface starts in the browser language: German for `de*`, English otherwise (before: always German).
- Gallery search looks for each word on its own, ignores filler words such as "chart" and knows common names: "pie", "Torte" find the donut, "gantt" the roadmap.
- Graphics list: the number badge sits at the top right and gives way to the buttons on hover, so it no longer covers the start of the title. A long project title ends with an ellipsis.

### Added
- User guide and quick guide in English: `Vizfoo-User-Guide.html` and `Vizfoo-Quick-Guide.html`, with English interface and English figures. The German versions are `Vizfoo-Benutzerhandbuch.html` and `Vizfoo-Kurzanleitung.html`; each guide links to the other language. GitHub Pages shows the English guide under `guide/` and all four files next to it. A manual edition sets its languages with `"sprachen"` in `manual/manual.json` (default: German only, with the previous file names).
- Entry links: `vizfoo.html#module=<key>` creates the form with sample content, `#example=<id>` opens a sample project, `#gallery` opens the gallery. An unknown form or sample project shows a message with a way to the gallery or the sample projects. `?lang=en` or `?lang=de` sets the interface language for that visit without changing the remembered choice.
- "New project …" in the "More" menu starts with a form, with p&c or from project templates and replaces the graphics in one undo step; design, building blocks and versions stay. The p&c import offers "Take over as new project".
- Check: a hint for graphics marked as assumption, to back the values before passing them on.

### Fixed
- Nodes of free scenes: text that is too long is fitted into the box or reported as overflow instead of running over the edge unnoticed.
- Location diagram: boxes grow with two-line names and their status line.
- Sample text: a single word that happens to match the sample (such as a phase name) in an otherwise own list entry is no longer reported as sample text.
- Export file names are shortened at a clause (comma, colon, dash) or at a word without a dangling filler word, instead of in the middle of a sentence ("… the share of.pdf").
- The check button explains its number in the tooltip: errors and warnings on the button, hints in the panel. The p&c button says what p&c does. After saving as a download, the message says to open the new file from now on.
- At 1360 px width and below, "Export" keeps its label and the inspector tabs fit in one row.
- Contour landscape: the sample title no longer promises two peaks the picture does not show ("The larger the attack surface and the higher the criticality, the greater the risk …"); README image renewed.
- Alluvial: where a middle stage has too little room for its labels (for example as a tile in a dashboard slide), it shows only the number; the group name stays at the first and last stage. Labels no longer run into each other.
- Urban mobility sample project: the contour landscape gets a little-used stop between the two peaks ("Stadtpark" / "City Park"), so the two peaks of the title are visible in every format, not only in 16:9.
- Contour landscape: in narrow formats such as 1:1 the note on the calculation gets its own line instead of overlapping the x-axis title.
- AI connection dialog (English): the example path reads `/path/to/mcp/vizfoo-mcp.js`.
- PowerPoint: the slide count shown before the export matches the exported file for all three animation modes.

### Compatibility
- Projects with `"format": "vizpat"`, design files with `"format": "vizpat-design/1"`, the saved interface language and the saved design library of Vizpat are still read. Sample data and example projects are unchanged, except for one added stop in the urban mobility contour landscape (see Fixed).

## 2.5.0 - 2026-12-08

### Added
- `AI-ACT-STATEMENT.md`: the publisher's assessment of Vizfoo under the EU AI Act (no model, no connection, p&c and MCP server as tools of the user's own AI application).
- `CONTENT-FEEDBACK.md` and the issue template "Content feedback" for calculations, texts, translations, accessibility and display of the sample content.
- The GitHub release ZIP contains the software bill of materials (`SBOM.cdx.json`, CycloneDX 1.5), `AI-ACT-STATEMENT.md` and `CONTENT-FEEDBACK.md`.
- Ten distinctive chart forms, each with its own analysis, a computed key sentence and a step-by-step build with real transitions (246 modules): candlesticks with moving averages and volume, Q-Q plot with exact confidence band and tail factors, bar chart race, Marey chart of runs through stations, Nightingale rose with circular statistics, influence matrix after Vester with roles, network analysis (Louvain groups, betweenness, cut vertices), Dorling cartogram for German states, the EU or free positions, critical chain fever chart with forecast, and morphological box with concept paths. New project template "Distinctive chart forms".
- Ten further forms for maps, sizes and time, each computing its own key sentence (256 modules): flows between places on a graticule with in-, outflow and balance per place, distance rings around a centre with great-circle distance and bearing, bivariate tile map with nine classes and Spearman rank correlation, height comparison next to well-known buildings, fill shape for shares or fill levels, forecasts against actuals (hedgehog chart) with error per lead time, frequency as a beat ("every 3 seconds"), history compressed into one day with a magnifier, 24-hour dial with shifts, coverage gaps and events, bubble strip of events by date and size with cumulative total. New project template “Maps, sizes and time”.

## 2.4.4 - 2026-12-06

### Fixed
- Changelog: the version links at the end of this file point only to versions published on GitHub. Earlier versions are listed without a link.

## 2.4.3 - 2026-12-06

### Changed
- MCP server: the work stays visible when the studio address is opened a second time or the tab is reloaded. The connected tab reports the state of the project to the server (after every tool call and within about two seconds after a change by hand); a newly opened or reloaded tab receives it with the page instead of starting with the example project. The state is kept in the memory of the running server only. The file opened directly is unchanged: no connection, the project is stored with "Save".

## 2.4.2 - 2026-12-06

### Changed
- MCP server: the AI application now learns where the studio runs. The address is part of the server instructions and of the first tool result, together with product, version and project of the connected tab and whether the server opened it or an already open tab answered. A tab that takes over the connection is announced as well.
- MCP server: if the connected studio page has another version than the tool list (a tab opened before an update or an outdated application file), every result says so and names the application file.

## 2.4.1 - 2026-12-05

### Changed
- No accent bars on the left edge anymore: highlighted boxes in graphics (key statement, recommended option, conclusion, timeline cards, strongest factor, dependency nodes) carry a frame in the accent color, the ticker marks severity with a dot.
- Interface and manual: the status in the dialog "AI connection" shows a frame and a status dot; notes in the manual show a frame and a sign (i for a note, ! for important).

## 2.4.0 - 2026-12-05

### Added
- Project templates: the list under "Choose graphics" shows a preview image of every graphic.
- Reserved areas: regions of the slide that a template writes into or that must stay empty (edge strips, corner rectangles such as a logo, footer items the template writes itself). Set per design ("Design → Reserved areas …", stored in the project) and overridable per slide (tab "Graphic"). Title, graphic, parts of a composite slide and footer use the remaining area; the areas appear dashed while editing and stay empty in all exports. The check reports elements that extend into a reserved area. AI tools: `freiflaechen` in `vizfoo_einstellen` and `vizfoo_aendern`. An edition can preset them with `sperre` in a design of `designs.json`.

## 2.3.0 - 2026-12-05

### Added
- Composite slides: the new module `folie` ("Slide made of several parts") splits a slide into fields (`1-1`, `2-1`, `1-2`, `1-1-1`, `oben-unten`, `1+2`, `2x2`) under one shared action title. Each field holds any other module or the new free text block (`textblock`: paragraphs, bullet points, optional large key figure). Parts are edited one at a time while the whole slide stays visible; they can be moved between fields, detached into graphics of their own, scaled, and built up part by part or with their own steps. All exports, the presentation and the check treat the slide as one graphic.
- Storyline: a project can carry its core message, audience, occasion and the sequence of slide messages with role, evidence and planned form ("More functions → Storyline …"). The new AI tool `vizfoo_storyline` plans it, links slides to it and reports open items; `vizfoo_anleitung` with `thema: "storyline"` returns the method (pyramid principle, action titles, one message per slide, which form fits which message).
- AI tools read and write composite slides: `teile` and `aufteilung` in `vizfoo_schreiben`, a part in a field of an existing slide (`folie`, `feld`), `einsetzen` and `loesen` in `vizfoo_ordnen`.
- Slide parts: the formats `halb` (half slide), `zweidrittel`, `drittel`, `halb-quer` and `viertel` make a graphic fill only part of a 16:9 slide. "Position on the slide" chooses left, right, top, bottom or a corner; "Content size" (100 to 50 %) scales the content down so that more fits. The PowerPoint export places the graphic at its position on a full slide and leaves the rest free; images, SVG and PDF contain the part only. The check names a reduced content size.
- AI connection: a local MCP server (`mcp/vizfoo-mcp.js`, Node.js 18+, no dependencies) lets AI applications such as Claude, Cursor, VS Code or Codex work in the studio that is open in the browser: read the catalog, create and change graphics, run the check, look at a graphic as an image and export files. See `mcp/README.md`.
- The same 14 tools for browser agents as `window.vizfoo` and, where the browser offers it, through WebMCP (`document.modelContext`); the dialog "More functions → AI connection …" runs a call given as text.
- p&c reads `platz` and `massstab`; the module catalog documents them.
- p&c reads and describes composite slides (`modul: "folie"` with `teile`); the module catalog shows an example.
- Table: status words high, medium, low (`hoch`, `mittel`, `niedrig`) show color and shape with their own word; own status labels through `opt` of the column; unknown values keep their word and raise a warning. Status list: optional own status word per entry.
- Check: reports free fields of a composite slide and parts that barely fill their field.
- Tests `tests/teil-folien.js`, `tests/teil-ki.js` and developer tool `node tools/ki-werkzeuge.js` (writes `mcp/werkzeuge.json`).

### Fixed
- KPI tile shows the explanatory text even without a change value.
- Plan vs. actual stays readable in narrow areas (single-line headers, values inside the area).
- Switching the language of the graphics now also translates the parts of a composite slide.
- Dragging and resizing elements in a scaled-down part follows the pointer.
- Plan vs. actual: the total row no longer overlaps in narrow areas and appears only with two or more rows.
- AI tools: `vizfoo_einstellen` switches the language of the graphics (`sprache`); `vizfoo_aendern` compares fields with the stored value instead of the default and no longer asks for a source on a part whose slide names one.
- Table: `opt` of a status column also accepts level words as keys, e.g. `[["hoch", "high"]]`.

## 2.2.0 - 2026-12-01

First version prepared for open source under the MIT licence.

### Added
- Five sample projects with ten graphics each and fictitious data: urban mobility (opens on first start), climate and energy, IT strategy, election results, and an AI product line. All available in German and English via "More functions → Sample projects …".
- Developer tool `node tools/beispielbild.js <id>` to render and check a sample project; `VP_BEISPIELE=<id>` builds only selected sample projects.
- Repository files for the open source release: security policy, contributing guide with Developer Certificate of Origin, code of conduct, issue and pull request templates.
- GitHub Actions: continuous integration, release workflow with build provenance attestation and SHA-256 checksums, live demo on GitHub Pages, OpenSSF Scorecard, Dependabot.
- `npm run pruefen:vendor` checks that every bundled library file in `source/vendor/` is byte-identical to the npm package pinned in `package-lock.json`.
- `npm run sbom` writes a CycloneDX software bill of materials for the bundled libraries.

### Changed
- New logo, favicon and "workbench" interface for the neutral edition.

### Security
- jsPDF 4.2.1 (was 2.5.2), svg2pdf.js 2.9.0, image-size 2.3.0 via override, esbuild 0.28 (development only). `npm audit` reports no known vulnerabilities.

## 2.1.1 - 2026-11-28

### Fixed
- Excel export writes a real .xlsx workbook that can be loaded again.
- PowerPoint motion path effect, language switch keeping own texts, p&c storyline task, module library search and a number of smaller issues.

## 2.1.0 - 2026-11-27

### Added
- Complete German and English user interface, modules, checks, exports and AI bridge (p&c), with separate language for graphics.
- Creating several templates at once, reordering graphics by drag and drop.
- User manual and quick guide generated per edition.

### Changed
- Fault-tolerant import of AI assistant answers; about 80 bug fixes.

## 2.0.0

Initial state: core and editions separated, 234 modules.

[Unreleased]: https://github.com/gemujekt/vizfoo/compare/v2.6.0...HEAD
[2.6.0]: https://github.com/gemujekt/vizfoo/releases/tag/v2.6.0
