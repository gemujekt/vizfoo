# Teil D des Benutzerhandbuchs: p&c, Export, Empfänger, Tastenkürzel, Probleme, Grenzen, Glossar
# erwartet: kap(), bild(), zwei(); Platzhalter §NAME§, §SYMBOLE§ ersetzt der Generator

# ------------------------------------------------------------------ p&c
kap('pc', 'p&c bereitet Inhalte mit einem KI-Assistenten vor, das Studio prüft und übernimmt sie', '''
<p>p&amp;c ist die Brücke zwischen dem Studio und einem KI-Assistenten, zum Beispiel Microsoft 365 Copilot oder einem anderen Chat-Assistenten. Das Studio erzeugt dafür eine Anweisung, eine Wissensdatei und kurze Aufträge. Der Assistent antwortet mit Inhalten, Daten, Struktur und Animationsschritten im JSON-Format. Das Studio liest die Antwort, prüft jede Angabe gegen die Liste der Module und Felder und baut daraus Grafiken in Ihrem Design.</p>
<div class="box"><b>Nur Daten, nichts wird ausgeführt.</b> Das Studio stellt keine Verbindung zum Assistenten her; Sie kopieren Aufträge und Antworten selbst hin und her. Aus einer Antwort wird kein Programmcode ausgeführt: Das Studio übernimmt nur Angaben, die es als Modul, Feld, Datenspalte oder Baustein kennt. HTML-Auszeichnungen in Texten entfernt es, unbekannte Angaben ignoriert es und nennt sie im Übernahmebericht. Farben kommen immer aus dem Design, nie aus der Antwort.</div>
<p>Sie öffnen p&amp;c über den Knopf „KI-Assistent“ in der Kopfleiste. Der Dialog „KI-Assistent (p&amp;c): Inhalte erzeugen und übernehmen“ hat drei Reiter: „Auftrag erzeugen“, „Antwort übernehmen“ und „p&amp;c einrichten“. In Knöpfen und Meldungen nennt das Studio auch den eingerichteten Assistenten „p&amp;c“, etwa in „Antwort von p&amp;c“.</p>

<h3>Einmalig einrichten</h3>
''' + bild('62-pc-einrichten', 'Reiter p&c einrichten', cap='Reiter „p&amp;c einrichten“: Anweisung mit Zeichenzahl, Knöpfe für Anweisung und Wissensdatei') + '''
<ol class="schritte">
<li>Im Dialog den Reiter „p&amp;c einrichten“ öffnen. Über dem Feld steht die Länge der Anweisung, etwa „Anweisung (7.775 von 8.000 Zeichen)“. Sie bleibt in beiden Sprachen unter 8.000 Zeichen und passt damit in das Anweisungsfeld eines Agenten in Microsoft 365 Copilot.</li>
<li>Im Assistenten einen Agenten anlegen. „Anweisung kopieren“ und den Text in das Feld „Anweisungen“ des Agenten einfügen. „Anweisung als Datei“ speichert denselben Text als Markdown-Datei <code>§NAME§-Anweisung.md</code>.</li>
<li>„Wissensdatei (Modulkatalog)“ herunterladen (<code>§NAME§-Modulkatalog.md</code>) und dem Agenten als Wissen hinzufügen. Die Datei beschreibt alle 292 Module, auch die Folie aus mehreren Teilen mit ihren Feldern, mit Zweck, Feldern, Datenspalten, Animationsplänen und einem vollständigen Beispiel, dazu Regeln, Format, Szenensprache und alle Symbolbegriffe der §SYMBOLE§. Die Anweisung verweist ausdrücklich auf diese Datei.</li>
<li>Ohne Agent: Die Anweisung an den Anfang eines neuen Chats stellen und die Wissensdatei anhängen. Danach genügen in beiden Fällen die kurzen Aufträge aus dem ersten Reiter.</li>
</ol>
<p>Die Anweisung legt fest, was der Assistent liefert: genau einen JSON-Codeblock ohne Text davor oder danach, einen Aussage-Titel mit höchstens 110 Zeichen, eine Quelle, sobald Zahlen vorkommen, keine erfundenen Zahlen (Platzhalter werden als Annahme gekennzeichnet), Zahlen in den Daten als JSON-Zahl, keine Geviertstriche und keine Wörter in Großbuchstaben, nur Modulschlüssel und Feldnamen aus dem Katalog, eine freie Szene, wenn kein Modul passt, je Animationsschritt einen Gedanken mit Bildunterschrift und die Auftragskennung unverändert zurück. Sind Aussage, Zielgruppe oder Material unklar, stellt der Assistent zuerst höchstens drei Rückfragen.</p>

<h3>Sprache der Anweisung</h3>
<p>Anweisung, Wissensdatei und Aufträge folgen der <b>Sprache der Grafiken</b>, nicht der Sprache der Oberfläche. Steht das Projekt auf Englisch, entstehen sie auf Englisch (Dateinamen <code>§NAME§ instructions.md</code> und <code>§NAME§ module catalog.md</code>). Weichen Oberfläche und Grafiksprache voneinander ab, sagt ein Hinweis im Dialog, in welcher Sprache die Texte erzeugt werden. Die Schlüssel des Formats (<code>modul</code>, <code>titel</code>, <code>felder</code>, <code>daten</code> …) bleiben in beiden Sprachen deutsch.</p>
<p>Für einen englischsprachigen Agenten stellen Sie die Sprache der Grafiken auf Englisch (Sprachknopf in der Kopfleiste oder „Projekt-Einstellungen“, siehe <a href="#sprache">Sprache</a>) und kopieren dann Anweisung und Wissensdatei. Antworten auf Deutsch und auf Englisch übernimmt das Studio unabhängig von dieser Einstellung.</p>

<h3>Einen Auftrag erzeugen</h3>
''' + bild('60-pc-auftrag', 'Reiter Auftrag erzeugen', cap='Reiter „Auftrag erzeugen“: links die Aufträge, rechts Felder und der fertige Auftragstext') + '''
<ol class="schritte">
<li>Links einen Auftrag wählen. Ein Kasten oben erklärt, wofür er gedacht ist; Aufträge zur aktuellen Grafik nennen deren Titel.</li>
<li>Die Felder füllen, etwa Material, Frage oder Zielgruppe. Leere Felder erscheinen im Auftrag als <code>[Bezeichnung]</code>; der Assistent fragt dann nach. Bei drei Aufträgen wählen Sie zusätzlich ein Modul oder lassen „passendes Modul selbst wählen“ stehen; ein gewähltes Modul bringt seine Felder und ein Beispiel in den Auftrag.</li>
<li>Der fertige Text steht im Feld „Auftrag für p&amp;c“ mit seiner Zeichenzahl. „Auftrag kopieren“ und im Chat des Assistenten einfügen.</li>
<li>„Weiter zur Antwort“ wechselt in den Reiter „Antwort übernehmen“. Neben den Knöpfen steht, was nach der Antwort zu tun ist.</li>
</ol>
<p>Aufträge der Gruppen „Erstellen“ und „Verbessern“ enden mit einer kurzen Qualitätsprüfung und der Ausgaberegel: genau ein JSON-Codeblock; wird die Antwort zu lang, liefert der Assistent die ersten Grafiken vollständig und nach Ihrem „weiter“ die übrigen.</p>
<div class="tab"><table><thead><tr><th>Gruppe</th><th>Auftrag</th><th>Wofür</th></tr></thead><tbody>
<tr><td rowspan="8">Erstellen</td><td>Grafik aus einer Tabelle</td><td>Kennzahlen aus Excel, Bericht oder Auswertung als Diagramm mit Aussage-Titel und zwei bis fünf Animationsschritten. Felder: Tabelle oder Datei, Frage, Zielgruppe, Modul.</td></tr>
<tr><td>Schaubild aus einer Beschreibung</td><td>Architektur, Datenfluss, Prozess oder Zuständigkeiten aus Konzepttext oder Mailverlauf; höchstens 14 Elemente. Felder: Material, Art des Schaubilds, Zielgruppe, Modul.</td></tr>
<tr><td>Erklärgrafik mit Animation</td><td>Ein Prinzip, einen Angriff oder einen Ablauf für Nicht-Fachleute zeigen; passt kein Modul, als freie Szene. Felder: Thema, Zielgruppe, Länge, Modul.</td></tr>
<tr><td>Managementvorlage</td><td>Empfehlung, Entscheidung oder Strategie für Vorstand oder Gremium: drei bis fünf Grafiken von der Kernbotschaft bis zum Beschlussvorschlag.</td></tr>
<tr><td>Programm- und Risikosteuerung</td><td>Status eines Programms, Termin- und Kostenlage oder Risiken gegen den Appetit für Lenkungskreis oder Risikoausschuss.</td></tr>
<tr><td>Architektur- und Strategiepapier</td><td>Zielarchitektur, Anwendungsportfolio, Migration oder Stoßrichtung; beginnt mit einem Problembaum zur Leitfrage.</td></tr>
<tr><td>Lagebild aus Kennzahlen</td><td>Drei bis fünf Bausteine (Kennzahlen, Status, Ziele oder Risiken, optional ein Verlauf). Das Lagebild selbst legen Sie im Studio an und setzen die Grafiken als Kacheln ein.</td></tr>
<tr><td>Neue Darstellung als freie Szene</td><td>Wenn kein Modul passt: eigene Darstellung aus Bausteinen mit höchstens 16 Elementen, vier bis acht Schritten, Kamerafahrt und Zählern.</td></tr>
<tr><td rowspan="4">Verbessern</td><td>Aussage und Titel schärfen</td><td>Bezieht die aktuelle Grafik ein. Titel, Untertitel und Bildunterschriften werden geschärft, Zahlen und Aufbau bleiben. Danach „Aktuelle Grafik ersetzen“.</td></tr>
<tr><td>Animationsdramaturgie planen</td><td>Bezieht die aktuelle Grafik und ihre Animationspläne ein: Schrittplan, Bildunterschriften, Tempo und Haltezeit für Vortrag oder Video.</td></tr>
<tr><td>Storyline über alle Grafiken</td><td>Bezieht alle Grafiken in der heutigen Reihenfolge ein, je mit Kennung (<code>ref</code>), Modul, Titel, Untertitel und vorhandenen Bildunterschriften: neue Reihenfolge nach Situation, Komplikation und Antwort, schärfere Titel ohne geänderte Zahlen, höchstens zwei fehlende Grafiken. Felder: Kernbotschaft, Zielgruppe. Danach „Texte und Reihenfolge übernehmen“.</td></tr>
<tr><td>Bessere Darstellung vorschlagen</td><td>Bezieht die aktuelle Grafik ein: höchstens zwei Alternativen mit denselben Daten. Danach beide Fassungen vergleichen und die schwächere löschen.</td></tr>
<tr><td rowspan="3">Reparieren</td><td>Ungültiges JSON reparieren</td><td>Das Studio meldet „Das JSON ist fehlerhaft“. Der Auftrag nennt die Fehlermeldung.</td></tr>
<tr><td>Abgebrochene Antwort fortsetzen</td><td>Die Antwort endet mitten im JSON. Beide Antworten anschließend hintereinander einfügen.</td></tr>
<tr><td>Feldnamen an den Katalog anpassen</td><td>Der Übernahmebericht meldet unbekannte Felder oder Module.</td></tr>
</tbody></table></div>
<div class="box"><b>Storyline übernehmen:</b> Der Auftrag „Storyline über alle Grafiken“ gibt dem Assistenten keine Daten. Er liefert jede bestehende Grafik mit ihrer Kennung <code>ref</code> und nur mit Texten zurück, fehlende Grafiken vollständig und ohne Kennung. Das Studio ordnet die Einträge den bestehenden Grafiken zu; die Kurzfassung der Karte lautet etwa „Texte für Grafik 3 des Projekts, 1 Bildunterschrift · Darstellung und Daten bleiben“. „Texte und Reihenfolge übernehmen“ setzt Texte und Reihenfolge in einem Schritt (Tabelle unten).</div>

<h3>Die Auftragskennung verbindet Auftrag und Antwort</h3>
<p>Jeder Auftrag endet mit einer <b>Auftragskennung</b> aus „GS-“ und sieben Zeichen, etwa <code>GS-76KDA5C</code>. Der Assistent gibt sie im Feld <code>auftrag</code> zurück. Gehört eine eingefügte Antwort zu einem anderen als dem zuletzt erzeugten Auftrag, meldet das Studio „Die Antwort gehört zu Auftrag …, zuletzt erzeugt wurde …“. Eine neue Kennung entsteht, wenn Sie einen anderen Auftrag wählen, und nach jeder Übernahme. Reparaturaufträge aus dem Bericht tragen die Kennung der Antwort, damit der Assistent den Zusammenhang erkennt.</p>

<h3>Die Antwort übernehmen</h3>
''' + bild('61-pc-antwort', 'Antwort übernehmen mit Vorschau und Bericht', cap='Nach „Prüfen“: Vorschau je Grafik mit Auswahl, Kurzfassung und Übernahmebericht') + '''
<ol class="schritte">
<li>Die Antwort im Chat vollständig kopieren. Text vor oder nach dem JSON stört nicht.</li>
<li>Im Reiter „Antwort übernehmen“ in das Feld „Antwort von p&amp;c“ einfügen. Das Studio prüft eingefügte Antworten sofort; „Prüfen“ oder <kbd>Strg</kbd>+<kbd>Eingabe</kbd> prüft erneut. „Aus Zwischenablage einfügen“ liest die Zwischenablage direkt, sofern der Browser es erlaubt. Eine Textdatei bis 5 MB lässt sich auch in das Feld ziehen. Mehrere Antworten hintereinander führt das Studio zusammen.</li>
<li>Jede erkannte Grafik erscheint als Karte mit Vorschau, Modul, Titel und einer Kurzfassung, etwa „4 Felder übernommen, 7 Datenzeilen, 2 Bildunterschriften · 3 Namen zugeordnet“. Darunter steht der Übernahmebericht.</li>
<li>Mit dem Kästchen „Grafik 1“, „Grafik 2“ … wählen Sie, welche Grafiken Sie übernehmen; bei mehreren gibt es „Alle auswählen“ und „Keine auswählen“.</li>
<li>Eine Übernahmeart wählen (Tabelle unten). Jede Übernahme lässt sich über „Rückgängig“ in der Meldung oder mit <kbd>Strg</kbd>+<kbd>Z</kbd> zurücknehmen.</li>
</ol>
<div class="tab"><table><thead><tr><th>Knopf</th><th>Wirkung</th></tr></thead><tbody>
<tr><td>„1 Grafik als neue übernehmen“ bzw. „3 Grafiken als neue übernehmen“</td><td>Hängt die ausgewählten Grafiken am Ende des Projekts an und öffnet die erste.</td></tr>
<tr><td>„Aktuelle Grafik ersetzen“</td><td>Nur bei genau einer ausgewählten Grafik: ersetzt die geöffnete Grafik vollständig (Modul, Inhalt, Daten, Schritte) an ihrer Stelle in der Liste.</td></tr>
<tr><td>„Nur Texte in aktuelle Grafik übernehmen“</td><td>Nur bei genau einer ausgewählten Grafik: übernimmt Titel, Untertitel, Quelle, Fußnote und Bildunterschriften in die geöffnete Grafik; Modul, Felder und Daten bleiben.</td></tr>
<tr><td>„Texte und Reihenfolge übernehmen“</td><td>Nur bei einer Antwort, die bestehende Grafiken über ihre Kennung nennt (Auftrag „Storyline über alle Grafiken“); dann ist er der hervorgehobene Knopf. Übernimmt Titel, Untertitel, Fußnote und Bildunterschriften der ausgewählten Einträge in die bestehenden Grafiken und ordnet die Grafiken in der Reihenfolge der Antwort. Ausgewählte neue Grafiken erscheinen an ihrer Stelle, Grafiken, die die Antwort nicht nennt, folgen in ihrer bisherigen Reihenfolge. Modul, Felder, Daten und Quelle bleiben. Die Meldung lautet etwa „Storyline übernommen (Texte von 2 Grafiken)“.</td></tr>
</tbody></table></div>

<h3>Was die Übernahme versteht</h3>
<p>Assistenten halten sich selten genau an ein Format. Die Übernahme ist deshalb fehlertolerant; die mitgelieferte Testsammlung prüft sie an 73 typischen Antworten. Das Studio versteht unter anderem:</p>
<ul>
<li><b>Umgebung:</b> Text vor und nach dem JSON, Markdown, mehrere Codeblöcke, mehrere Antworten hintereinander, Hüllen wie <code>antwort</code> oder <code>response</code>, eine Liste von Grafiken auf oberster Ebene. Doppelt gelieferte Grafiken übernimmt es einmal.</li>
<li><b>Schreibweise:</b> Kommentare, Kommas vor schließenden Klammern, fehlende Kommas, typografische und einfache Anführungszeichen, Schlüssel ohne Anführungszeichen, Python-Schreibweise wie <code>True</code> und <code>None</code>, maskierte Zeichen wie <code>&amp;quot;</code>.</li>
<li><b>Namen:</b> englische und gemischte Schlüssel (<code>module</code>, <code>title</code>, <code>fields</code>, <code>data</code>, <code>steps</code>, <code>caption</code>), Modulnamen statt Schlüssel auf Deutsch oder Englisch, gängige Bezeichnungen wie „KPI“, „Ampel“, „Gantt“ oder „waterfall“, kleine Tippfehler. Fehlt das Modul, erschließt das Studio es aus den Feldern. Feldnamen dürfen anders geschrieben sein, die Bezeichnung statt des Schlüssels nennen, außerhalb von <code>felder</code> stehen oder als Liste aus Name und Wert kommen; Listeneinträge dürfen Unterschlüssel wie <code>items</code>, <code>name</code>, <code>value</code>, <code>owner</code> oder <code>due</code> verwenden.</li>
<li><b>Daten:</b> Spalten und Zeilen, Listen von Objekten, <code>labels</code> und <code>values</code>, Reihen und Kategorien, spaltenweise Listen, die Form von Chart.js, Knoten und Verbindungen mit Indizes (etwa für Sankey), Markdown-Tabellen und CSV-Text im Textfeld, abweichende Spaltennamen.</li>
<li><b>Werte:</b> Zahlen als Text in deutscher und englischer Schreibweise, mit Einheit, Währung und Tausendertrennung (etwa „3,2 Mio.“ oder „$3.2M“), Prozentpunkte, Datumsangaben, Quartale und Uhrzeiten, Skalenwörter wie „hoch“ oder „medium“, Ampelfarben, Emoji-Ampeln und ja, teilweise, nein als Status, Platzhalter wie „n/a“, englische Auswahlwerte und Symbolnamen, die Kennzeichnung auf Englisch (etwa <code>assumption</code>, <code>sample</code>, <code>verified</code>).</li>
<li><b>Animation:</b> Animationspläne als Bezeichnung oder englisch, Tempo als Wort, Haltezeit mit Einheit, Schritte als reine Texte oder mit <code>heading</code> und <code>caption</code>.</li>
<li><b>Texte:</b> Quellenmarken wie [1] entfernt das Studio. Titel über 300 Zeichen kürzt es mit Warnung; ab 110 Zeichen gibt es einen Hinweis.</li>
<li><b>Abgebrochene Antworten:</b> Vollständige Grafiken, Listeneinträge und Datenzeilen bleiben erhalten; die abgebrochene Grafik ist als „unvollständig“ markiert. Fügen Sie die Fortsetzung dahinter ein, ersetzt die vollständige Fassung die abgebrochene.</li>
</ul>

<h3>Den Übernahmebericht lesen</h3>
<p>Jede Karte nennt die Zahl ihrer Befunde, etwa „1 Warnung, 3 Hinweise“, und färbt sich nach dem schwersten. Der Bericht „Übernahmebericht (n)“ öffnet sich von selbst, wenn er Warnungen, Fehler oder ignorierte Angaben enthält. Meldungen zur ganzen Antwort stehen über den Karten, etwa „Abgebrochene Antwort teilweise gerettet“.</p>
<div class="tab"><table><tbody>
<tr><td><span class="chip hinweis">Hinweis</span></td><td>Das Studio hat etwas angepasst, etwa „Modul „bar chart“ als „balken“ erkannt: …“, „Feld „einheit“ stand außerhalb von „felder“ und wurde übernommen“ oder „Quellenmarken wie [1] aus 2 Texten entfernt“. Meist ist nichts zu tun. Bei „Angabe „…“ ist unbekannt und wurde ignoriert“ lohnt ein Blick, ob Inhalt verloren geht.</td></tr>
<tr><td><span class="chip warnung">Warnung</span></td><td>Etwas fehlt oder passt nicht, etwa „Quelle fehlt, obwohl die Grafik Zahlen zeigt“, „Titel fehlt“, „Keine Daten geliefert“ oder „Ein Text ist zu lang für seinen Platz und wird gekürzt“. Ergänzen Sie es im Studio oder geben Sie die Befunde zurück.</td></tr>
<tr><td><span class="chip fehler">Fehler</span></td><td>Eine Grafik konnte nicht übernommen werden, etwa „Modul „…“ ist unbekannt (ähnlich: …)“. Sie erscheint als Karte „Nicht übernommen“.</td></tr>
</tbody></table></div>
<p>Lässt sich die Antwort gar nicht lesen, erscheint „Nicht lesbar“: Steht kein JSON in der Antwort, hat der Assistent meist Rückfragen gestellt; beantworten Sie sie im Chat. Ist das JSON fehlerhaft, zeigt das Studio Zeile, Spalte und einen Auszug der Stelle und bietet den passenden Reparaturauftrag an, etwa „Auftrag „Ungültiges JSON reparieren“ kopieren“ oder „Auftrag ansehen“.</p>
''' + bild('x-pc-fehler', 'Antwort ohne JSON: Nicht lesbar', cap='Antwort ohne JSON, etwa mit Rückfragen des Assistenten: „Nicht lesbar“ mit Hinweis und passendem Auftrag') + '''

<h3>Antwort in einer anderen Sprache</h3>
<p>Ist die Antwort in einer anderen Sprache als die Grafiken des Projekts, steht über den Karten ein Hinweis: Vorgaben wie Achsentitel folgen der Antwort, was die Grafiken selbst beschriften, etwa Summen und Hinweise, erscheint in der Sprache der Grafiken. Der Knopf „Grafiken in der Sprache der Antwort (English)“ stellt die Sprache der Grafiken um und erneuert die Vorschauen; die gelesenen Grafiken bleiben erhalten. Der Wechsel ist ein Rückgängig-Schritt.</p>
''' + bild('x-pc-sprachhinweis', 'Hinweis bei englischer Antwort in einem deutschen Projekt', cap='Englische Antwort in einem deutschen Projekt: Hinweis und Umstellung mit einem Klick') + '''

<h3>Befunde an p&amp;c zurückgeben</h3>
<p>Enthält der Bericht Warnungen, Fehler, ignorierte Angaben oder nicht übernommene Grafiken, erscheint der Knopf „Befunde an p&amp;c zurückgeben“. Er kopiert den Auftrag „Feldnamen an den Katalog anpassen“ mit bis zu 60 Befunden und derselben Auftragskennung. Fügen Sie ihn im Chat ein und übernehmen Sie die korrigierte Antwort wie gewohnt.</p>

<h3>Befunde der Prüfung an p&amp;c geben</h3>
<p>Im Reiter „Prüfung“ (siehe <a href="#pruefung">Prüfung</a>) steht neben jeder Grafik mit Befunden der Knopf „An p&amp;c“. Er kopiert einen Auftrag mit allen Befunden dieser Grafik und ihrem Inhalt; der Assistent soll sie beheben, ohne Zahlen oder Aussage zu verändern, und die Grafik vollständig zurückliefern. Öffnen Sie dieselbe Grafik und übernehmen Sie die Antwort mit „Aktuelle Grafik ersetzen“.</p>

<h3>Freie Szene: wenn kein Modul passt</h3>
<p>Mit <code>"modul": "szene"</code> beschreibt der Assistent eine Darstellung aus Bausteinen:</p>
<ul>
<li><b>Bausteine:</b> Knoten (Karte mit Titel, Untertitel und Symbol), Text, Rechteck, Kreis, Ellipse, Linie, Pfeil, Kante (rechtwinkliger Verbinder), Container (Zone, Grenze oder Bereich), Symbol, Zähler (Zahl, die beim Erscheinen hochzählt), Hinweisfeld, eingebettetes Diagramm und Legende. Knoten und Container haben eine Art, etwa Fokus, extern, Person, Datenspeicher oder kritisch.</li>
<li><b>Anordnung:</b> frei in Prozent, als Raster aus Spalten und Zeilen, als Graph mit automatischer Anordnung nach rechts oder unten, als Reihe, Spalte oder Kreis.</li>
<li><b>Schritte:</b> zeigen, verbergen und heben Elemente hervor, fahren mit der Kamera auf ein Element oder zurück aufs Ganze und bewegen Elemente.</li>
<li><b>Farben</b> nur als Farbrolle des Designs, etwa <code>primary</code>, <code>accent</code>, eine Datenreihe wie <code>reihe1</code> oder eine Abstufung wie <code>stufe2</code>. Die Kurzfassung der Szenensprache in Anweisung und Aufträgen nennt so viele Datenreihen, wie jedes Design der Edition unterscheidet, bei sieben Reihen also <code>reihe1</code> bis <code>reihe7</code>. Unbekannte Bausteine, Farbwerte, Symbole und Kanten ins Leere ersetzt oder entfernt das Studio und meldet es im Bericht.</li>
</ul>
<p>Im Reiter „Inhalt“ steht die Szene als JSON. „Prüfen und übernehmen“ wendet Änderungen an, „Formatieren“ ordnet den Text, „Bausteine“ zeigt die Beschreibung aller Bausteine. Die vollständige Szenensprache steht auch in der Wissensdatei.</p>
''')

