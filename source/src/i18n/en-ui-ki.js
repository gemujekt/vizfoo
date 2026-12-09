/* Vizfoo · Englisch für die KI-Anbindung (41-ki.js): Dialog, Statusmeldungen, Menüeintrag */
'use strict';
GS.I18N.add('en', {
  'KI-Anbindung': 'AI connection',
  'KI-Anbindung …': 'AI connection …',
  'Mit eigener KI-Anwendung arbeiten: MCP, Browser-Agenten, Aufruf als Text': 'Work with your own AI application: MCP, browser agents, call as text',
  '{a}: {n} übernommen': '{a}: {n} imported',
  '{a}: mit der KI-Anwendung verbunden': '{a}: connected to the AI application',
  'Verbunden mit dem lokalen MCP-Server.': 'Connected to the local MCP server.',
  'Ein anderes Fenster hat die Verbindung übernommen. Laden Sie diese Seite neu, um sie zurückzuholen.': 'Another window has taken over the connection. Reload this page to bring it back.',
  'Der lokale MCP-Server antwortet nicht. Läuft die KI-Anwendung noch?': 'The local MCP server does not respond. Is the AI application still running?',
  'Diese Datei ist direkt geöffnet: Browser-Agenten und der Aufruf unten funktionieren; für MCP startet die KI-Anwendung den Server und öffnet {produkt} selbst.': 'This file is opened directly: browser agents and the call below work; for MCP the AI application starts the server and opens {produkt} itself.',
  'Aufrufe in dieser Sitzung: {n}, zuletzt {w}.': 'Calls in this session: {n}, most recently {w}.',
  '1. KI-Anwendung mit MCP (Claude, Cursor, VS Code, Codex und andere)': '1. AI application with MCP (Claude, Cursor, VS Code, Codex and others)',
  'Tragen Sie den Server in die Einstellungen Ihrer KI-Anwendung ein. Sie startet ihn selbst, öffnet {produkt} im Browser und arbeitet sichtbar in Ihrem Projekt: Grafiken anlegen, ändern, prüfen, als Bild ansehen und exportieren.': 'Add the server to the settings of your AI application. It starts the server itself, opens {produkt} in the browser and works visibly in your project: create, change and check graphics, look at them as images and export them.',
  'Eintrag für die MCP-Einstellungen': 'Entry for the MCP settings',
  'Eintrag kopieren': 'Copy entry',
  'Voraussetzung: Node.js ab Version 18. Der Server liegt im Ordner „mcp“ neben dieser Datei; Pfad anpassen.': 'Requires Node.js 18 or later. The server is in the folder “mcp” next to this file; adjust the path.',
  '2. Browser-Agenten': '2. Browser agents',
  'Agenten, die Ihren Browser bedienen, finden dieselben Werkzeuge in der Seite: als window.vizfoo (werkzeuge(), aufruf(name, argumente)) und, wo der Browser es anbietet, über WebMCP.': 'Agents that operate your browser find the same tools in the page: as window.vizfoo (werkzeuge(), aufruf(name, argumente)) and, where the browser offers it, through WebMCP.',
  'WebMCP ist in diesem Browser aktiv.': 'WebMCP is active in this browser.',
  'WebMCP ist in diesem Browser nicht aktiv.': 'WebMCP is not active in this browser.',
  '3. Aufruf als Text': '3. Call as text',
  'Für Agenten, die nur klicken und tippen, und zum Ausprobieren: Aufruf einfügen, ausführen, Ergebnis lesen.': 'For agents that only click and type, and for trying it out: paste a call, run it, read the result.',
  'Aufruf (JSON mit werkzeug und argumente)': 'Call (JSON with the keys werkzeug and argumente)',
  'Ausführen': 'Run',
  'Werkzeuge auflisten': 'List tools',
  'Ergebnis': 'Result'
});
