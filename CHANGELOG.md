# Changelog

All notable changes to vizfoo are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/). German release notes are in [RELEASE-NOTES.md](RELEASE-NOTES.md).

## [Unreleased]

## [2.9.0] - 2027-01-01

Several people can now work on one presentation with files: vizfoo merges their changes instead of overwriting them, keeps both entries where they differ, and brings back what was removed. Everything still happens in one HTML file without a server or a network connection.

### Added

- **Saving merges instead of overwriting.** In Chrome and Edge, vizfoo reads the file again before it writes. If someone else has saved in the meantime, both states are merged, and a message lists what came from the file, with “View” and “Take back”. While the window is open, vizfoo also notices changes to the file and offers to merge them.
- **Merge a version.** Drag a second file of the same presentation into the window or choose it in the menu. vizfoo first shows what will change. This works in every browser, for example with files sent by email or with conflict copies from a shared folder.
- **Two versions.** If two people changed the same text or number, both entries are kept. vizfoo shows them side by side as finished slides, and you decide when it suits you.
- **Removed.** Removed slides are listed below the slide list and can be brought back, also after saving. “Remove permanently” deletes them from the file.
- **Save clean copy.** A copy for sharing without removed slides, second versions and earlier values. You choose whether notes, storyline, building blocks and saved snapshots are left out as well. If someone edits the copy, you can merge it later.
- **Save as separate presentation**, for example from a template. It is no longer merged with the original.
- `vizfoo_katalog` now matches the gallery's search aliases (such as “mindmap”, “speedometer”, “orgchart” and “chronology”) across all searches in both German and English, weighted below a form's own key and name so direct name matches stay first.

### Fixed

- Free scenes: horizontal edge labels wider than the gap between adjacent nodes are placed above the connected nodes, or below them when another element or container heading is already above.
- Very large numbers, tables and texts no longer freeze the window (for example an end of scale of 1,000,000 in the radar chart, or 5,000 rows in a matrix). vizfoo limits them for drawing only and says so; the project keeps every value. The affected charts choose round steps for a large scale.
- If a graphic did freeze the window, vizfoo shows a placeholder with “Draw anyway” for it after reloading, so the rest of the project stays accessible.
- Graphics of a type that this version does not know are kept with all their content and shown as a placeholder. Until now they were dropped when the file was opened.
- A project file that names its type, design or format `constructor` (or another name every JavaScript object inherits) opens.
- Colors in symbols accept color codes only.
- “Reserved areas” in the “Graphic” tab takes effect again.
- A file saved from the studio of the MCP server equals an ordinary one: no path of the connection, the usual security policy, and the automatic backup is on. Files saved with earlier versions are repaired when you save them again.
- The top bar fits between 1361 and 1439 pixels, where it ran over the right edge.
- In the data table, an entry always reaches the row it was started in, also when a row is added above it in the meantime, for example by merging a file.

### Changed

- Undo takes back your own changes only. Whatever others have changed in the meantime stays.
- A studio file now also contains earlier values and removed items, so that files can be merged. Use “Save clean copy” before you share it. Recipient versions and all other exports do not contain them.
- The first time you save a file you opened with a double-click, vizfoo asks you to choose that file in the “Open” dialog, because it has to read the file before writing. This is needed once per window.
- The automatic backup stays after saving until vizfoo finds your work in the file the next time you open it. If someone saved at the same moment and your work is missing, vizfoo offers to merge it.
- Improved English translations in the strategy module group (`source/src/i18n/en-15-m-strategie.js`) to follow `LANGUAGES.md` rules (`for example` instead of `e.g.`, no comma splice, and more natural phrasing).
- Sample content is neutral and consistent, and the wording in German and English is clearer.

## [2.8.1] - 2026-12-28

This release makes sure that your own numbers arrive where they belong. If you pasted tables with two text columns (Sankey, waterfall, heatmap, treemap, break-even), a column of years, or used one of the forms named below with 2.8.0 or earlier, please check those graphics.

### Fixed