# ------------------------------------------------------------------ Export
kap('export', 'Exporte bringen dieselbe Grafik in zwölf Formate', bild('70-export', 'Export-Dialog', cap='Export-Dialog mit allen Formaten; hier PowerPoint gewählt') + '''
<p>„Exportieren“ in der Kopfleiste öffnet den Dialog. Links wählen Sie das Format, rechts die Optionen, dann „Exportieren“. Alle Formate entstehen aus derselben Szene und derselben Zeitfunktion wie die Vorschau; was Sie im Studio sehen, steht auch in der Datei. Längere Exporte zeigen einen Fortschritt mit „Abbrechen“; es läuft immer nur ein Export zur Zeit.</p>
<p><b>Umfang:</b> Bei den meisten Formaten wählen Sie „Aktuelle Grafik“ oder „Alle Grafiken des Projekts“. Sind in der Grafikliste mehrere Grafiken ausgewählt, kommt „Ausgewählte Grafiken (n)“ hinzu und ist vorgewählt. Video, GIF, CSV und Excel beziehen sich immer auf die aktuelle Grafik.</p>
<div class="tab"><table><thead><tr><th>Format</th><th>Ergebnis</th><th>Optionen und Tipps</th></tr></thead><tbody>
<tr><td><b>Interaktives HTML</b></td><td>Eigenständige Datei mit Animation, Interaktion, Datentabelle und wählbarer Bearbeitung; im Beispielprojekt rund 1,4 MB für eine Grafik und 2 MB für alle</td><td>Umfang; „Bearbeitung für Empfänger“ („Aus: nur ansehen und bedienen“, „Texte und Daten ändern“, „Voll: auch Schritte, Elemente, Darstellung“); „Start“ („Schritt per Klick“, „Automatisch abspielen (Schleife)“, „Lesefassung mit Scroll-Steuerung“). Die Datei läuft offline ohne Netzwerkzugriff; eine strikte Inhaltssicherheitsrichtlinie erlaubt nur die eingebetteten Programmteile. Ein Lagebild nimmt die Grafiken seiner Kacheln mit. Eigene Bausteine und gesicherte Versionen gehen nicht mit. Siehe <a href="#empfaenger">Empfänger</a>.</td></tr>
<tr><td><b>SVG</b></td><td>Vektorgrafik, Text bleibt Text</td><td>Umfang; „Zustand“ („Endzustand (alles sichtbar)“, „Aktueller Schritt“, „Jeder Schritt einzeln“); „Transparenter Hintergrund“. Mehrere Dateien kommen als ZIP.</td></tr>
<tr><td><b>PNG</b></td><td>Rastergrafik</td><td>Umfang, Zustand, „Auflösung“ 1- bis 4-fach, transparenter Hintergrund. Jede Stufe nennt die Breite der Datei passend zum Format der Grafiken im gewählten Umfang, etwa „1-fach (1.920 Pixel breit)“ und „2-fach (3.840 Pixel breit)“ bei 16:9 oder „1-fach (1.440 Pixel breit)“ bei 4:3; bei unterschiedlichen Formaten eine Spanne wie „1.440 bis 1.920 Pixel breit“. Mehrere Dateien kommen als ZIP.</td></tr>
<tr><td><b>PDF</b></td><td>Vektor, Texte bleiben Text</td><td>Umfang und Zustand; „Jeder Schritt einzeln“ ergibt eine Seite je Schritt, „Alle Grafiken des Projekts“ eine Datei mit allen Seiten. Die Schrift des Designs wird eingebettet, soweit das Studio sie mitliefert (für Arial die maßgleiche Liberation Sans). Titel, Alternativtext und Sprache stehen in den Dokumenteigenschaften.</td></tr>
<tr><td><b>MP4-Video</b></td><td>Animation für Teams, Intranet und Präsentation</td><td>„Auflösung“ 720p, 1080p, 1440p oder 4K; „Bilder je Sekunde“ 25, 30, 50 oder 60; „Ablauf“ nach Schritten oder Zeitregler (nur bei Grafiken mit Perioden); „Haltezeit je Schritt in Sekunden“; „Bildunterschriften einbrennen“; „Untertiteldatei (WebVTT) und Sprechertext mitgeben“. Das Video wird Bild für Bild berechnet, nicht abgefilmt, und endet mit 1,5 Sekunden Nachlauf. MP4 erfordert Chrome oder Edge.</td></tr>
<tr><td><b>WebM-Video</b></td><td>Animation im offenen Format</td><td>Optionen wie MP4. Kann der Browser nicht Bild für Bild kodieren, nimmt das Studio die Animation in Echtzeit auf.</td></tr>
<tr><td><b>GIF</b></td><td>Kurze Animation als Bild, läuft in Schleife</td><td>„Breite“ 640, 960 oder 1.280 Pixel; „Bilder je Sekunde“ 10, 12, 15 oder 20; Ablauf und Haltezeit. Für E-Mail und Wiki; für lange Animationen besser ein Video.</td></tr>
<tr><td><b>PowerPoint (PPTX)</b></td><td>Native, bearbeitbare Formen mit Animation</td><td>Umfang; „Ablauf“ („Animation auf einer Folie (Klickfolge)“, „Je Schritt eine Folie mit Morph“, „Nur Endzustand“); bei Animation auf einer Folie „Start der Animation“ und, bei Grafiken mit Perioden, „Zeitregler als Animation: jede Periode ein Schritt“. Klickfolge, Bildunterschriften, Darstellung, Quelle und Alternativtext stehen in den Notizen; die Farben des Designs werden Designfarben der Präsentation. Einzelheiten unten.</td></tr>
<tr><td><b>draw.io</b></td><td>Formen und Verbinder zum Weiterbearbeiten</td><td>Umfang; „Je Schritt eine Seite“ (vorgewählt). In Schaubildern bleiben Verbinder an ihre Knoten gebunden. Symbole und gefüllte Kurvenflächen kommen als eingebettete Bilder.</td></tr>
<tr><td><b>CSV</b></td><td>Daten der aktuellen Grafik</td><td>Datentabelle, Listen und Einstellungen als eigene Blöcke. Deutsch mit Semikolon und Dezimalkomma, Englisch mit Komma und Dezimalpunkt. Schalter stehen als Ja oder Nein, englisch als Yes oder No.</td></tr>
<tr><td><b>Excel</b></td><td>Daten der aktuellen Grafik als Arbeitsmappe (.xlsx)</td><td>Ein Blatt je Tabelle (Daten, Listen, Einstellungen) mit fetter, fixierter Kopfzeile; Zahlen als Zahlen, Schalter als Ja oder Nein, englisch als Yes oder No. Excel öffnet die Datei ohne Warnung, und „Datei laden (Excel, CSV)“ im Reiter <a href="#daten">Daten</a> liest sie wieder ein.</td></tr>
<tr><td><b>JSON</b></td><td>Grafik oder Projekt</td><td>Umfang „Aktuelle Grafik“ oder „Ganzes Projekt“. Zum Wiederladen über „Projekt oder Grafik aus JSON laden“, zum Archivieren und als Vorlage für p&amp;c. Auch einzelne Grafiken behalten Sprache, Klassifizierung und Design; ein eigenes Design reist mit.</td></tr>
</tbody></table></div>

<h3>Exporte folgen der Sprache der Grafiken</h3>
<p>Der Export-Dialog und seine Meldungen erscheinen in der Sprache der Oberfläche. Die Dateien selbst folgen der Sprache der Grafiken: Zusätze im Dateinamen („interaktiv“ oder „interactive“, „Daten“ oder „Data“, „Schritt 1“ oder „Step 1“), Notizen in PowerPoint, Sprechertext, Tabellenköpfe und Blattnamen, Zahlenformat, Trennzeichen der CSV-Datei und die Sprachkennung in HTML, PDF und PowerPoint. Das interaktive HTML öffnet beim Empfänger in dieser Sprache. Eigene Spaltennamen und Texte bleiben, wie Sie sie geschrieben haben.</p>

<h3>PowerPoint: Animation auf einer Folie</h3>
<p>Das Studio übersetzt jede Animation in native PowerPoint-Effekte. Die Folie enthält alle Formen in ihrer Endlage; die Effekte steuern, wann sie erscheinen. So bleibt die Folie voll bearbeitbar, und Sie können Effekte im Animationsbereich nachjustieren.</p>
<div class="tab"><table><thead><tr><th>Im Studio</th><th>In PowerPoint</th></tr></thead><tbody>
<tr><td>Schritt</td><td>Klickgruppe: Der erste Effekt startet per Klick, die übrigen „mit vorherigem“ mit derselben Verzögerung wie im Studio</td></tr>
<tr><td>Einblenden, Zählen</td><td>Verblassen; Zahlen erscheinen mit ihrem Endwert</td></tr>
<tr><td>Sofort</td><td>Erscheinen</td></tr>
<tr><td>Wachsen, Aufdecken</td><td>Wischen aus der Wachstumsrichtung; Wachsen aus der Mitte: Zoom</td></tr>
<tr><td>Linie zeichnen</td><td>Wischen in Zeichenrichtung; Kreise und Ringe: Rad</td></tr>
<tr><td>Hereingleiten</td><td>Hineinschweben</td></tr>
<tr><td>Pfad entlanglaufen</td><td>Animationspfad vom ersten zum letzten Punkt des Wegs mit kurzem Einblenden; danach steht das Element am Ende des Wegs, wie im Studio</td></tr>
<tr><td>Bewegung, Größenänderung (auch im Zeitregler)</td><td>Animationspfad und Vergrößern/Verkleinern, weich beschleunigt</td></tr>
<tr><td>Inhaltswechsel, Farbwechsel</td><td>Überblendung zweier Formen an derselben Stelle</td></tr>
<tr><td>Hervorhebung</td><td>Transparenz der übrigen Elemente, im nächsten Schritt wieder aufgehoben</td></tr>
<tr><td>Ausblenden</td><td>Verblassen als Ausgangseffekt</td></tr>
</tbody></table></div>
<p>„Start der Animation“ legt den ersten Schritt fest: „Ausgangslage baut sich auf, jeder weitere Schritt per Klick“ (Vorgabe), „Ausgangslage steht, jeder weitere Schritt per Klick“ oder „Alle Schritte laufen automatisch ab“. Die Notizen beschreiben die Klickfolge, etwa „Klick 1: …“, mit der Bildunterschrift jedes Schritts.</p>
<div class="box">Titel, Untertitel, Quelle und Fußnote stehen sofort. Grafiken mit Kamerafahrt oder Schieber gibt das Studio als Folgefolien mit Morph aus, weil PowerPoint einen Bildausschnitt nicht innerhalb einer Folie animieren kann; die Meldung nach dem Export nennt diese Grafiken. Morph gibt es ab PowerPoint 2019 und in Microsoft 365; ältere Versionen blenden über.</div>

<h3>Video mit Untertiteln und Sprechertext</h3>
''' + bild('71-export-video', 'Video-Export', cap='Export als MP4: Auflösung, Bildrate, Haltezeit, eingebrannte Bildunterschriften und Begleitdateien') + '''
<p>Ist „Untertiteldatei (WebVTT) und Sprechertext mitgeben“ eingeschaltet (Vorgabe), lädt das Studio neben dem Video zwei weitere Dateien herunter:</p>
<ul>
<li><b>.vtt:</b> Untertitel je Schritt (beim Zeitregler je Periode) mit genauen Zeiten. Die meisten Videoplayer und Plattformen lesen sie als zuschaltbare Untertitel; das ist barrierefreier als eingebrannte Schrift.</li>
<li><b>Sprechertext (.txt):</b> Titel, Untertitel, Gesamtdauer und je Schritt Zeitspanne, Titel und Bildunterschrift, am Ende die Quelle. Damit sprechen Sie das Video ein oder geben den Text an eine Vertonung.</li>
</ul>
<div class="box"><b>Welches Format wofür?</b>
<div class="tab"><table><tbody>
<tr><td>Vortrag mit Folien</td><td>PowerPoint mit „Animation auf einer Folie (Klickfolge)“</td></tr>
<tr><td>Teams, Intranet, Videoplattform</td><td>MP4 mit Untertiteldatei</td></tr>
<tr><td>Weitergabe zum Erkunden oder Ergänzen</td><td>Interaktives HTML mit passender Bearbeitungsstufe</td></tr>
<tr><td>Bericht und Druck</td><td>PDF, bei Bedarf eine Seite je Schritt</td></tr>
<tr><td>Webseite, Wiki, Textdokument</td><td>SVG; wo SVG nicht geht, PNG in 2-facher Auflösung</td></tr>
<tr><td>E-Mail mit kurzer Animation</td><td>GIF</td></tr>
<tr><td>Weiterbearbeitung als Diagramm</td><td>draw.io</td></tr>
<tr><td>Zahlen weiterrechnen</td><td>Excel oder CSV</td></tr>
<tr><td>Archiv, Weitergabe an Studio oder p&amp;c</td><td>JSON</td></tr>
</tbody></table></div></div>
''')

