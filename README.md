<div align="center">

<img src=".github/images/zeichen.svg" alt="" width="84">

# vizfoo

### Animated graphics for presentations and reports.<br>Type your message and numbers, vizfoo does the design.

[![CI](https://github.com/gemujekt/vizfoo/actions/workflows/ci.yml/badge.svg)](https://github.com/gemujekt/vizfoo/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/gemujekt/vizfoo?label=release)](https://github.com/gemujekt/vizfoo/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/17944/badge)](https://www.bestpractices.dev/projects/17944)

**[Open vizfoo in your browser](https://gemujekt.github.io/vizfoo/?lang=en)** &nbsp;·&nbsp; [Download vizfoo.html](https://github.com/gemujekt/vizfoo/releases/latest/download/vizfoo.html) &nbsp;·&nbsp; [User guide](https://gemujekt.github.io/vizfoo/guide/) &nbsp;·&nbsp; [Deutsch](#deutsch)

<br>

<a href="https://gemujekt.github.io/vizfoo/?lang=en">
  <img src=".github/images/app.jpg" alt="vizfoo with the urban mobility sample project: a bubble chart moving from 2018 to 2026" width="900">
</a>

<sub>One HTML file. Runs offline in Chrome, Edge, Firefox and Safari. Nothing to install, no account.</sub>

</div>

## From a message to a finished slide

<table>
<tr>
<td width="33%" valign="top">

**1 · Pick a form**

Start from one of 292 chart, diagram and slide forms, or from a sample project with ten finished graphics.

</td>
<td width="33%" valign="top">

**2 · Say what matters**

Write the key message as the title, paste your numbers from Excel. Layout, colors and labels follow on their own.

</td>
<td width="33%" valign="top">

**3 · Present or export**

Play it step by step in the browser, or export to PowerPoint with animation, PDF, SVG, video or Excel.

</td>
</tr>
</table>

## What you can make

<table>
<tr>
<td align="center" width="33%"><a href="https://gemujekt.github.io/vizfoo/?lang=en#module=blasenzeit"><img src=".github/images/blasenzeit.jpg" alt="Moving bubbles over time"></a><br><b>Moving bubbles</b><br><sub>how positions change over the years</sub></td>
<td align="center" width="33%"><a href="https://gemujekt.github.io/vizfoo/?lang=en#module=alluvial"><img src=".github/images/alluvial.jpg" alt="Alluvial diagram"></a><br><b>Flows between groups</b><br><sub>who moved where</sub></td>
<td align="center" width="33%"><a href="https://gemujekt.github.io/vizfoo/?lang=en#module=topo"><img src=".github/images/topo.jpg" alt="Data landscape with contour lines"></a><br><b>Data landscape</b><br><sub>peaks and valleys in scattered values</sub></td>
</tr>
<tr>
<td align="center"><a href="https://gemujekt.github.io/vizfoo/?lang=en#module=wardley"><img src=".github/images/wardley.jpg" alt="Wardley map"></a><br><b>Wardley map</b><br><sub>strategy along the value chain</sub></td>
<td align="center"><a href="https://gemujekt.github.io/vizfoo/?lang=en#module=rose"><img src=".github/images/rose.jpg" alt="Seasonal rose"></a><br><b>Seasonal rose</b><br><sub>when in the year things happen</sub></td>
<td align="center"><a href="https://gemujekt.github.io/vizfoo/?lang=en#module=chord"><img src=".github/images/chord.jpg" alt="Chord diagram"></a><br><b>Connections</b><br><sub>exchange between places or teams</sub></td>
</tr>
<tr>
<td align="center"><a href="https://gemujekt.github.io/vizfoo/?lang=en#module=themenfluss"><img src=".github/images/themenfluss.jpg" alt="Theme river"></a><br><b>Theme river</b><br><sub>topics rising and fading</sub></td>
<td align="center"><a href="https://gemujekt.github.io/vizfoo/?lang=en#module=netzwerk"><img src=".github/images/netzwerk.jpg" alt="Network"></a><br><b>Network</b><br><sub>who depends on whom</sub></td>
<td align="center"><a href="https://gemujekt.github.io/vizfoo/?lang=en#module=marey"><img src=".github/images/marey.jpg" alt="Timetable chart"></a><br><b>Timetable chart</b><br><sub>runs and handovers over a day</sub></td>
</tr>
</table>

<p align="center"><b><a href="https://gemujekt.github.io/vizfoo/?lang=en#gallery">See all 292 forms in the gallery</a></b> &nbsp;·&nbsp; click any picture to open it in vizfoo</p>

<p align="center">Every form also has its own page with a preview and a short guide: <a href="https://gemujekt.github.io/vizfoo/forms/">browse all forms</a> (also <a href="https://gemujekt.github.io/vizfoo/de/forms/">in German</a>).</p>

## Work with your AI assistant

vizfoo comes with a small local server for the Model Context Protocol. Claude, Cursor, VS Code, Codex, Gemini CLI and other assistants can then create, change, check and export graphics, and you watch every step in the open studio. One line sets it up, for example in Claude Code:

```sh
claude mcp add vizfoo -- npx -y vizfoo-mcp
```

Other applications use the command `npx` with the arguments `-y vizfoo-mcp` (Node.js 18 or later). In Claude Desktop, open `vizfoo-mcp-<version>.mcpb` from the [latest release](https://github.com/gemujekt/vizfoo/releases/latest). The [setup guide](mcp/README.md) has the entry for each application and the way with a path for a clone.

[![vizfoo MCP server on Glama](https://glama.ai/mcp/servers/gemujekt/vizfoo/badges/score.svg)](https://glama.ai/mcp/servers/gemujekt/vizfoo)

No MCP at work? **p&c** gives Microsoft Copilot or any chat assistant an instruction and the form catalog. Paste its answer back, vizfoo repairs what does not fit and shows you each fix. [More about the AI connection](mcp/README.md)

## Work together with files

Two people changed the same presentation? vizfoo merges both versions when you save, or when you drag the second file into the window. Where the entries differ, both are kept as finished slides until you decide. Removed slides can be brought back, and a clean copy for sharing leaves out earlier values.

Mehrere Personen bearbeiten dieselbe Präsentation mit Dateien: vizfoo führt die Fassungen beim Speichern oder beim Hineinziehen zusammen. Weichen Eingaben voneinander ab, bleiben beide bis zur Auswahl erhalten.

## Your brand, without code

Take colors from a PowerPoint template, a logo or a list of color codes. vizfoo adds shades, chart colors and a dark variant, checks contrast and color vision, and keeps the design with the project. Teams that want fonts, icons and interface in their own look build an [edition](DEVELOPMENT.md#editionen).

## Get started

1. [Download `vizfoo.html`](https://github.com/gemujekt/vizfoo/releases/latest/download/vizfoo.html) and open it, or use the [browser version](https://gemujekt.github.io/vizfoo/?lang=en).
2. Click **New graphic**, or open a sample project from the menu.
3. Press **Save**: the file keeps your work inside itself. Send it on and others can open, present and change it.

<details>
<summary><b>Build it yourself</b></summary>

<br>

Python 3 is enough:

```bash
git clone https://github.com/gemujekt/vizfoo.git
cd vizfoo/source && python3 build.py      # writes dist/vizfoo.html
```

For development with tests:

```bash
cd source
npm ci && npx playwright install chromium
npm run build && npm run test:quick
```

Code identifiers stay German; the developer documentation is in English, see [DEVELOPMENT.md](DEVELOPMENT.md) and the [glossary](GLOSSARY.md).

</details>

<a id="verify-your-download"></a>
<details>
<summary><b>Verify your download</b></summary>

<br>

Every release is built by GitHub Actions from the tagged source and carries checksums, a build provenance attestation and a software bill of materials.

```bash
sha256sum --ignore-missing -c SHA256SUMS
gh attestation verify vizfoo.html --repo gemujekt/vizfoo
```

The build is reproducible: `npm ci && npm run build` on the tag gives the same SHA-256 as the release file. Bundled libraries are compared byte by byte with their npm packages (`npm run pruefen:vendor`).

</details>

<details>
<summary><b>What is in the box</b></summary>

<br>

- 292 forms in 13 groups, from bar charts to Sankey, Wardley maps, fault trees and network plans
- Slides from several parts, half and third slides, storyline planning
- Step animation with timeline, presentation mode and a reading version
- Export to PowerPoint (animation or Morph), PDF, SVG, PNG, WebM, MP4, GIF, draw.io, CSV, Excel, JSON and interactive HTML
- Checks for contrast, minimum font size, text overflow, number formats and message titles
- German and English throughout, including number formats
- Five sample projects with ten graphics each

Full list of changes: [CHANGELOG.md](CHANGELOG.md)

</details>

## Join in

You can help without writing code and without speaking German. Questions and ideas go to [Discussions](https://github.com/gemujekt/vizfoo/discussions), bugs to [Issues](https://github.com/gemujekt/vizfoo/issues).

- **Add a form.** `npm run new:form -- <key>` creates a working, commented example in `source/src/forms/`. The guide [Your first form in 30 minutes](CONTRIBUTING.md#your-first-form-in-30-minutes) takes you from there to a pull request.
- **Translate.** vizfoo speaks German and English, and a third language is welcome. `node tools/sprache.js vorlage --lang fr` writes translator files with the English text next to every entry; [Add a language](CONTRIBUTING.md#add-a-language) explains the rest.
- **Check and report.** Look at sample projects, exports and English texts, and tell us what reads oddly. Issues marked [good first issue](https://github.com/gemujekt/vizfoo/labels/good%20first%20issue) are a good start.

The developer documentation is in English: [CONTRIBUTING.md](CONTRIBUTING.md), [DEVELOPMENT.md](DEVELOPMENT.md), [LANGUAGES.md](LANGUAGES.md) and a [glossary](GLOSSARY.md) of the German names in the code. Please report security problems privately, see [SECURITY.md](SECURITY.md). Found a wrong calculation, an awkward text or an accessibility problem in the sample content? Tell us via [CONTENT-FEEDBACK.md](CONTENT-FEEDBACK.md). How vizfoo relates to the EU AI Act: [AI-ACT-STATEMENT.md](AI-ACT-STATEMENT.md).

vizfoo is free software under the [MIT license](LICENSE). Bundled libraries and their licenses: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

---

<a id="deutsch"></a>

<details>
<summary><b>Deutsch</b></summary>

<br>

**vizfoo macht aus Aussage und Zahlen bewegte Grafiken für Präsentationen und Berichte.** Eine einzige HTML-Datei, offline im Browser, ohne Installation und ohne Konto.

1. [`vizfoo.html` herunterladen](https://github.com/gemujekt/vizfoo/releases/latest/download/vizfoo.html) und öffnen oder direkt die [Browserfassung](https://gemujekt.github.io/vizfoo/) nutzen.
2. **Neue Grafik** wählen oder ein Beispielprojekt öffnen.
3. Aussage als Titel schreiben, Zahlen aus Excel einfügen, Schritte abspielen oder nach PowerPoint, PDF, SVG oder Video exportieren.

Jede Form hat eine eigene Seite mit Vorschau und kurzer Anleitung: [alle Formen auf Deutsch](https://gemujekt.github.io/vizfoo/de/forms/). KI-Assistenten binden vizfoo mit einer Zeile an, etwa in Claude Code mit `claude mcp add vizfoo -- npx -y vizfoo-mcp`; die Einrichtung für weitere Anwendungen steht in [mcp/README.md](mcp/README.md).

Oberfläche, Formen, Beispiele und Zahlenformate gibt es vollständig auf Deutsch. Die KI-Anbindung, eigene Designs und die Entwicklung sind im [Benutzerhandbuch](https://gemujekt.github.io/vizfoo/guide/vizfoo-Benutzerhandbuch.html) (kurz: [Kurzanleitung](https://gemujekt.github.io/vizfoo/guide/vizfoo-Kurzanleitung.html)) und in [DEVELOPMENT.de.md](DEVELOPMENT.de.md) beschrieben.

</details>