- Pasting on the stage keeps every column in its role. “From, To, Amount” on a Sankey diagram, “Type” in a waterfall or “fixed, variable” in a break-even chart no longer get mixed up, and the order of your columns does not matter if the headers match, on the stage and when you replace the table in the Data tab. An extra column such as a comment does not disturb the rest, and if only some headers match, the others keep their place in sequence. Agreement scales with your own labels arrive complete, also if they start with “strongly agree”. Copying the sample of any form and pasting it back gives the same table.
- Years, months, running numbers and postal codes are labels, not values: “Year, Revenue” draws one series over 2021 to 2024.
- Year and month (or quarter, or week) in two columns become one time axis: “Jan 2025, Feb 2025 …”. Values such as “hours per year” or “time” are no longer taken for a year or a point in time.
- A total row or column (“Total”, “Sum”) no longer appears as another month or region in simple charts, and the suggested title no longer compares it with the other rows. If the last row of a waterfall equals the sum of the rows above, it is drawn as the result.
- The suggested title no longer counts an empty last month as zero (“falls by 100% to 0”). It compares the first and the last value there is, reads tables that start with the latest year in the right order, and gives no percentage when the starting value is negative.
- The unit, targets, budgets and axis titles of the sample no longer apply to your numbers. vizfoo takes the unit from the header (“Revenue in EUR m”, “Rate (%)”) or from the cells. The same goes for the unit when you replace the whole table in the Data tab.
- The data landscape fills the right areas when a contour touches the edge. This affected the third graphic of the sample project you see at the first start.
- The calculation form multiplies and divides before it adds and subtracts: 20 + 3 × 4 is 32. Small factors are no longer shown as 0, and a division by zero is reported. **If you relied on the old order from left to right, check your result.**
- The event tree always reads failure probabilities in percent: 1 means 1%, not 100%. **If you entered shares such as 0.05, enter 5 instead.**
- Risk appetite recognizes lower limits, such as liquidity or capital ratios: if the limits fall from appetite to capacity, higher is better.
- The remaining carbon budget reads the years: paths in five-year steps are filled in year by year instead of counting each row as one year.
- The load duration curve calculates the savings correctly for loads in MW and GW, and small loads keep their decimal places.
- If several windows close without saving, for example in a crash, vizfoo offers all of their states. Restoring one keeps the others.
- A project file from someone else can no longer place HTML into the studio through identifiers or colors, which could send you to another website.
- The MCP server keeps running when many AI sessions are open: if its usual ports are taken, it uses any free port, and if none can be opened, the assistant gets the reason.

### Added

- The paste dialog tells you what the chosen form leaves out (“Not included: South, West”), which entries it does not know, which columns it assigned in sequence because the headers do not match (“Alpha as ‘Investment’”), and which figures do not come from your table (“Price per unit 49”).
- A single column of numbers can be pasted on the stage.

## [2.8.0] - 2026-12-27

This release brings maps of every country and two new groups of forms: operations and supply chain, sustainability and energy. If you pasted a single column with decimal commas into 2.7.2 or earlier, please check those numbers.

### Added

- Six map forms for the world, every continent, groups of countries such as the EU, and every single country with its regions: values per country as a choropleth map, quantities as circles, shares as rings, trends per country next to the map, continents and countries compared by size, and a country profile. Borders, names in German and English, population and economic output are built in; everything works offline.
- Type the area you need, for example “Kenya” or “South-Eastern Asia”, and let “Fill in countries” in the Data tab write the matching names into the table. Country names are recognized in German and English and as ISO codes, and typing errors get a suggestion.
- Project template “Countries and continents”.
- 15 forms for operations and supply chain, among them equipment effectiveness (OEE), line balancing, process capability, inventory with reorder point, ABC and XYZ classes, machine schedule, on-time delivery (OTIF), waiting time by utilization, the bullwhip effect, order quantity and FMEA with action priority.
- 15 forms for sustainability and energy, among them double materiality, greenhouse gases by scope, reduction pathway, emissions budget, buildings against a decarbonization pathway, load duration curve, merit order, residual load, self-consumption with storage, EU taxonomy ratios, life cycle assessment, climate risks and energy classes.
- Four project templates: production and quality, inventory and supply chain, sustainability report, energy and buildings.