# ------------------------------------------------------------------ Empfänger
kap('empfaenger', 'Empfänger bedienen die Grafik ohne Studio und ändern nur, was Sie freigeben', bild('80-empfaenger', 'Empfängerfassung', cap='Empfängerfassung eines interaktiven HTML-Exports') + '''
<p>Empfänger öffnen das interaktive HTML per Doppelklick in einem aktuellen Browser, ohne Installation und ohne Netzverbindung. Die Datei startet so, wie Sie es beim Export unter „Start“ gewählt haben: Schritt per Klick, automatisch in Schleife oder als Lesefassung, die sich beim Scrollen aufbaut.</p>
<p>Die Kopfleiste enthält „Grafik wählen“ (bei mehreren Grafiken), „Datentabelle“, „Exportieren“, „Bearbeiten“ (nur wenn freigegeben), „Präsentieren“ und den Sprachknopf.</p>
<ul>
<li><b>Bedienen:</b> Steuerleiste unter der Grafik, Pfeiltasten für den nächsten und vorherigen Schritt, <kbd>Pos1</kbd> und <kbd>Ende</kbd> für den ersten und letzten Schritt, <kbd>Leertaste</kbd> zum Abspielen. „Präsentieren“ oder <kbd>F5</kbd> zeigt die Grafiken im Vollbild wie im Studio.</li>
<li><b>Erkunden:</b> Darüberfahren zeigt Werte und hebt verbundene Elemente hervor. Ein Klick auf die Legende blendet eine Reihe aus; der Chip „ausgeblendet: …“ über der Grafik holt sie zurück. Im Lagebild filtert ein Klick alle Kacheln („Filter: …“). Verweise auf andere Grafiken führen dorthin, „Zurück“ wieder zurück. Welche dieser Möglichkeiten es gibt, legen Sie im Reiter „Grafik“ unter „Interaktion“ fest (siehe <a href="#grafik">Grafik</a>).</li>
<li><b>Datentabelle:</b> zeigt alle Werte und Listen als Tabelle mit rechtsbündigen Zahlen, dazu den Alternativtext.</li>
<li><b>Exportieren:</b> Empfänger können SVG, PNG und CSV erzeugen.</li>
</ul>

<h3>Bearbeiten, wenn freigegeben</h3>
''' + bild('81-empfaenger-bearbeiten', 'Empfänger im Bearbeitungsmodus', cap='Stufe „Texte und Daten“: Rechts erscheinen nur die Reiter „Inhalt“ und „Daten“') + '''
<p>Die Stufe wählen Sie beim Export unter „Bearbeitung für Empfänger“. Empfänger schalten mit „Bearbeiten“ ein und aus.</p>
<div class="tab"><table><thead><tr><th>Stufe</th><th>Was Empfänger dürfen</th></tr></thead><tbody>
<tr><td>Aus: nur ansehen und bedienen</td><td>Ansehen, abspielen, erkunden, exportieren. Der Knopf „Bearbeiten“ fehlt.</td></tr>
<tr><td>Texte und Daten ändern</td><td>Reiter „Inhalt“ (Titel, Untertitel und die Felder der Darstellung) und „Daten“; Texte und Zahlen auch per Doppelklick direkt in der Grafik. Aufbau, Animation und Design bleiben.</td></tr>
<tr><td>Voll: auch Schritte, Elemente, Darstellung</td><td>Zusätzlich Quelle, Kennzeichnung und Fußnote, die Reiter „Schritte“, „Element“ und „Grafik“ und das Arbeiten direkt auf der Grafik wie im Studio: Text anklicken und tippen, Säulen und Balken ziehen, Excel-Bereiche einfügen, Elemente verschieben und ausblenden.</td></tr>
</tbody></table></div>
<p>Den Reiter „Prüfung“ und p&amp;c gibt es nur im Studio.</p>

<h3>Speichern beim Empfänger</h3>
<p>Im Bearbeitungsmodus erscheint „Speichern“ (auch <kbd>Strg</kbd>+<kbd>S</kbd>). Das Studio schlägt einen Dateinamen mit dem Zusatz „bearbeitet“ vor; in Chrome und Edge wählen Sie den Ablageort im Speichern-Dialog, in anderen Browsern entsteht ein Download. Die Originaldatei bleibt unverändert, solange Sie sie nicht selbst ersetzen. Die gespeicherte Datei ist wieder eine Empfängerfassung mit derselben Bearbeitungsstufe. Wer mit ungesicherten Änderungen das Fenster schließen will, erhält eine Rückfrage des Browsers.</p>

<h3>Sprache der Empfängerfassung</h3>
<p>Die Datei öffnet in der Sprache der Grafiken, die beim Export eingestellt war; Oberfläche und Grafiken stimmen also überein. Über den Sprachknopf stellen Empfänger die Oberfläche auf Deutsch oder Englisch um. Ist „Bearbeiten“ eingeschaltet, enthält das Menü zusätzlich „Sprache der Grafiken“. Die Empfängerfassung merkt sich eine Umstellung nicht; beim nächsten Öffnen gilt wieder die Sprache des Projekts.</p>

<h3>Auf dem Smartphone</h3>
<div class="zwei-bild handy">''' + bild('82-mobil-ansicht', 'Empfängerfassung auf dem Smartphone', breite=390, cap='Ansicht: Grafik, Steuerleiste und Bildunterschrift untereinander', klasse='schmal') + bild('83-mobil-bearbeiten', 'Bearbeiten auf dem Smartphone', breite=390, cap='Bearbeiten: Die Felder folgen unter der Grafik', klasse='schmal') + '''</div>
<p>Auf schmalen Bildschirmen (unter 760 Pixel) stehen Grafik, Steuerleiste und Bearbeitung untereinander. Die Grafikliste entfällt, Sie wechseln über „Grafik wählen“; die Kopfleiste zeigt nur Symbole. Kleinteilige Schaubilder lesen sich im Querformat besser.</p>
''')

