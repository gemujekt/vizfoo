# Changelog

All notable changes to vizfoo are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/). German release notes are in [RELEASE-NOTES.md](RELEASE-NOTES.md).

## [Unreleased]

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

[Unreleased]: https://github.com/gemujekt/vizfoo/compare/v2.7.1...HEAD
[2.7.1]: https://github.com/gemujekt/vizfoo/compare/v2.7.0...v2.7.1
[2.7.0]: https://github.com/gemujekt/vizfoo/compare/v2.6.0...v2.7.0
[2.6.0]: https://github.com/gemujekt/vizfoo/releases/tag/v2.6.0
