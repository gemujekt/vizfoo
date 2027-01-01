# Glossary: German names in the vizfoo code

The code of vizfoo uses German identifiers, file names and comments. They stay that way: project files, the AI tools and every edition depend on them. This glossary explains the names you meet most often, with their meaning and where they live. Paths are relative to `source/src/` unless they start with another folder.

For the architecture see [DEVELOPMENT.md](DEVELOPMENT.md); for languages and dictionaries see [LANGUAGES.md](LANGUAGES.md). The binding English wording of terms in the interface is in the table “Terms (binding)” in LANGUAGES.md.

## Short names in the code

| Name | Meaning | Where |
|---|---|---|
| `GS` | The global namespace of the app (`window.GS`); every part of the core hangs off it | `00-core.js` |
| `A` | The application: interface, current project `A.p`, selected graphic `A.g()`, `A.commit` for undoable changes (`GS.App`) | `21-app.js`, `21b-sprache.js` |
| `T` | The active design (theme) as returned by `GS.theme(id)`: color roles `T.c`, palettes `T.series`, `T.seq`, font `T.font`, `T.dark` | `00-core.js` |
| `B` | The builder a module draws with (`GS.B`): `B.rect`, `B.line`, `B.text`, `B.zeilen()`, `B.fs()`, `B.box` | `01-szene.js` |
| `D` | Data helpers for modules (`GS.D`): numbers with unit, decimals, legend of series, `D.cellBind` | `10-m-daten.js` |
| `S` | Building blocks for templates (`GS.S`): numbered circles, headers, Harvey balls, chevrons | `15-m-strategie.js` |
| `E` | Export (`GS.Export`) in `30-export.js`; in decision modules also `GS.E`, shared building blocks | `30-export.js`, `19f-m-entscheiden.js` |
| `N` | The inspector, the panel on the right (`GS.Inspektor`); in the files for working together `GS.Anschluss`, see [Working together](#working-together) | `22-inspektor.js`, `21d-anschluss.js` |
| `P` | The check (`GS.Pruefung`): writing rules, contrast, minimum size, overflow | `23-pruefung.js` |
| `CP` | The AI bridge “p&c” (`GS.CP`, public part `GS.Copilot`): instructions, knowledge file, briefs, tolerant import `CP.lesen` | `40-copilot.js` |
| `KI` | The AI connection (`GS.KI`, KI = AI): tools for MCP, `window.vizfoo`, WebMCP | `41-ki.js`, `mcp/vizfoo-mcp.js` |
| `I18N` | Dictionaries and translation (`GS.I18N`) | `00b-sprache.js`, `i18n/` |

## Modules (forms)

A module is one kind of graphic, shown as a “form” in the library. It is registered with `GS.modul({ … })` (`01-szene.js`).

| Name | Meaning |
|---|---|
| `modul`, `GS.MODULE`, `GS.MODUL_ORDER` | module; all modules by key; their order (order of loading) |
| `key` | unique key of a module, stored in project files |
| `gruppe`, `GS.GRUPPEN` | group in the library, by purpose (`zahlen` numbers, `vergleich` comparison, `anteile` shares, `verteilung` distribution, `struktur` structure, `ablauf` process, `plan`, `risiko` risk, `entscheidung` decision, `strategie` strategy, `frei` free composition) |
| `name`, `kurz` | name in the library; short text (one or two sentences) |
| `symbol` | icon term shown with the library entry |
| `felder` | fields of the Content tab; each with `k` (key), `typ` (type), `label`, `std` (default), `hilfe` (hint), `opt` (options of a choice) |
| `typ` values | `text`, `area` (long text), `zahl` (number), `bool`, `auswahl` (choice), `symbol` (icon), `liste` (list of items with `sub` fields), `strs` (list of words); in data columns also `periode` |
| `daten`, `spalten`, `zeilen` | data table; its columns (`k`, `label`, `typ`); its rows |
| `periode` | reserved column key: switches on the time slider (`Zeitregler`) |
| `plaene`, `plan`, `planStd` | animation plans (`std` step by step, `alles` all at once); the active plan `B.plan`; default plan |
| `beispiel` | sample content of a new graphic: `titel`, `untertitel`, `quelle`, `felder`, `daten` |
| `build(g, B)` | function that draws graphic `g` with builder `B` |
| `warnung` | warning shown below the graphic (`B.warnung('Text {x}', { x })`) |
| `schraegErlaubt` | module may draw slanted connectors (otherwise the check reports them) |

## Elements of a scene

`B.rect`, `B.text` and the other builder calls add elements with these properties:

| Name | Meaning |
|---|---|
| `st` | step (Schritt) in which the element appears; 0 = from the start |
| `ord`, `dl` | order within the step; delay (Verzögerung) |
| `ef` | effect: `einblenden` fade in, `wachsen` grow, `zeichnen` draw, `gleiten` slide, `aufdecken` reveal, `zaehlen` count up, `pfad` follow path, `sofort` at once |
| `ori` | direction (Orientierung): `links` left, `rechts` right, `oben` top, `unten` bottom |
| `aus`, `zv` | step in which the element disappears; state from a step on (Zustand) |
| `grp`, `kat`, `dim` | group and category for highlighting and filtering; `dim: false` = never dimmed |
| `tip`, `bind` | tooltip (`GS.tip(titel, zeilen)`); path for editing in the graphic (`daten.3.1`) |
| `role` | `achse` axis, `raster` grid, `legende` legend, `referenz` reference line, `tabelle` table, `connector` |
| `B.schritt(n, titel)`, `B.hebe(n, ids)` | name a step; highlight elements in a step |
| `B.fs('titel' / 'text' / 'label' / 'klein')` | font size by role; `klein` (small) is the minimum, 20 px |
| `B.f`, `B.fn`, `B.fb` | read a field as text, number (`n`), boolean (`b`) |
| `B.zeilen()`, `B.reihen()` | data rows as objects; number columns (series) |
| `GS.fmt`, `GS.mitEinheit` | format a number in the language of the graphic; add a unit (`Einheit`) |

## Project and graphic

| Name | Meaning |
|---|---|
| `projekt`, `A.p`, `meta` | project (file contents) and its settings |
| `grafik`, `grafiken`, `g` | graphic; all graphics of the project; the graphic being drawn |
| `titel`, `untertitel`, `quelle`, `fussnote` | title, subtitle, source, footnote |
| `kennzeichnung` | tag on the graphic: `beispiel` sample values, `annahme` assumption, `vorschlag` proposal, `einordnung` own assessment |
| `schritte`, `schrittplan` | steps with captions; chosen animation plan |
| `format`, `rahmen` | aspect ratio or slide share (`16:9`, `halb` …); frame |
| `folie`, `teile`, `GS.teile(g)` | slide made of several parts; its parts (charts, diagrams, text blocks) |
| `lagebild`, `kachel` | situation report made of tiles |
| `szene` | free scene (scene language) |
| `baustein`, `bausteine` | own building block saved by the user |
| `sperre`, `freiflaechen` | reserved areas of a slide that stay empty (logo, template strips): `g.sperre` per graphic, `meta.sperren` per design, `freiflaechen` in the AI tools; computed in `04-rahmen.js`, dialog in `28b-sperre.js` |
| `GS.Beispiele`, `examples/` | sample projects |
| `A.VORLAGEN` | project templates |
| `empfaenger` | recipient version: the saved HTML for people who only view |

## Working together

| Name | Meaning | Where |
|---|---|---|
| `Regelwerk`, `GS.Regelwerk`, `NUMMER` | rule set: derives small changes from two states and applies them by fixed rules; its number | `20b-regelwerk.js` |
| `Annahme`, `GS.Annahme` | acceptance check for changes and states from others | `20a-annahme.js` |
| `Buch`, `GS.Buch`, `A.buch` | book: starting state plus all packets since; stored in the studio file next to the project | `20c-buch.js` |
| `basis`, `pakete`, `ges`, `uhr` | starting state, packets, “seen from each window up to”, logical clock | `20c-buch.js` |
| `ops`, `paket` | single changes; a packet of changes with the stamp (`fenster` window, `n` counter) | `20b-regelwerk.js` |
| `Stand`, `S` | state: project `S.p`, removed items `S.korb`, second versions `S.fass` | `20b-regelwerk.js` |
| `kennung`, `form` | invisible identifier of rows, columns, entries and steps; number of the form of a graphic | `20b-regelwerk.js` |
| `falten` | fold: move older packets into the starting state | `20c-buch.js` |
| `vereinen`, `einarbeiten` | merge two books; merge a file into the open presentation | `20c-buch.js`, `29b-datei.js` |
| `Anschluss`, `GS.Anschluss` (`N` in these files) | connection between the application and the rule set: every `A.commit` becomes a packet, undo is its reversal | `21d-anschluss.js` |
| `schatten`, `halten` | shadow: what this window has last seen; hold: leave a graphic untouched while someone types or drags | `21d-anschluss.js` |
| `Fassungen`, “Zwei Fassungen” | two versions of the same place; interface for deciding | `29-fassungen.js` |
| `korb`, “Entfernt” | basket: removed items that can be brought back | `20b-regelwerk.js`, `29-fassungen.js` |
| `bereinigte Kopie`, `uebergeben`, `ueb` | clean copy; hand over; mark that lets an edited copy be merged later | `29b-datei.js`, `20c-buch.js` |

## Design, edition, language

| Name | Meaning | Where |
|---|---|---|
| `gestaltung`, `gestaltungen`, `GS.THEMES`, `GS.STANDARD` | design (colors, palettes, font, icon set); all designs; the default design | `editions/*/designs.json`, `00-core.js` |
| `Design`, `meta.designs` | own designs generated from brand colors | `25-design.js` |
| `edition`, `GS.EDITION` | brand package: name, logo, designs, fonts, icons, defaults | `editions/`, `build.py` |
| `symbole`, `begriffe`, `GS.BEGRIFFE`, `ikon` | icons; icon terms (vocabulary of the modules); icon helper | `editions/*/symbols/`, `00-core.js` |
| `sprache`, `GS.sprache`, `GS.SPRACHEN` | interface language; list of languages | `00b-sprache.js` |
| `inhalt`, `GS.inhalt` | content: the language of the graphics (`meta.sprache`); also the Content tab | `00b-sprache.js`, `22-inspektor.js` |
| `GS.t`, `GS.tm`, `GS.tg`, `B.t` | translate an interface text, a module label, a text in the graphic | `00b-sprache.js` |
| `pruefen`, `Pruefung`, `befund` | check; the check of graphics; a finding with `sev` (`fehler` error, `warnung` warning, `hinweis` note) | `23-pruefung.js` |
| `vorlage` | template (dictionary template in `tools/sprache.js`, module template in the library, project template) | |

## Tools and tests

| Name | Meaning |
|---|---|
| `tools/modulbild.js` | renders a module as PNG (Modulbild = module image) |
| `tools/beispielbild.js` | draws and checks a sample project |
| `tools/sprache.js vorlage / pruefen / ui` | dictionary template / English check / interface scan |
| `tools/vendor-pruefen.js` | compares `vendor/` with the npm packages (`npm run check:vendor`) |
| `tools/new-form.js` | creates or removes a new form (`npm run new:form`) |
| `tests/testsuite.js`, `tests/teil-*.js` | full test suite; sub-tests (Teil = part) per area |
| `--schnell`, `--referenz`, `--ausgabe`, `--aktualisieren` | quick, reference images, output file, update |
| `ok`, `FEHLER` | test output: passed, failed |

## Common words in identifiers and comments

| German | English |
|---|---|
| `alle`, `alles` | all, everything |
| `anzeigen`, `zeigen` | show |
| `aufbau`, `bauen` | build |
| `breite`, `hoehe` | width, height |
| `datei`, `ordner` | file, folder |
| `einheit` | unit |
| `farbe` | color |
| `fehler` | error |
| `leer` | empty |
| `links`, `rechts`, `oben`, `unten` | left, right, top, bottom |
| `neu`, `alt` | new, old |
| `schritt` | step |
| `speichern`, `laden` | save, load |
| `std` | default (Standard) |
| `wert`, `werte` | value, values |
| `zahl` | number |
| `ziel` | target (also: output file) |

## Kept on purpose: `GS.FRUEHER = 'vizpat'`

vizfoo was called vizpat before. `GS.FRUEHER` (“earlier”, `00-core.js`) keeps the old name on purpose, for two reasons:

- **Old files:** project and design files saved under the old name carry the format `vizpat`; `GS.formatBekannt` still reads them, and the stored language choice under `vizpat-sprache` is still found.
- **Stable sample data:** some modules seed their random sample data with it (`GS.rng(GS.FRUEHER + '-dichte')`). Changing the value would change the examples and every reference image.

Do not rename it.