# ------------------------------------------------------------------ Tastenkürzel
kap('tasten', 'Mit Tastenkürzeln arbeiten Sie schneller', '''
<div class="box"><b>Mac:</b> Statt <kbd>Strg</kbd> gilt <kbd>⌘</kbd>, statt <kbd>Alt</kbd> die Wahltaste <kbd>⌥</kbd>. Das Studio zeigt auf dem Mac in Kurzanleitung, Knöpfen und Hinweisen ⌘ an, wie überall mit Pluszeichen: <kbd>⌘</kbd>+<kbd>K</kbd>, <kbd>⌘</kbd>+<kbd>V</kbd>, <kbd>⌘</kbd>+Klick.</div>
<p>Die Kurzanleitung im Menü „Weitere Funktionen“ fasst die wichtigsten Kürzel zusammen. Oben beschreibt sie unter „Direkt in der Grafik arbeiten“ das Bearbeiten an Ort und Stelle: Ein Klick auf einen Text oder eine Zahl öffnet das Eingabefeld, <kbd>Alt</kbd>+Klick wählt ein Element aus, ohne den Text zu bearbeiten. Tastenkürzel wirken nicht, solange Sie in einem Eingabefeld tippen oder ein Dialog offen ist; <kbd>Strg</kbd>+<kbd>S</kbd> speichert immer.</p>
''' + bild('90-kurzanleitung', 'Dialog Kurzanleitung', cap='Dialog „Kurzanleitung“ mit Arbeitsweise und Tastenkürzeln') + '''
<h3>Allgemein</h3>
<div class="tab"><table><thead><tr><th>Taste</th><th>Wirkung</th></tr></thead><tbody>
<tr><td><kbd>Strg</kbd>+<kbd>S</kbd></td><td>Speichern; mit <kbd>Umschalt</kbd>: Speichern unter</td></tr>
<tr><td><kbd>Strg</kbd>+<kbd>Z</kbd></td><td>Rückgängig (bis zu 100 Schritte); in einem offenen Dialog nur, solange eine Meldung mit „Rückgängig“ steht</td></tr>
<tr><td><kbd>Strg</kbd>+<kbd>Y</kbd> oder <kbd>Strg</kbd>+<kbd>Umschalt</kbd>+<kbd>Z</kbd></td><td>Wiederholen</td></tr>
<tr><td><kbd>Strg</kbd>+<kbd>K</kbd></td><td>Befehlszeile öffnen</td></tr>
<tr><td><kbd>F5</kbd></td><td>Präsentieren</td></tr>
<tr><td><kbd>Esc</kbd></td><td>Obersten Dialog schließen; sonst Auswahl aufheben</td></tr>
<tr><td><kbd>Tab</kbd> (erstes Drücken)</td><td>Sprunglinks „Zur Grafik springen“ und „Zu den Eigenschaften springen“</td></tr>
</tbody></table></div>
<h3>Schritte und Wiedergabe</h3>
<div class="tab"><table><thead><tr><th>Taste</th><th>Wirkung</th></tr></thead><tbody>
<tr><td><kbd>→</kbd> / <kbd>←</kbd></td><td>Nächster / vorheriger Schritt</td></tr>
<tr><td><kbd>Pos1</kbd> / <kbd>Ende</kbd></td><td>Erster / letzter Schritt</td></tr>
<tr><td><kbd>Leertaste</kbd></td><td>Abspielen und anhalten, wenn kein Knopf und kein Feld den Fokus hat</td></tr>
</tbody></table></div>
<h3>Auf der Grafik</h3>
<div class="tab"><table><thead><tr><th>Taste</th><th>Wirkung</th></tr></thead><tbody>
<tr><td>Klick oder Doppelklick auf Text oder Zahl</td><td>An Ort und Stelle bearbeiten; <kbd>Tab</kbd> und <kbd>Umschalt</kbd>+<kbd>Tab</kbd> springen zum nächsten und vorigen Feld, <kbd>Eingabe</kbd> übernimmt, <kbd>Esc</kbd> verwirft</td></tr>
<tr><td><kbd>Eingabe</kbd> oder <kbd>F2</kbd></td><td>Text des ausgewählten Elements bearbeiten</td></tr>
<tr><td>Ziffer</td><td>Überschreibt den Wert des ausgewählten Elements</td></tr>
<tr><td>Säule oder Balken ziehen</td><td>Längs ändert den Wert (mit <kbd>Umschalt</kbd> feiner), quer die Reihenfolge</td></tr>
<tr><td><kbd>Alt</kbd>+Klick</td><td>Element auswählen, ohne den Text zu bearbeiten; gewählt wird der einzelne Bestandteil statt der ganzen Gruppe</td></tr>
<tr><td><kbd>Alt</kbd>+Pfeiltasten</td><td>Ausgewähltes Element verschieben, mit <kbd>Umschalt</kbd> in größeren Schritten</td></tr>
<tr><td><kbd>Entf</kbd> oder <kbd>Rücktaste</kbd></td><td>Ausgewähltes Zusatzelement löschen oder Element ausblenden</td></tr>
<tr><td><kbd>Strg</kbd>+<kbd>V</kbd> auf der Bühne</td><td>Excel-Bereich oder Stichpunkte einfügen, mit Vorschau</td></tr>
</tbody></table></div>
<h3>Grafikliste und Modulbibliothek</h3>
<div class="tab"><table><thead><tr><th>Taste</th><th>Wirkung</th></tr></thead><tbody>
<tr><td><kbd>Strg</kbd>+Klick / <kbd>Umschalt</kbd>+Klick</td><td>Mehrere Grafiken oder Vorlagen einzeln / als Bereich auswählen</td></tr>
<tr><td><kbd>Strg</kbd>+<kbd>A</kbd></td><td>Alle Grafiken der Liste oder alle sichtbaren Vorlagen auswählen</td></tr>
<tr><td><kbd>Eingabe</kbd> auf einer Karte der Grafikliste</td><td>Grafik öffnen</td></tr>
<tr><td><kbd>Leertaste</kbd></td><td>In der Modulbibliothek Vorlage aus- oder abwählen, mit <kbd>Umschalt</kbd> als Bereich; in der Grafikliste bei laufender Mehrfachauswahl ebenso</td></tr>
<tr><td>Pfeiltasten in der Modulbibliothek</td><td>Zwischen den Vorlagen wechseln</td></tr>
<tr><td><kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>Alt</kbd>+<kbd>↓</kbd></td><td>Grafik in der Liste nach oben / unten verschieben; ausgewählte Grafiken wandern gemeinsam</td></tr>
<tr><td><kbd>Esc</kbd></td><td>Mehrfachauswahl aufheben; während des Ziehens: Ziehen abbrechen</td></tr>
</tbody></table></div>
<h3>Reiter „Daten“, Befehlszeile und p&amp;c</h3>
<div class="tab"><table><thead><tr><th>Taste</th><th>Wirkung</th></tr></thead><tbody>
<tr><td><kbd>Eingabe</kbd> / <kbd>Umschalt</kbd>+<kbd>Eingabe</kbd> in der Datentabelle</td><td>Zelle darunter / darüber</td></tr>
<tr><td><kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>Alt</kbd>+<kbd>↓</kbd> in der Datentabelle</td><td>Zeile nach oben / unten verschieben</td></tr>
<tr><td><kbd>Strg</kbd>+<kbd>V</kbd> in der Datentabelle</td><td>Excel-Bereich einfügen</td></tr>
<tr><td><kbd>↑</kbd> / <kbd>↓</kbd> oder <kbd>Tab</kbd> / <kbd>Umschalt</kbd>+<kbd>Tab</kbd> in der Befehlszeile</td><td>Vorschlag wählen; <kbd>Bild↑</kbd> / <kbd>Bild↓</kbd> springen um fünf</td></tr>
<tr><td><kbd>Eingabe</kbd> / <kbd>Esc</kbd> in der Befehlszeile</td><td>Befehl ausführen / Befehlszeile schließen</td></tr>
<tr><td><kbd>Strg</kbd>+<kbd>Eingabe</kbd> im Feld „Antwort von p&amp;c“</td><td>Antwort erneut prüfen</td></tr>
<tr><td><kbd>←</kbd> / <kbd>→</kbd> auf den Reitern des p&amp;c-Dialogs</td><td>Vorigen / nächsten Reiter öffnen</td></tr>
</tbody></table></div>
<h3>Präsentation und Lesefassung</h3>
<div class="tab"><table><thead><tr><th>Taste</th><th>Wirkung</th></tr></thead><tbody>
<tr><td><kbd>→</kbd>, <kbd>Bild↓</kbd>, <kbd>Leertaste</kbd>, <kbd>Eingabe</kbd> oder Klick</td><td>Weiter, am Ende einer Grafik zur nächsten</td></tr>
<tr><td><kbd>←</kbd>, <kbd>Bild↑</kbd> oder <kbd>Rücktaste</kbd></td><td>Zurück, am Anfang einer Grafik zur vorigen</td></tr>
<tr><td><kbd>Pos1</kbd> / <kbd>Ende</kbd></td><td>Erste / letzte Grafik</td></tr>
<tr><td><kbd>P</kbd></td><td>Abspielen und anhalten</td></tr>
<tr><td><kbd>Esc</kbd></td><td>Präsentation oder Lesefassung beenden</td></tr>
</tbody></table></div>
<p>Elemente mit Interaktion, etwa Legendeneinträge oder Kacheln im Lagebild, lösen Sie auch mit der Tastatur aus: mit <kbd>Tab</kbd> ansteuern, dann <kbd>Eingabe</kbd> oder <kbd>Leertaste</kbd>.</p>
''')

