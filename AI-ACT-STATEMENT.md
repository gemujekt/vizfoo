# Erklärung zur KI-Verordnung (EU) 2024/1689 / EU AI Act statement

Status: Einschätzung des Herausgebers für diese Version von vizfoo. Sie ist keine Rechtsberatung und keine Konformitätserklärung. Sie gilt nur für vizfoo selbst, nicht für KI-Assistenten oder KI-Anwendungen, die Nutzer zusammen mit vizfoo verwenden.

Status: the publisher's assessment for this version of vizfoo. It is neither legal advice nor a declaration of conformity. It covers vizfoo itself, not the AI assistants or AI applications users combine with vizfoo.

## Was vizfoo tut / What vizfoo does

vizfoo ist eine einzelne HTML-Datei, die im Browser läuft und aus Texten und Zahlen der Nutzer Grafiken, Folien und Animationen erzeugt. Diagramme, Auswertungen und Kernsätze (zum Beispiel „5,9-mal so viele Werte wie bei einer Normalverteilung“) entstehen aus festen, im Quellcode einsehbaren Rechenregeln. Sie lernen nicht aus Daten und ändern sich nicht im Betrieb. Alle Inhalte, Aussagen und Freigaben bestimmen Menschen.

vizfoo is a single HTML file that runs in the browser and turns the user's texts and numbers into graphics, slides and animations. Charts, analyses and key sentences (for example “5.9 times as many values as under a normal distribution”) come from fixed calculation rules that can be read in the source code. They do not learn from data and do not change in operation. People decide every content, statement and approval.

## Kein Modell, keine Verbindung / No model, no connection

- vizfoo enthält kein Sprachmodell und kein anderes trainiertes Modell und ruft keines auf.
- Die direkt geöffnete Datei baut keine Netzverbindung auf. Ihre Content-Security-Policy erlaubt Verbindungen nur zu `data:` und `blob:`.
- Projekte bleiben in der Datei oder im Browser der Nutzer. vizfoo überträgt keine Inhalte an den Herausgeber oder an Dritte.

- vizfoo contains no language model or other trained model and calls none.
- The file opened directly makes no network connection. Its Content Security Policy allows connections to `data:` and `blob:` only.
- Projects stay in the file or in the user's browser. vizfoo sends no content to the publisher or to third parties.

## p&c, die KI-Brücke / p&c, the AI bridge

- p&c erzeugt Text: eine Anweisung und einen Modulkatalog für einen KI-Assistenten, den die Nutzer selbst wählen und selbst bedienen (zum Beispiel Microsoft Copilot). vizfoo sendet diesen Text nicht; die Nutzer kopieren ihn.
- Die Antwort des Assistenten fügen die Nutzer selbst ein. vizfoo prüft sie nach festen Regeln, zeigt einen Übernahmebericht mit jeder Korrektur und übernimmt nur die Grafiken, die die Nutzer auswählen. Jede Übernahme lässt sich rückgängig machen.

- p&c produces text: instructions and a module catalogue for an AI assistant that users choose and operate themselves (for example Microsoft Copilot). vizfoo does not send this text; users copy it.
- Users paste the assistant's answer themselves. vizfoo checks it with fixed rules, shows an import report listing every correction and imports only the graphics users select. Every import can be undone.

## MCP-Server und Browser-Werkzeuge / MCP server and browser tools

- Der optionale MCP-Server (`mcp/vizfoo-mcp.js`) macht vizfoo zu einem Werkzeug einer KI-Anwendung, die die Nutzer selbst betreiben (zum Beispiel Claude, Cursor oder VS Code). Er läuft auf dem eigenen Rechner, lauscht nur auf 127.0.0.1 und prüft Host und Herkunft jeder Anfrage. Dieselben Werkzeuge stehen Browser-Agenten als `window.vizfoo` zur Verfügung.
- Die Werkzeuge erzeugen und ändern Grafiken nach denselben festen Regeln wie die Bedienung von Hand. Jede Änderung ist im Studio sichtbar und lässt sich rückgängig machen.

- The optional MCP server (`mcp/vizfoo-mcp.js`) makes vizfoo a tool of an AI application that users operate themselves (for example Claude, Cursor or VS Code). It runs on the user's own computer, listens on 127.0.0.1 only and checks the host and origin of every request. The same tools are available to browser agents as `window.vizfoo`.
- The tools create and change graphics with the same fixed rules as manual editing. Every change is visible in the studio and can be undone.

## Einordnung / Classification

Nach Einschätzung des Herausgebers ist vizfoo kein KI-System im Sinne von Art. 3 Nr. 1 KI-VO, weil es keine aus Daten abgeleiteten Ausgaben erzeugt, und kein KI-Modell mit allgemeinem Verwendungszweck. Die Anbindung an einen KI-Assistenten oder eine KI-Anwendung ändert daran nichts: Das KI-System ist dann der Assistent oder die Anwendung der Nutzer.

In the publisher's assessment, vizfoo is not an AI system under Art. 3(1) of the AI Act, because it generates no outputs inferred from data, and it is not a general-purpose AI model. Connecting it to an AI assistant or AI application does not change this: the AI system is then the user's assistant or application.

## Pflichten der Nutzer / Users' obligations

Wer vizfoo zusammen mit einem KI-Assistenten oder einer KI-Anwendung einsetzt, betreibt dieses KI-System und prüft selbst, welche Rolle und Pflichten sich daraus ergeben, insbesondere aus Art. 4 (KI-Kompetenz) und Art. 50 (Transparenz, etwa bei veröffentlichten Texten, die eine KI erzeugt hat), sowie die Bedingungen des gewählten Anbieters. vizfoo kennzeichnet Beispielwerte als solche; ob eine Grafik mit Hilfe einer KI entstanden ist, kennzeichnen die Nutzer bei Bedarf selbst, zum Beispiel in Quelle oder Fußnote.

Whoever uses vizfoo together with an AI assistant or AI application operates that AI system and assesses their own role and obligations, in particular under Art. 4 (AI literacy) and Art. 50 (transparency, for example for published text generated by AI), as well as the terms of the chosen provider. vizfoo labels sample values as such; users label a graphic made with the help of AI themselves where required, for example in the source or footnote.

## Zweckbestimmung und Grenzen / Intended purpose and limits

- Zweck: Grafiken, Folien und Animationen für Präsentation, Bericht und Entscheidungsvorlage gestalten.
- Nicht vorgesehen: Entscheidungen über natürliche Personen, die Verwendung als Sicherheitsbauteil und jede Verwendung in einem Bereich nach Anhang III KI-VO.
- Die Rechenregeln der Module sind beschrieben und getestet. Für die Richtigkeit der eingegebenen Daten und der daraus gezogenen Schlüsse sind die Nutzer verantwortlich.

- Purpose: designing graphics, slides and animations for presentations, reports and decision papers.
- Not intended for decisions about natural persons, use as a safety component or any use in an area listed in Annex III of the AI Act.
- The modules' calculation rules are documented and tested. Users are responsible for the accuracy of the data they enter and the conclusions they draw from it.

## Rückmeldung / Feedback

Hinweise zu dieser Einschätzung oder zu Inhalten von vizfoo nimmt der Herausgeber gerne entgegen, siehe [CONTENT-FEEDBACK.md](CONTENT-FEEDBACK.md). Sicherheitsprobleme bitte vertraulich melden, siehe [SECURITY.md](SECURITY.md).

The publisher welcomes comments on this assessment or on vizfoo's content, see [CONTENT-FEEDBACK.md](CONTENT-FEEDBACK.md). Please report security problems privately, see [SECURITY.md](SECURITY.md).
