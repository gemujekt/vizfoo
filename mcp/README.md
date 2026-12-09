# vizfoo with your own AI application

vizfoo can be driven by the AI application you already use. There are three ways in; all of them reach the same 14 tools, and all of them work in the studio that is open in your browser, so you see every change and can undo it.

| Way | For | What you need |
|---|---|---|
| **MCP server** (this folder) | Claude Desktop, Claude Code, Cursor, VS Code, Codex, Gemini CLI and any other application that starts local MCP servers | Node.js 18 or later |
| **Browser agents** | Agents that operate your browser (browser extensions, computer use, Playwright-based agents) | nothing; open `vizfoo.html` |
| **Call as text** | Agents that can only click and type; trying things out | nothing; "More functions → AI connection …" |

The existing bridge p&c (copy a brief, paste the answer) stays as it is and needs none of this.

## MCP server

Add the server to the MCP settings of your application; adjust the path:

```json
{
  "mcpServers": {
    "vizfoo": { "command": "node", "args": ["/path/to/mcp/vizfoo-mcp.js"] }
  }
}
```

Claude Code: `claude mcp add vizfoo -- node /path/to/mcp/vizfoo-mcp.js`

Then ask for what you want, for example: "Make three slides from this table in vizfoo, the second one as half a slide on the right, and export them to PowerPoint." On the first call the server opens the studio at `http://127.0.0.1:4747/` in your default browser. Keep that tab open; the AI application works in it.

The work appears only in that tab, not in a copy of the file you opened yourself and not under another port. The server tells the AI application the address (in its instructions and with the first result), so you can ask it where the studio is. If a tab from an earlier session is still open, it reconnects and no new window comes to the front; the first result says so. If you open the address a second time or reload the tab, the new tab takes over and shows the same project: the connected tab reports the state of the project to the server, which hands it to the next tab. The server keeps that state in memory only, so save or export what you want to keep. After an update, reload the tab (export the project first): as long as the page and the tool list have different versions, every result carries a warning and names the application file.

| Option | Environment variable | Meaning |
|---|---|---|
| `--app <file.html>` | `VIZFOO_APP` | application file; default `../dist/vizfoo.html`, then `vizfoo.html` next to or above this folder. Any edition works. |
| `--port <n>` | `VIZFOO_PORT` | preferred port, default 4747; if taken, the next free port is used |
| `--ordner <folder>` | `VIZFOO_EXPORT` | folder for exported files, default `~/vizfoo-Export` |
| `--kein-browser` | | do not open the browser; the address is named in the error text and in the log |

### Tools

| Tool | Purpose |
|---|---|
| `vizfoo_anleitung` | rules, JSON format and module keys; read first. With `thema: "storyline"`: how to plan a deck |
| `vizfoo_storyline` | plan the story before building: core message, audience, one message per slide with role, evidence and form; link slides to it, see what is still open |
| `vizfoo_katalog`, `vizfoo_modul` | find a module; fields, data columns and a complete example |
| `vizfoo_projekt`, `vizfoo_grafik` | what is in the project; one graphic as JSON |
| `vizfoo_schreiben` | create graphics, replace a graphic, change only its texts, or start a new project. A slide made of several parts is `modul: "folie"` with `aufteilung` and `teile` (charts, diagrams, text blocks), or a part goes into a field of an existing slide with `folie` and `feld` |
| `vizfoo_aendern` | single properties: texts, format, position and scale of slide parts, frame, fields |
| `vizfoo_ordnen`, `vizfoo_einstellen`, `vizfoo_rueckgaengig` | order, delete, select, put a graphic into a slide field or detach a part; title and design; undo |
| `vizfoo_pruefen`, `vizfoo_bild` | built-in check; the graphic as a PNG the model can look at |
| `vizfoo_exportieren` | PowerPoint, PDF, PNG, SVG, HTML, draw.io, JSON, Excel, CSV; written to the export folder |

### How it works, and what it does not do

The AI application talks to the server over stdin/stdout. The server serves the unchanged application file on `127.0.0.1` and adds one meta element with the path of the bridge; the page fetches calls by long polling, runs them in the studio (`source/src/41-ki.js`) and returns the result. The script hashes in the content security policy stay valid; the served copy may connect to this server only (`connect-src 'self'`).

- The server listens on `127.0.0.1` only and rejects requests with a foreign `Host` or `Origin` header (other websites, DNS rebinding).
- It has no tools for files, shell or network. It writes exported files into the export folder and nowhere else.
- A file opened directly from disk (`file://`) makes no network connection at all, as before.
- Graphics, titles and data you ask the AI application to work on are sent to that application's model provider, as with everything else you give it. The server itself sends nothing anywhere.

The list of tools the server announces is `werkzeuge.json`. It is generated from the built app with `node tools/ki-werkzeuge.js` (in `source/`); the test suite checks that both agree.

## Browser agents

Every studio page offers the same tools to agents that can run script in the page:

```js
await vizfoo.aufruf('vizfoo_anleitung');                 // instructions
vizfoo.werkzeuge();                                      // tools with JSON schema
await vizfoo.aufruf('vizfoo_schreiben', { grafiken: [{ modul: 'saeulen', titel: '…', daten: { … } }] });
await vizfoo.aufruf('vizfoo_bild', { breite: 960 });     // { bild: { mime, base64 } }
```

Where the browser offers WebMCP (`document.modelContext`, in Chrome and Edge behind an origin trial or flag at the time of writing), the tools are registered there as well; the dialog "AI connection" shows whether it is active. WebMCP needs a secure context with a real origin, so use the address of the MCP server or another local web server rather than `file://`.

Agents that only see and click use "More functions → AI connection …": paste `{"werkzeug": "vizfoo_projekt", "argumente": {}}` into the field "Call", press "Run", read the result.

---

# vizfoo mit der eigenen KI-Anwendung (Kurzfassung)

Drei Wege führen zu denselben 14 Werkzeugen; die Arbeit geschieht immer sichtbar im geöffneten Studio und lässt sich rückgängig machen.

1. **MCP-Server**: den Eintrag oben in die MCP-Einstellungen der KI-Anwendung übernehmen (Pfad anpassen, Node.js ab 18). Beim ersten Aufruf öffnet der Server das Studio unter `http://127.0.0.1:4747/`; die Arbeit erscheint nur in diesem Fenster. Die KI-Anwendung erfährt die Adresse mit der Anmeldung und dem ersten Ergebnis. Ein noch geöffnetes Fenster verbindet sich wieder, ohne nach vorn zu kommen. Ein neu geöffnetes oder neu geladenes Fenster übernimmt die Verbindung und zeigt dasselbe Projekt; der Server hält dessen Stand nur im Speicher. Weicht der Stand der Seite von dem der Werkzeugliste ab (Fenster vor einer Aktualisierung geöffnet, veraltete Anwendungsdatei), steht das in jedem Ergebnis. Exporte landen in `~/vizfoo-Export` (Option `--ordner`).
2. **Browser-Agenten**: `window.vizfoo.werkzeuge()` und `await window.vizfoo.aufruf(name, argumente)`; dazu WebMCP, wo der Browser es anbietet.
3. **Aufruf als Text**: „Weitere Funktionen → KI-Anbindung …“, Aufruf einfügen, „Ausführen“.

Der Server lauscht nur auf `127.0.0.1`, weist fremde Webseiten ab, hat keine Werkzeuge für Dateien oder Befehle und schreibt nur in den Exportordner. Die direkt geöffnete Datei baut weiterhin keine Netzverbindung auf. Die bisherige KI-Brücke p&c bleibt unverändert.