# ------------------------------------------------------------------ Probleme
kap('probleme', 'Häufige Fragen und Probleme lassen sich meist in einem Schritt lösen', '''
<h3>Öffnen und Speichern</h3>
<div class="faq">
<details><summary>Die Datei zeigt nur eine Lademeldung oder „… konnte nicht entpackt werden“.</summary><p>Der Browser ist zu alt, um die komprimierten Programmteile zu entpacken. Öffnen Sie die Datei in einem aktuellen Chrome, Edge, Firefox oder Safari. Die Meldung erscheint auf Deutsch oder Englisch („… could not be unpacked“): bei einer Empfängerfassung in der Sprache des Projekts, sonst in der zuletzt im Browser gewählten Sprache der Oberfläche oder in der Sprache des Browsers. Lässt sich keine Sprache bestimmen, steht sie in beiden Sprachen da.</p></details>
<details><summary>Beim Speichern erscheint jedes Mal ein Download statt Überschreiben.</summary><p>Direkt in dieselbe Datei speichern Chrome und Edge: Beim ersten Speichern wählen Sie die geöffnete Datei aus, danach schreibt <kbd>Strg</kbd>+<kbd>S</kbd> dorthin. Firefox und Safari legen einen Download an; die Meldung lautet dann „Als Download gespeichert: … Diese Datei enthält Ihre Arbeit; öffnen Sie künftig sie.“ Liegt die Datei an einem Ort ohne Schreibrecht, speichert das Studio ebenfalls als Download.</p></details>
<details><summary>Eine Änderung ist weg.</summary><p><kbd>Strg</kbd>+<kbd>Z</kbd> nimmt bis zu 100 Schritte zurück, solange die Datei geöffnet ist. Ältere Stände stellen Sie unter „Versionen“ im Menü „Weitere Funktionen“ wieder her, sofern Sie einen Stand gesichert haben. Entfernte Folien holen Sie links unter „Entfernt“ zurück.</p></details>
<details><summary>Zwei Personen haben dieselbe Datei geändert.</summary><p>Öffnen Sie eine der beiden Dateien und ziehen Sie die andere in das Fenster. Das Studio zeigt, was dazukommt, und führt beide zusammen. Haben beide dieselbe Stelle geändert, bleiben beide Eingaben erhalten (siehe <a href="#gemeinsam">Gemeinsam arbeiten</a>).</p></details>
<details><summary>Das Studio meldet „Die Datei stammt aus einer neueren Fassung“.</summary><p>Damit nichts verloren geht, schreibt das Studio nicht in diese Datei. Speichern Sie Ihren Stand als neue Datei, öffnen Sie die neuere Datei per Doppelklick und ziehen Sie Ihre Datei dort in das Fenster.</p></details>
</div>
<h3>Inhalte und Darstellung</h3>
<div class="faq">
<details><summary>Die Prüfung meldet „An n Stellen steht noch der Beispieltext der Vorlage“.</summary><p>Eine Vorlage bringt Beispieltexte mit. Ersetzen oder löschen Sie sie; der Knopf über der Grafik zeigt, wie viele Beispielstellen schon angepasst sind, und springt zur nächsten offenen Stelle. Solange die Grafik als „Beispielwerte“ gekennzeichnet ist, ist der Befund nur ein Hinweis.</p></details>
<details><summary>Text ist abgeschnitten oder die Prüfung meldet „Text passt nicht in sein Feld“.</summary><p>Kürzen Sie den Text, wählen Sie eine andere Darstellung oder ein größeres Format. Bei Schaubildern hilft es, Bezeichnungen auf zwei bis vier Wörter zu kürzen und Details in den Untertext zu legen. Beim direkten Tippen auf der Grafik zeigt eine Anzeige, ob der Text passt oder verkleinert wird.</p></details>
<details><summary>Die Prüfung meldet Texte kleiner als 10 pt.</summary><p>Zu viele Elemente nebeneinander. Teilen Sie das Schaubild in zwei Grafiken, wechseln Sie im Reiter „Inhalt“ die Richtung, kürzen Sie Verbinderbeschriftungen oder fassen Sie Knoten in Zonen zusammen.</p></details>
<details><summary>Die Prüfung meldet „Hervorhebung „…“ kommt in den Daten nicht vor“.</summary><p>Unter „Kategorie hervorheben“ steht ein Wert, den es in den Daten nicht gibt, oft aus dem Beispielinhalt. Die Grafik zeigt dann alle Kategorien gleich. Leeren Sie das Feld oder tragen Sie eine vorhandene Kategorie ein.</p></details>
<details><summary>Eine Verbindung im Schaubild fehlt.</summary><p>„von“ oder „nach“ verweist auf eine Kennung, die es nicht gibt; die Prüfung meldet „Kennung … gibt es nicht; die Verbindung wird nicht gezeichnet.“ Korrigieren Sie die Kennung im Reiter „Inhalt“.</p></details>
<details><summary>Der Zeitregler erscheint nicht.</summary><p>Die Datentabelle braucht eine Spalte vom Typ Periode mit mindestens zwei Perioden, und das Modul muss den Zeitregler unterstützen (siehe <a href="#module">Module</a>). Dann steht in der Steuerleiste die Auswahl „Schritte“ oder „Zeitregler“.</p></details>
<details><summary>Einfügen auf der Bühne mit <kbd>Strg</kbd>+<kbd>V</kbd> tut nichts.</summary><p>Der Fokus darf nicht in einem Eingabefeld liegen, und kein Dialog darf offen sein; klicken Sie einmal auf eine freie Stelle der Bühne. Erkennt das Studio weder Tabelle noch Liste, meldet es „In der Zwischenablage steht nichts, das sich als Tabelle oder Liste lesen lässt.“ Stichpunkte brauchen eine Darstellung mit Liste; sonst wählen Sie über „Neu“ eine passende.</p></details>
</div>
<h3>Sprache und Design</h3>
<div class="faq">
<details><summary>Nach dem Sprachwechsel stehen manche Texte noch in der alten Sprache.</summary><p>Das Studio übersetzt nur Texte, die es selbst angelegt hat und die noch wörtlich so dastehen: Beispiel- und Vorgabetexte, das Beispielprojekt, Standardschritte und gängige Einheiten. Eigene Texte bleiben unverändert, auch einzelne Wörter; übersetzen Sie sie selbst. Die Prüfung meldet Zahlen in der Schreibweise der anderen Sprache. Der Wechsel ist ein Rückgängig-Schritt: <kbd>Strg</kbd>+<kbd>Z</kbd> stellt den vorigen Stand wieder her.</p></details>
<details><summary>Die Oberfläche ist englisch, die Grafiken sind deutsch (oder umgekehrt).</summary><p>Oberfläche und Grafiken haben getrennte Sprachen. Im Sprachmenü der Kopfleiste stellen die oberen Einträge beides um, unter „Sprache der Grafiken“ nur die Grafiken. Die Sprache der Grafiken steht auch in den „Projekt-Einstellungen“ (siehe <a href="#sprache">Sprache</a>).</p></details>
<details><summary>Das eigene Design ändert meine Markenfarben.</summary><p>Damit Texte und Linien lesbar bleiben, hellt das Studio zu schwache Farben etwas auf oder dunkelt sie ab; der Farbton bleibt. „Original verwenden“ nimmt eine einzelne Anpassung zurück, „Markenfarben exakt verwenden, auch wenn Texte oder Linien dadurch schwer lesbar werden“ alle. Die Warnungen zur Lesbarkeit bleiben dann bestehen.</p></details>
<details><summary>Die Schrift meines Designs erscheint im PDF anders.</summary><p>Eingebettet werden nur die Schriften unter „Eingebettet, auch im PDF“. Eine auf dem Gerät installierte Schrift nutzt PowerPoint, im PDF steht eine Ersatzschrift; der Design-Editor sagt das bei der Schriftwahl.</p></details>
<details><summary>Mein eigenes Design fehlt in einem anderen Projekt oder auf einem anderen Gerät.</summary><p>Ein eigenes Design liegt im Projekt und reist mit der Datei. Für neue Projekte merkt es sich zusätzlich der Browser, aber nur auf diesem Gerät und in diesem Browser. Zum Weitergeben speichern Sie das Design „Als Datei“ und laden es anderswo über „Design importieren …“.</p></details>
</div>
<h3>p&amp;c</h3>
<div class="faq">
<details><summary>p&amp;c antwortet mit Text statt JSON.</summary><p>Meist hat der Assistent Rückfragen gestellt; das Studio meldet „In der Antwort steht kein JSON“. Beantworten Sie die Fragen im Chat. Prüfen Sie sonst, ob die Anweisung im Agenten hinterlegt ist, und bitten Sie: „Gib das Ergebnis ausschließlich als JSON-Codeblock im §NAME§-Format aus.“</p></details>
<details><summary>Die Antwort bricht mitten im JSON ab.</summary><p>Das Studio rettet alle vollständigen Grafiken und markiert die abgebrochene als „unvollständig“. Für den Rest den Auftrag „Abgebrochene Antwort fortsetzen“ nutzen und beide Antworten hintereinander einfügen; die vollständige Fassung ersetzt dann die abgebrochene.</p></details>
<details><summary>„Aus Zwischenablage einfügen“ funktioniert nicht.</summary><p>Der Browser erlaubt den Zugriff auf die Zwischenablage nicht. Klicken Sie in das Feld „Antwort von p&amp;c“ und fügen Sie mit <kbd>Strg</kbd>+<kbd>V</kbd> ein; die Prüfung startet sofort.</p></details>
<details><summary>Das Studio meldet „Die Antwort gehört zu Auftrag …“.</summary><p>Die Auftragskennung der Antwort stimmt nicht mit dem zuletzt erzeugten Auftrag überein. Prüfen Sie, ob Sie die richtige Antwort kopiert haben. Die Übernahme ist trotzdem möglich.</p></details>
<details><summary>Die Antwort ist englisch, das Projekt deutsch.</summary><p>Ein Hinweis über den Karten erklärt die Folgen. Übernehmen Sie die Grafiken wie sie sind oder stellen Sie mit „Grafiken in der Sprache der Antwort (English)“ das Projekt um. Für deutsche Antworten erzeugen Sie Aufträge bei deutscher Grafiksprache.</p></details>
</div>
<h3>Import und Export</h3>
<div class="faq">
<details><summary>Eine Excel-Datei lässt sich nicht laden.</summary><p>Gelesen werden .xlsx, .xlsm und .csv, auch die Arbeitsmappe aus dem eigenen Excel-Export. Das alte Format .xls speichern Sie in Excel als .xlsx oder .csv, oder Sie kopieren den Bereich und fügen ihn ein. Verschlüsselte Arbeitsmappen lassen sich nicht lesen.</p></details>
<details><summary>Der MP4-Export meldet, dass der Browser kein MP4 (H.264) erzeugen kann.</summary><p>Nutzen Sie Chrome oder Edge oder wählen Sie WebM. Bei 4K hilft es, auf 1080p zu gehen.</p></details>
<details><summary>Untertiteldatei und Sprechertext fehlen nach dem Video-Export.</summary><p>Das Studio lädt Video, .vtt und Sprechertext als drei einzelne Downloads. Fragt der Browser, ob die Seite mehrere Dateien herunterladen darf, erlauben Sie es und exportieren Sie erneut.</p></details>
<details><summary>In der PowerPoint-Bearbeitungsansicht liegen Texte übereinander.</summary><p>Bei Inhaltswechseln, zum Beispiel Werten im Zeitregler, liegt für jeden Zustand eine Form an derselben Stelle; die Animation blendet sie nacheinander über. In der Bildschirmpräsentation ist immer nur eine sichtbar. Für eine ruhige Bearbeitungsansicht wählen Sie „Je Schritt eine Folie mit Morph“.</p></details>
<details><summary>Die PowerPoint-Datei zeigt keinen Morph.</summary><p>Morph gibt es ab PowerPoint 2019 und in Microsoft 365; ältere Versionen blenden über. Die Formen bleiben in jedem Fall bearbeitbar. „Animation auf einer Folie (Klickfolge)“ braucht kein Morph.</p></details>
<details><summary>Empfänger sehen keinen Knopf „Bearbeiten“.</summary><p>Die Datei wurde mit „Aus: nur ansehen und bedienen“ exportiert. Exportieren Sie erneut mit „Texte und Daten ändern“ oder „Voll: auch Schritte, Elemente, Darstellung“.</p></details>
</div>
''')