### Fixed

- Pasting a single column from Excel keeps the decimal places: “40,5” no longer becomes 40. The same goes for thousands separators such as “1,234” in English projects. A heading above the column becomes the column name, also if it contains a comma (“Revenue, EUR m”).
- Rounded corners in PowerPoint files have the same radius as in the studio. Thin bars and small labels no longer look distorted in programs other than PowerPoint, such as the macOS preview.
- Numbers and short labels in PowerPoint files stay on one line if the recipient does not have the font: “11” no longer breaks into two lines.

### Changed

- English texts in the location and time forms use American spelling, like the rest of vizfoo.

## [2.7.2] - 2026-12-22

This release makes sure that what you see is what your numbers say.

### Fixed

- Numbers are read correctly when you paste them: “0.125” stays one eighth in German projects too, “+5.000” and “+1,500” keep their value, and dates and times are no longer read as numbers. If one value in a table shows the decimal mark, vizfoo reads the ambiguous ones the same way.
- An empty cell is a missing value, not zero. Charts leave the gap open, analyses calculate without it, and the check tells you how many values are missing. “n/a”, “–” and “#N/A” count as empty.
- Corrected analyses: confidence interval of the total, control limits, payback in the business case, survival curve with ties, median and classes of the histogram, tipping points at zero, decision trees with incomplete probabilities, forecast bias, cohort average, Gini coefficient for few units, plan and actual with negative plans, index without a base value, diverging heatmaps around zero, and fill shapes true to area. Bars now show negative values.
- PDF export shows Central and Eastern European, Turkish, Vietnamese, Greek and Cyrillic letters. Characters that no built-in font contains are placed as an image instead of disappearing.
- Pasting your own numbers onto a sample graphic no longer keeps the title, source and steps of the sample.
- The HTML export for recipients contains only what they need. Storyline, audience and statements of other slides stay with you.
- ZIP exports keep all files, even if graphics share a title.
- PowerPoint fits graphics of different formats onto the slide, MP4 works in 1440p, and portrait videos have the resolution they promise.
- The MCP server reacts at once when the studio tab was closed, exports only the graphic you name, and answers the catalog request in a fraction of the length.
- CSV files saved by Excel in the Windows format keep their umlauts and accents. Percentages and times from Excel arrive as Excel shows them.

### Added

- Automatic backup: vizfoo keeps unsaved changes in your browser and offers to restore them after a crash. Saving deletes the backup, and you can turn it off.
- PowerPoint slides have a real title and alternative text for screen readers. In the studio, screen readers get all values of a graphic, and the arrow keys move through the list of graphics.
- On tablets and phones you can switch between graphics, and all buttons are within reach.
- New options: “More is better” for the waterfall chart and “Lower is better” for targets.
- Shared links to the app show a preview.

### Changed

- The “p&c” button is now called “AI assistant”.
- New projects no longer carry “Classification: internal” in the footer. You can turn it on in the project settings; existing projects keep their setting.
- The test suite checks calculations, number formats, exported text, and the texts and positions of all sample graphics.

## [2.7.1] - 2026-12-12

### Changed

- Texts that vizfoo takes from data, AI answers and imported projects are cleaned of HTML tags more thoroughly, including nested remains.
- The developer tools build test calls and package references without placing outside text into code or patterns.
- The website carries the Google Search Console verification file. Files for the root of the site live in `pages/`, and the release copies them along.

## [2.7.0] - 2026-12-12

vizfoo is easier to find, to connect to your AI assistant and to extend.

### Added