# ------------------------------------------------------------------ Grenzen
kap('grenzen', 'Version §VERSION§ hat bekannte Grenzen', '''
<h3>Arbeiten und Speichern</h3>
<ul>
<li>Mehrere Personen arbeiten mit Dateien zusammen: Das Studio führt die Stände beim Speichern oder Einarbeiten zusammen (<a href="#gemeinsam">Gemeinsam arbeiten</a>). Gleichzeitiges Arbeiten in einem Fenster gibt es nicht.</li>
<li>Ändern zwei Personen denselben Satz, entstehen zwei Fassungen, zwischen denen Sie wählen.</li>
<li>Eigene Bausteine liegen im Projekt und reisen mit der Studio-Datei; eigene Designs geben Sie auch als Designdatei weiter.</li>
<li>Direkt in dieselbe Datei speichern nur Chrome und Edge; andere Browser speichern als Download.</li>
<li>Rückgängig reicht bis zu 100 Schritte zurück und gilt nur, solange die Datei geöffnet ist. Dauerhafte Stände sichern Sie unter „Versionen“.</li>
<li>Oberfläche und Grafiken gibt es auf Deutsch und Englisch. Beim Sprachwechsel übersetzt das Studio nur unveränderte Beispiel- und Vorgabetexte, Standardschritte und gängige Einheiten, keine eigenen Texte.</li>
<li>Eigene Designs merkt sich der Browser nur auf dem jeweiligen Gerät; im Projekt reisen sie mit. Schriften, die nur auf dem Gerät installiert sind, werden nicht eingebettet; im PDF steht eine Ersatzschrift.</li>
</ul>
<h3>Daten und p&amp;c</h3>
<ul>
<li>Aus Excel werden Werte gelesen, keine Formeln, Makros oder externen Bezüge; Formeln kommen mit ihrem zuletzt berechneten Wert. Das alte Format .xls wird nicht gelesen.</li>
<li>p&amp;c hat keine direkte Verbindung zum Assistenten: Aufträge und Antworten kopieren Sie von Hand. Wie gut eine Antwort ist, hängt vom Assistenten und vom Material ab; Zahlen prüfen Sie stichprobenartig gegen die Quelle.</li>
</ul>
<h3>Export</h3>
<ul>
<li>MP4 erfordert Chrome oder Edge. Videos haben keinen Ton; Untertiteldatei und Sprechertext erleichtern eine spätere Vertonung.</li>
<li>Video, GIF, CSV und Excel exportieren immer die aktuelle Grafik, nicht mehrere auf einmal.</li>
<li>PowerPoint zählt Zahlen nicht hoch und kann keinen Bildausschnitt innerhalb einer Folie bewegen: Zahlen erscheinen mit ihrem Endwert, Kamerafahrten und Schieber werden zu Folgefolien. Teilweise gezeigte Symbole, etwa in „Mengen als Piktogramme (Isotype)“, erscheinen in PowerPoint als ganzes oder kein Symbol.</li>
<li>Im interaktiven HTML fehlen eigene Bausteine und gesicherte Versionen. Empfänger exportieren nur SVG, PNG und CSV.</li>
</ul>
<h3>Darstellung</h3>
<ul>
<li>Sehr breite Schaubilder und kleine Kacheln im Lagebild verkleinern die Schrift; die Prüfung meldet Texte unter 10 pt. Ab etwa sechs Elementen nebeneinander lohnt eine Aufteilung.</li>
<li>Viele Module haben eine feste Obergrenze und melden sie in der Prüfung, zum Beispiel: „Paarweiser Vergleich mit Gewichten (AHP)“ zeigt höchstens neun Kriterien, „Dieselben Werte in vier Formen“ höchstens sieben Kategorien, „Größenordnungen im Vergleich“ höchstens acht Größen, „Unterschied zweier Gruppen mit Schätzintervall“ die ersten vier Gruppen, „Sitzverteilung im Halbkreis“ höchstens 800 Sitze, das Technologieradar vier Bereiche.</li>
</ul>
''')