- Set up vizfoo in your AI assistant with one line: the MCP server is available as the npm package `vizfoo-mcp` with the app included, for example `claude mcp add vizfoo -- npx -y vizfoo-mcp`. The setup guide in `mcp/README.md` covers Claude Desktop, Claude Code, Cursor, VS Code, Codex and Gemini CLI.
- Claude Desktop extension: open `vizfoo-mcp-<version>.mcpb` from the release to add vizfoo with one click.
- `vizfoo-mcp --help` and `--version`.
- Every form has its own page in English and German under `forms/` and `de/forms/` on the live demo site, with a preview, the data fields, three steps, related forms and a button that opens the form in vizfoo. Overviews by group and a `sitemap.xml` come with them; the pages use no JavaScript and no external resources.
- New forms can live in `source/src/forms/`, one file each with its English texts next to it. `npm run new:form -- <key>` creates a working, commented example, builds it, renders a preview and reports overflow and missing translations; `--remove` deletes it again.
- English names for the npm commands: `test:quick`, `test:reference`, `check:vendor`, `symbols:lucide`, `new:form`. The German names keep working.
- `node tools/sprache.js vorlage --lang xx` writes translator templates for a further language with the English text next to every entry.
- More English and German gallery search aliases for gauges, swimlanes, hierarchies, mind maps, status charts and timelines.

### Changed

- The developer documentation is in English (`DEVELOPMENT.md`, `LANGUAGES.md`), with the German versions in `DEVELOPMENT.de.md` and `LANGUAGES.de.md`. The new `GLOSSARY.md` explains the German names in the code, and `CONTRIBUTING.md` guides you through "Your first form in 30 minutes" and "Add a language".
- The release attaches the npm package and the Claude Desktop extension, attests both and lists them in `SHA256SUMS`. Publishing to npm uses trusted publishing with provenance and no token.

## [2.6.0] - 2026-12-09

First public release. vizfoo turns a message and its numbers into animated graphics for presentations and reports. It is a single HTML file that runs offline in the browser, with no installation, no server and no account.

### What is in the box

- 256 forms in 11 groups, from bar charts to Sankey, Wardley maps, fault trees and network plans. Each form runs its own analysis and suggests a key sentence.
- Slides made of several parts with a shared action title, half and third slides, and storyline planning for a whole deck.
- Step animation with timeline, time slider for periods, presentation mode and a reading version.
- Export to PowerPoint (animation or Morph), PDF, SVG, PNG, WebM, MP4, GIF, draw.io, CSV, Excel, JSON and interactive HTML that recipients can edit without the studio.
- Checks for contrast, minimum font size, text overflow, number formats, message titles and graphics marked as assumption.
- German and English throughout: interface, graphics, number formats, user guide and quick guide. Interface and graphics can be switched separately.
- AI bridge p&c for any chat assistant, an MCP server with 14 tools for AI applications, and a browser agent interface.
- Designs from color codes, a PowerPoint template or a logo, with areas to keep clear for logo, page number or note.
- Five sample projects with ten graphics each, 23 project templates, and entry links: `#module=<key>`, `#example=<id>`, `#gallery`, `?lang=en` and `?lang=de`.
- Reproducible build: building from source with `npm ci && npm run build` gives the same `vizfoo.html` as the release, with SHA256SUMS, a software bill of materials and a build provenance attestation.

[Unreleased]: https://github.com/gemujekt/vizfoo/compare/v2.9.0...main
[2.9.0]: https://github.com/gemujekt/vizfoo/compare/v2.8.1...v2.9.0
[2.8.1]: https://github.com/gemujekt/vizfoo/compare/v2.8.0...v2.8.1
[2.8.0]: https://github.com/gemujekt/vizfoo/compare/v2.7.2...v2.8.0
[2.7.2]: https://github.com/gemujekt/vizfoo/compare/v2.7.1...v2.7.2
[2.7.1]: https://github.com/gemujekt/vizfoo/compare/v2.7.0...v2.7.1
[2.7.0]: https://github.com/gemujekt/vizfoo/compare/v2.6.0...v2.7.0
[2.6.0]: https://github.com/gemujekt/vizfoo/releases/tag/v2.6.0