# ------------------------------------------------------------------ Glossar
kap('glossar', 'Glossar', '''
<div class="tab"><table><tbody>
<tr><td><b>Alternativtext</b></td><td>Beschreibung der Grafik für Screenreader und Suchfunktionen; das Studio erzeugt ihn aus Titel, Untertitel, Werten und Quelle, Sie können ihn überschreiben.</td></tr>
<tr><td><b>Andere Form</b></td><td>Knopf an der Bühne: zeigt dieselben Inhalte in anderen passenden Darstellungen; ein Klick wechselt; Titel, Werte, Tempo, Haltezeit und Interaktion wandern mit, bei gleicher Schrittzahl auch die Bildunterschriften.</td></tr>
<tr><td><b>Anweisung</b></td><td>Text unter 8.000 Zeichen, der einem KI-Assistenten Rolle, Regeln und Format für p&amp;c vorgibt.</td></tr>
<tr><td><b>Auftrag, Auftragskennung</b></td><td>Fertiger Text für den Assistenten aus dem Reiter „Auftrag erzeugen“; die Kennung (GS-…) ordnet die Antwort dem Auftrag zu.</td></tr>
<tr><td><b>Aussage-Titel</b></td><td>Titel als vollständiger Satz mit der Kernaussage.</td></tr>
<tr><td><b>Baustein</b></td><td>Eigene, gespeicherte Grafik mit Inhalt, die sich wie ein Modul einfügen lässt.</td></tr>
<tr><td><b>Bearbeitungsstufe</b></td><td>Beim HTML-Export gewählte Freigabe für Empfänger: Aus, Texte und Daten oder Voll.</td></tr>
<tr><td><b>Befehlszeile</b></td><td>Eingabe für Befehle in Alltagssprache, geöffnet mit <kbd>Strg</kbd>+<kbd>K</kbd>, zum Beispiel „Q1 2027 anfügen“ oder „Einheit Mio. Euro“.</td></tr>
<tr><td><b>Bereinigte Kopie</b></td><td>Studio-Datei zum Weitergeben, ohne Entferntes, zweite Fassungen und frühere Werte.</td></tr>
<tr><td><b>Datenblatt</b></td><td>Tabelle unter der Grafik, ein- und ausgeblendet mit dem Knopf „Daten“ an der Bühne; Zelle und Element leuchten gegenseitig auf.</td></tr>
<tr><td><b>Design</b></td><td>Erscheinungsbild der Grafiken mit Farbrollen, Paletten und Schrift. Zur Wahl stehen §GESTALTUNGEN§ sowie eigene Designs aus Farbcodes, PowerPoint-Vorlage, Logo oder Designdatei.</td></tr>
<tr><td><b>Edition</b></td><td>Fassung des Studios mit eigenem Namen, Logo, Oberfläche, Symbolbibliothek, Schriften und Standarddesigns; der Kern mit Modulen und Funktionen ist in allen Editionen gleich.</td></tr>
<tr><td><b>Empfängerfassung</b></td><td>Interaktives HTML aus dem Export, das Empfänger ohne Studio bedienen und, wenn freigegeben, ändern.</td></tr>
<tr><td><b>Farbrolle</b></td><td>Benannte Farbe des Designs, etwa Leitfarbe, Akzent, Reihe 1 oder Ampelfarbe; Module und freie Szenen verwenden nur Farbrollen.</td></tr>
<tr><td><b>Freie Szene, Szenensprache</b></td><td>Eigene Darstellung aus Bausteinen, Anordnung und Schritten, wenn kein Modul passt; p&amp;c kann sie direkt liefern.</td></tr>
<tr><td><b>Kennzeichnung</b></td><td>Chip an der Grafik, der Beispielwerte, Annahmen, Vorschläge oder eine eigene Einordnung markiert.</td></tr>
<tr><td><b>Klickgruppe</b></td><td>Effekte in PowerPoint, die gemeinsam mit einem Klick starten; jeder Schritt des Studios wird zu einer Klickgruppe.</td></tr>
<tr><td><b>Lesefassung</b></td><td>Ansicht, in der sich die Grafiken beim Scrollen Schritt für Schritt aufbauen; Titel und Bildunterschriften stehen neben der Grafik.</td></tr>
<tr><td><b>Morph</b></td><td>Übergang in PowerPoint, bei dem Elemente von einer Folie zur nächsten in ihren neuen Zustand wandern.</td></tr>
<tr><td><b>p&amp;c</b></td><td>Brücke des Studios zu einem KI-Assistenten: Anweisung, Wissensdatei, Aufträge und fehlertolerante Übernahme der Antwort; in Knöpfen und Meldungen auch der Name des Assistenten.</td></tr>
<tr><td><b>Periode</b></td><td>Zeitpunkt in den Daten, etwa Monat oder Quartal; mehrere Perioden spielt der Zeitregler nacheinander ab.</td></tr>
<tr><td><b>Sammelschiene</b></td><td>Gemeinsame Linie, über die mehrere Verbinder zu einem Ziel laufen.</td></tr>
<tr><td><b>Sicherheitsrichtlinie</b></td><td>Regel im Dateikopf, die festlegt, welche Programmteile laufen dürfen (Content Security Policy); sie sperrt Netzwerkzugriffe und fremde Skripte.</td></tr>
<tr><td><b>Sprache der Grafiken</b></td><td>Sprache von Beschriftungen, Beispielen, Zahlenformat, Exporten und p&amp;c-Texten eines Projekts; getrennt von der Sprache der Oberfläche einstellbar.</td></tr>
<tr><td><b>Übernahmebericht</b></td><td>Liste je Grafik, was das Studio bei der Übernahme einer p&amp;c-Antwort erkannt, angepasst oder ignoriert hat, in den Stufen Hinweis, Warnung und Fehler.</td></tr>
<tr><td><b>WebVTT</b></td><td>Verbreitetes Dateiformat für Untertitel mit Zeitangaben (.vtt).</td></tr>
<tr><td><b>Wissensdatei</b></td><td>Modulkatalog für den Assistenten mit allen Modulen, Feldern, Datenspalten und Beispielen.</td></tr>
<tr><td><b>Zeitregler</b></td><td>Abspielart, die die Perioden einer Datentabelle nacheinander zeigt; Auswahl „Zeitregler“ in der Steuerleiste.</td></tr>
<tr><td><b>Zusatzelement</b></td><td>Text, Hinweisfeld, Rechteck, Markierung (Rahmen), Kreis, Linie, Pfeil oder Symbol, das Sie über die Grafik legen.</td></tr>
<tr><td><b>Zwei Fassungen</b></td><td>Zwei Eingaben verschiedener Personen an derselben Stelle; beide bleiben erhalten, bis Sie entscheiden.</td></tr>
</tbody></table></div>
''')
