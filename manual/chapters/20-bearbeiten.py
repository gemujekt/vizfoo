# Teil B des Benutzerhandbuchs: Kapitel inhalt, direkt, daten, animation, element, grafik
# erwartet: kap(), bild(), zwei(); Platzhalter §NAME§, §SYMBOLE§ usw. ersetzt der Generator.

# ---------------------------------------------------------------- Inhalt
kap('inhalt', 'Texte und Struktur der Grafik pflegen Sie im Reiter „Inhalt“', zwei(
bild('10-inhalt', 'Reiter Inhalt beim Netzplan', breite=404, cap='Reiter „Inhalt“ beim Netzplan', klasse='schmal'),
'''<div>
<h3>Texte der Grafik</h3>
<ul>
<li><b>Aussage-Titel:</b> ein vollständiger Satz mit der Kernaussage, etwa „Das Kundenportal erreicht die Auftragsverwaltung nur über eine geprüfte Schnittstelle“. Kein Themenwort wie „Übersicht“. Der Titel steht in höchstens zwei Zeilen; wird es eng, verkleinert das Studio die Schrift bis zu einer Mindestgröße. Fehlt der Titel, meldet die Prüfung einen Fehler, bei weniger als fünf Wörtern eine Warnung.</li>
<li><b>Untertitel:</b> was gezeigt wird, mit Einheit und Zeitraum; ebenfalls höchstens zwei Zeilen.</li>
<li><b>Quelle:</b> erscheint in der Fußzeile. Das Wort „Quelle:“ setzt das Studio selbst davor; steht es schon im Feld, wird es nicht verdoppelt. Zeigt die Grafik Zahlen und fehlen Quelle und Kennzeichnung, warnt die Prüfung.</li>
<li><b>Kennzeichnung:</b> „keine“, „Beispielwerte“, „Annahme“, „Vorschlag“ oder „Eigene Einordnung“. Sie erscheint als Chip in der Fußzeile. Bei belegten Zahlen „keine“ wählen.</li>
<li><b>Fußnote:</b> kleine Anmerkung über der Fußzeile, höchstens zwei Zeilen.</li>
</ul>
<p>Welche dieser Texte sichtbar sind, bestimmt der Rahmen im Reiter <a href="#grafik">Grafik</a>. Alle Texte lassen sich auch <a href="#direkt">direkt auf der Grafik</a> ändern.</p>
</div>''') + '''
<h3>Felder des Moduls</h3>
<p>Unter den Texten folgt ein Abschnitt mit dem Namen der Darstellung und den Feldern, die sie braucht: bei Diagrammen etwa Einheit, Nachkommastellen und „Kategorie hervorheben“, bei Schaubildern Knoten, Verbindungen und Zonen. Die Felder haben diese Arten:</p>
<div class="tab"><table><thead><tr><th>Feldart</th><th>So bedienen Sie sie</th></tr></thead><tbody>
<tr><td>Text, mehrzeiliger Text</td><td>Tippen; die Grafik zeichnet sich beim Tippen neu.</td></tr>
<tr><td>Zahl</td><td>Im Zahlenformat der Grafiksprache tippen (deutsch 12,5, englisch 12.5). Eine ungültige Zahl wird am Feld markiert und nicht gespeichert.</td></tr>
<tr><td>Mehrere Begriffe</td><td>Begriffe durch Semikolon trennen; der Hilfetext unter dem Feld nennt das, etwa „Details (; getrennt)“.</td></tr>
<tr><td>Schalter</td><td>Ein- oder ausschalten, etwa „Absteigend sortieren“.</td></tr>
<tr><td>Auswahl</td><td>Einen Wert aus der Liste wählen, etwa die Art eines Knotens.</td></tr>
<tr><td>Symbol</td><td>Knopf mit Vorschau; öffnet den Dialog „Symbol wählen“ (siehe unten).</td></tr>
<tr><td>Grafik</td><td>Verweis auf eine andere Grafik des Projekts, etwa die Kacheln im Lagebild. Die Auswahl zeigt Nummer und Titel.</td></tr>
<tr><td>Liste</td><td>Mehrere gleich aufgebaute Einträge wie Knoten, Phasen oder Risiken (siehe unten).</td></tr>
</tbody></table></div>
<p>Hat die Darstellung eine Datentabelle, steht unter den Feldern der Hinweis, dass die Werte im Reiter <a href="#daten">Daten</a> stehen, und wie Sie Texte und Zahlen direkt in der Grafik ändern. Im Studio (und beim Empfänger mit voller Bearbeitung) heißt es „Text anklicken und tippen“, bei Säulen und Balken zusätzlich „Säule oder Balken ziehen“. In der <a href="#empfaenger">Empfängerfassung</a> mit der Stufe „Texte und Daten ändern“ heißt es „doppelt anklicken und tippen“.</p>
<h3>Listen</h3>
<ul>
<li>Die Überschrift nennt die Zahl der Einträge, etwa „Knoten (6)“. Jede Zeile zeigt Nummer und Bezeichnung des Eintrags.</li>
<li>Ein Klick auf die Zeile klappt den Eintrag auf oder zu; geöffnet ist immer ein Eintrag.</li>
<li>Die Knöpfe am Zeilenende verschieben den Eintrag nach oben oder unten, duplizieren ihn oder löschen ihn. Gelöschtes holen Sie mit <kbd>Strg</kbd>+<kbd>Z</kbd> zurück.</li>
<li>„Eintrag“ fügt am Ende einen neuen Eintrag an und klappt ihn auf. Auswahlfelder und Zuordnungen wie Zone oder Bahn übernimmt er vom letzten Eintrag, damit Sie gleichartige Einträge schnell hintereinander anlegen.</li>
<li><b>Verbindungen</b> erscheinen mit den Namen der verbundenen Einträge, etwa „Webanwendung zu Portal-API: ruft auf (JSON)“.</li>
</ul>
<h3>Kennungen verbinden Einträge</h3>
<p>Viele Listen haben ein Feld „Kennung“: eine kurze, eindeutige Bezeichnung wie <code>web</code> oder <code>api</code>. Andere Einträge verweisen darüber auf ihn, etwa in „Von (Kennung)“, „Nach (Kennung)“ oder „Zone (Kennung)“. Ändern Sie eine Kennung, passen Sie die Verweise darauf selbst an; das Studio ändert sie nicht mit. Zeigt eine Verbindung auf eine Kennung, die es nicht gibt, meldet die Prüfung zum Beispiel „Verbindungen 3: Kennung db gibt es nicht; die Verbindung wird nicht gezeichnet.“</p>
<h3>Symbole wählen</h3>
<p>Der Dialog „Symbol wählen“ hat oben mehrere Reiter:</p>
<ul>
<li><b>„Begriffe (alle Gestaltungen)“</b> enthält 81 allgemeine Begriffe wie Cloud, Server oder Ziel. Jedes Design zeigt dafür sein passendes Symbol. Wählen Sie einen Begriff, bleibt das Symbol auch nach einem Wechsel des Designs stimmig.</li>
<li>Die weiteren Reiter zeigen die Symbolsätze der §SYMBOLE§ mit der Zahl ihrer Symbole.</li>
<li>Das Suchfeld durchsucht Namen und Schlagworte; mehrere Wörter grenzen die Suche ein. <kbd>Eingabe</kbd> übernimmt den ersten Treffer. Angezeigt werden höchstens 400 Symbole; bei mehr Treffern grenzen Sie die Suche weiter ein.</li>
<li>„Kein Symbol“ entfernt das Symbol.</li>
</ul>
<h3>Freie Szene</h3>
<p>Bei der Darstellung „Freie Szene (Szenensprache)“ steht statt der Felder ein Textfeld mit der Szene als JSON. „Bausteine“ erklärt Anordnungen, Bausteine und Schritte, „Prüfen und übernehmen“ übernimmt die Szene, „Formatieren“ rückt sie lesbar ein. Darunter steht der Prüfbericht. Es wird nie Programmcode ausgeführt; unbekannte Angaben verwirft das Studio.</p>
''')

# ---------------------------------------------------------------- Direkt auf der Grafik
kap('direkt', 'Texte, Werte und Reihenfolge ändern Sie direkt auf der Grafik', '''
<p>Im Studio ist die Grafik selbst Arbeitsfläche. Was Sie hier ändern, landet in denselben Feldern wie im Reiter „Inhalt“ oder „Daten“ und lässt sich mit <kbd>Strg</kbd>+<kbd>Z</kbd> rückgängig machen. Fährt der Zeiger über ein Element, das sich bearbeiten lässt, erscheint ein Rahmen; der Zeiger zeigt, ob Sie tippen oder ziehen können. Die wichtigsten Handgriffe stehen auch oben in der „Kurzanleitung“ (Menü „Weitere Funktionen“).</p>
<h3>Text oder Zahl anklicken und tippen</h3>
''' + bild('11-direkt', 'Titel direkt auf der Grafik bearbeiten', cap='Ein Klick auf den Titel öffnet das Eingabefeld an Ort und Stelle; darunter steht, ob der Text passt') + '''
<p>Ein Klick auf einen Titel, Untertitel, eine Quelle, eine Beschriftung oder eine Wertbeschriftung öffnet ein Eingabefeld an Ort und Stelle, in der Breite des Textrahmens. Die Grafik bricht beim Tippen sofort um. Ein Doppelklick wirkt ebenso. Läuft gerade die Animation, springt das Studio zuerst ans Ende des Schritts.</p>
<div class="tab"><table><tbody>
<tr><td><kbd>Eingabe</kbd></td><td>übernimmt und schließt das Feld</td></tr>
<tr><td><kbd>Umschalt</kbd>+<kbd>Eingabe</kbd></td><td>Zeilenumbruch in einem Text</td></tr>
<tr><td><kbd>Tab</kbd>, <kbd>Umschalt</kbd>+<kbd>Tab</kbd></td><td>übernimmt und springt zur nächsten oder vorigen Stelle: erst die Texte im Kopf der Grafik, dann die Tabelle Zeile für Zeile, dann alles Übrige in Leserichtung</td></tr>
<tr><td><kbd>Esc</kbd></td><td>verwirft die Eingabe; es bleibt kein Rückgängig-Schritt zurück</td></tr>
<tr><td>Klick daneben</td><td>übernimmt</td></tr>
</tbody></table></div>
<ul>
<li><b>Textbudget:</b> Unter dem Feld steht, ob der Text passt: „passt“, „passt, Schrift wird auf 85 % verkleinert“ oder „passt nicht ins Feld: kürzen“, dazu die Zahl der Zeichen und Zeilen.</li>
<li><b>Titel:</b> Hat er weniger als fünf Wörter, erinnert ein Hinweis daran, die Kernaussage als ganzen Satz zu formulieren. Bei Diagrammen erscheinen bis zu zwei Vorschläge aus den Daten, etwa „Kritisch steigt von Q1 2026 bis Q4 2026 um 86 Prozent auf 78“. Ein Klick übernimmt den Vorschlag ins Feld.</li>
<li><b>Zahlen</b> tippen Sie im Format der Grafiksprache. Eine ungültige Eingabe zeigt „Keine gültige Zahl“ und wird nicht gespeichert.</li>
<li>Wollen Sie einen Text nicht bearbeiten, sondern auswählen (etwa um ihn zu verschieben), klicken Sie ihn mit gedrückter <kbd>Alt</kbd>-Taste an.</li>
</ul>
<h3>Säulen und Balken ziehen</h3>
<p>Bei „Säulen gruppiert und gestapelt“ und „Balken als Rangfolge“ ändern Sie Werte mit der Maus:</p>
<ul>
<li><b>Längs ziehen</b> (Säule nach oben oder unten, Balken nach rechts oder links) ändert den Wert. Ein Schatten zeigt die neue Länge, ein Schild den Wert mit Einheit. Der Wert rastet auf runde Stufen passend zur Skala ein; mit gedrückter <kbd>Umschalt</kbd>-Taste ziehen Sie feiner.</li>
<li><b>Quer ziehen</b> ändert die Reihenfolge: Ein Rahmen zeigt den Zielplatz, beim Loslassen wandert die Zeile in der Datentabelle dorthin. Das geht nur, wenn die Darstellung nicht selbst sortiert; bei „Balken als Rangfolge“ ist „Absteigend sortieren“ voreingestellt und muss dafür aus sein.</li>
<li><b>Plus an der Achse:</b> Neben der letzten Säule (bei Balken unter der Achse) steht ein Plus. Es fügt die nächste Zeile an und öffnet gleich ihre Beschriftung. Das Studio setzt die Reihe fort: nach „Q4 2026“ folgt „Q1 2027“, nach „Mär“ folgt „Apr“, nach „Phase 3“ folgt „Phase 4“; sonst heißt die Zeile „Neu“. Die Werte übernimmt sie von der letzten Zeile. Der Hinweis beim Darüberfahren nennt die nächste Beschriftung, etwa „Anfügen: Q1 2027“.</li>
</ul>
<p>Im Zeitregler-Modus der Steuerleiste sind Ziehen und Plus ausgeschaltet, weil dort mehrere Perioden übereinander liegen.</p>
<h3>Element anklicken: die Leiste am Element</h3>
''' + bild('12-element-leiste', 'Leiste am angeklickten Balken', cap='Ein Klick auf einen Balken wählt ihn aus; darüber erscheint die Leiste mit den häufigsten Befehlen') + '''
<p>Ein Klick auf eine Säule, einen Balken, eine Karte oder ein anderes Element wählt es aus (gestrichelter Rahmen). Darüber erscheint eine Leiste, bei Platzmangel darunter. Der Reiter rechts wechselt dabei nicht.</p>
<div class="tab"><table><thead><tr><th>Knopf</th><th>Wirkung</th></tr></thead><tbody>
<tr><td>„Wert“ oder „Text“</td><td>öffnet das Eingabefeld, wie <kbd>Eingabe</kbd> oder <kbd>F2</kbd></td></tr>
<tr><td>„Hervorheben“</td><td>hebt die Kategorie hervor (Feld „Kategorie hervorheben“); ein zweiter Klick hebt die Hervorhebung auf. Nur bei Darstellungen mit diesem Feld.</td></tr>
<tr><td>Pfeile</td><td>eine Position nach vorn oder hinten, wenn die Darstellung nicht selbst sortiert</td></tr>
<tr><td>„Duplizieren“</td><td>kopiert die Zeile direkt dahinter, die Beschriftung erhält den Zusatz „(2)“; bei einem Zusatzelement entsteht eine leicht versetzte Kopie</td></tr>
<tr><td>Papierkorb</td><td>entfernt die Zeile aus der Datentabelle (die letzte Zeile bleibt stehen) oder das Zusatzelement; andere Elemente werden ausgeblendet</td></tr>
<tr><td>„Schritt“</td><td>Menü „Erscheint ab Schritt“: „Automatisch“ (wie vom Modul vorgesehen) oder ein bestimmter Schritt</td></tr>
<tr><td>„…“</td><td>öffnet alle Eigenschaften im Reiter <a href="#element">Element</a></td></tr>
</tbody></table></div>
<p><b>Ziffer überschreibt den Wert:</b> Ist ein Element mit Zahl ausgewählt, beginnt eine Ziffer, ein Komma, ein Punkt oder ein Minus sofort die Eingabe und ersetzt den alten Wert. <kbd>Esc</kbd> hebt die Auswahl auf.</p>
<h3>Einfügen mit <kbd>Strg</kbd>+<kbd>V</kbd> auf der Bühne</h3>
''' + bild('13-einfuegen-vorschau', 'Vorschau nach Einfügen eines Excel-Bereichs', cap='Nach dem Einfügen zeigt das Studio, wie die Inhalte in passenden Darstellungen aussähen') + '''
<p>Steht der Cursor in keinem Eingabefeld, fügt <kbd>Strg</kbd>+<kbd>V</kbd> den Inhalt der Zwischenablage in die aktuelle Grafik ein. Das Studio erkennt, was es ist:</p>
<ul>
<li><b>Tabelle:</b> ein Bereich aus Excel, Zeilen mit Semikolon oder Zeilen der Form „Nord 12 %“. Eine erste Zeile ohne Zahlen gilt als Überschrift. Stimmen die Überschriften mit den Spalten der Darstellung überein, ist die Reihenfolge der Spalten egal; sonst ordnet das Studio sie der Reihe nach zu und nennt die Zuordnung im Dialog. Jahre, laufende Nummern und Postleitzahlen sind Beschriftungen; stehen Jahr und Monat in zwei Spalten, werden sie zu einer Zeitachse. Eine Zeile oder Spalte „Gesamt“ oder „Summe“ lassen einfache Darstellungen weg, der Dialog nennt sie. Eine Einheit liest das Studio aus der Überschrift („Umsatz in Mio. Euro“, „Quote (%)“) oder aus den Zellen („1.200 €“). Stehen Jahre oder Quartale in den Spaltenköpfen, dreht das Studio die Tabelle, damit die Zeit auf der Achse liegt. Eine einzelne Zahlenspalte geht auch.</li>
<li><b>Stichpunkte:</b> mindestens zwei Zeilen ohne Zahlen; Aufzählungszeichen und Nummern fallen weg. Sie ersetzen die Einträge der ersten Liste der Darstellung, etwa die Knoten; Symbole und Verbindungen der bisherigen Einträge bleiben, soweit vorhanden. Hat die Darstellung keine Liste, sagt das Studio das.</li>
</ul>
<p>Der Dialog „Einfügen“ zeigt, was erkannt wurde (etwa „Tabelle erkannt: 3 Zeilen unter ‚Region‘, 2 Reihen (Umsatz, Kosten)“), und bei Tabellen bis zu sechs passende Darstellungen als Vorschau; passen die Inhalte in die aktuelle Darstellung, steht sie als „Diese Darstellung“ vorn. Unter der Auswahl steht, was die gewählte Darstellung weglässt („Nicht enthalten: Süd, West“) und welche Angaben nicht aus Ihrer Tabelle stammen, etwa „Preis je Stück 49“; diese ändern Sie danach im Reiter „Inhalt“. Wählen Sie eine Vorschau und „Übernehmen“. Mit „Als neue Grafik dahinter anlegen statt diese zu ersetzen“ bleibt die aktuelle Grafik unverändert; die neue erhält einen Titelvorschlag aus den Daten. Bei einer Grafik mit Beispielwerten ist der Schalter schon an, und Titel, Quelle, Schritte, Einheit, Ziele und Budgets des Beispiels wandern nicht mit. Ersetzen Sie die Zahlen Ihrer eigenen Grafik, bleiben Titel und Quelle stehen: Prüfen Sie, ob beide noch passen.</p>
<p><b>Dateien auf die Bühne ziehen:</b> Eine Excel-Arbeitsmappe (.xlsx, .xlsm), CSV- oder Textdatei, die Sie auf die Grafik ziehen, landet im selben Dialog. Von einer Arbeitsmappe nimmt das Studio das erste Blatt mit Inhalt; ein bestimmtes Blatt wählen Sie über <a href="#daten">„Datei laden (Excel, CSV)“</a>.</p>
<h3>Befehlszeile mit <kbd>Strg</kbd>+<kbd>K</kbd></h3>
''' + bild('14-befehlszeile', 'Befehlszeile mit eingegebenem Befehl', cap='Die Befehlszeile schlägt passende Befehle vor, während Sie tippen') + '''
<p><kbd>Strg</kbd>+<kbd>K</kbd> oder der Knopf „Strg+K“ (auf dem Mac „⌘+K“) in der Leiste über der Bühne öffnet die Befehlszeile. Sie tippen einen Befehl oder Inhalt; darunter erscheinen bis zu 14 passende Befehle. Gesucht wird in Namen und Erklärung jedes Befehls, alle getippten Wörter müssen vorkommen. <kbd>↓</kbd> oder <kbd>Tab</kbd> und <kbd>↑</kbd> oder <kbd>Umschalt</kbd>+<kbd>Tab</kbd> wählen, <kbd>Bild ↓</kbd> und <kbd>Bild ↑</kbd> springen um fünf, <kbd>Eingabe</kbd> führt aus, <kbd>Esc</kbd> schließt. Die Beispiele am unteren Rand lassen sich anklicken.</p>
<p>Welche Befehle erscheinen, hängt von der Grafik ab:</p>
<div class="tab"><table><thead><tr><th>Eingabe</th><th>Befehl</th><th>Wann</th></tr></thead><tbody>
<tr><td><code>Q1 2027 anfügen</code>, <code>Nord hinzufügen</code>, <code>add Nord</code></td><td>Zeile „Q1 2027“ anfügen, mit den Werten der letzten Zeile</td><td>Darstellung mit Datentabelle</td></tr>
<tr><td><code>neue Zeile anfügen</code></td><td>Zeile anfügen mit der nächsten Beschriftung, etwa „Zeile anfügen: Q1 2027“</td><td>Datentabelle</td></tr>
<tr><td><code>Q4 2026 Hoch = 160</code></td><td>„Q4 2026, Hoch auf 160 setzen“; ohne Spaltennamen (<code>Q4 2026 = 160</code>) gilt die erste Zahlenspalte</td><td>Datentabelle</td></tr>
<tr><td><code>Einheit Mio. Euro</code></td><td>Einheit „Mio. Euro“ setzen</td><td>Darstellung mit Feld „Einheit“</td></tr>
<tr><td><code>Titel Die Kosten sinken seit März</code></td><td>Titel setzen</td><td>immer (ab drei Zeichen Titeltext)</td></tr>
<tr><td><code>hervor</code></td><td>je Beschriftung ein Befehl wie „Q2 2026“ hervorheben, dazu „Hervorhebung aufheben“</td><td>Darstellung mit „Kategorie hervorheben“</td></tr>
<tr><td><code>titel</code></td><td>„Titel ändern“, „Untertitel ändern“, „Quelle ändern“ (öffnen das Feld auf der Grafik); „Titel aus den Daten: …“ übernimmt einen Vorschlag</td><td>immer, Vorschläge bei Diagrammen</td></tr>
<tr><td>Name eines Schalters, etwa <code>gestapelt</code></td><td>„Gestapelt einschalten“ oder „… ausschalten“</td><td>für jeden Schalter der Darstellung</td></tr>
<tr><td><code>nächste</code></td><td>„Nächste offene Stelle der Vorlage“</td><td>solange Beispieltext der Vorlage steht</td></tr>
<tr><td><code>als</code>, <code>linie</code>, <code>treemap</code></td><td>Als „Balken als Rangfolge“ zeigen: dieselben Inhalte in anderer Form; ab drei Buchstaben werden alle Darstellungen durchsucht</td><td>Tabelle aus Beschriftungen und Zahlen</td></tr>
<tr><td><code>daten</code>, <code>form</code></td><td>„Datenblatt einblenden“, „Andere Formen zeigen“; ist eines davon offen, „… ausblenden“</td><td>„Datenblatt einblenden“ bei Darstellungen mit Datentabelle, „Andere Formen zeigen“ bei einer Tabelle aus Beschriftungen und Zahlen; „… ausblenden“ immer</td></tr>
<tr><td><code>neue grafik</code>, <code>rück</code>, <code>prüf</code></td><td>„Neue Grafik“, „Rückgängig“, „Wiederholen“, „Prüfung öffnen“</td><td>immer</td></tr>
<tr><td><code>präs</code>, <code>export</code>, <code>speich</code></td><td>„Präsentieren“, „Exportieren“, „Speichern“</td><td>immer</td></tr>
<tr><td><code>gehe</code> oder Wörter aus einem Titel</td><td>„Gehe zu 3: …“ wechselt zu einer anderen Grafik des Projekts</td><td>immer</td></tr>
</tbody></table></div>
<p>Die Befehle verstehen auch englische Wörter: <code>unit</code>, <code>title</code>, <code>add</code>, <code>append</code>. Zahlen tippen Sie im Format der Grafiksprache.</p>
<h3>Offene Stellen der Vorlage</h3>
<p>Legen Sie eine Grafik mit Beispielinhalt an, unterstreicht das Studio die Texte, die noch aus der Vorlage stammen. Über der Grafik zeigt ein Knopf den Fortschritt, etwa „3 von 8 · Nächste Stelle“; ein Klick öffnet die nächste offene Stelle zum Tippen. Sind nur noch die Beispielzahlen übrig, öffnet sich das Datenblatt. Das Kreuz daneben blendet die Markierung für diese Grafik aus. Die Prüfung meldet stehen gebliebene Beispieltexte als Warnung, solange die Grafik als „Beispielwerte“ gekennzeichnet ist nur als Hinweis.</p>
<h3>Elemente verschieben</h3>
<ul>
<li><b>Ziehen:</b> Ausgewähltes Element mit der Maus an den neuen Platz ziehen. Das Studio speichert die Verschiebung als Anpassung; im Reiter „Element“ sehen Sie sie unter „Verschiebung waagerecht“ und „Verschiebung senkrecht“, „Anpassungen zurücksetzen“ hebt sie auf. Zusatzelemente erhalten einfach eine neue Position.</li>
<li><b>Tastatur:</b> <kbd>Alt</kbd>+Pfeiltasten verschieben das ausgewählte Element um 4 Pixel, mit <kbd>Umschalt</kbd> um 20 Pixel der Grafikfläche.</li>
<li>Säulen und Balken ändern beim Ziehen ihren Wert. Um sie zu verschieben, klicken Sie sie mit gedrückter <kbd>Alt</kbd>-Taste an und ziehen mit gedrückter <kbd>Alt</kbd>-Taste. Ebenso wählen Sie Texte mit <kbd>Alt</kbd>+Klick aus und ziehen sie.</li>
</ul>
<h3>Risiken in der Heatmap ziehen</h3>
<p>In der „Risiko-Heatmap 5×5“ klicken Sie einen Risikokreis an und ziehen ihn in ein anderes Feld; Sie fassen ihn am Kreis oder an seiner Nummer an. Das Studio übernimmt Eintrittswahrscheinlichkeit und Auswirkung des Felds und meldet sie, etwa „R1: Wahrscheinlichkeit 3, Auswirkung 4“. Im ersten Schritt (Bruttorisiko) ändern Sie die Werte vor den Maßnahmen, ab dem zweiten Schritt (Restrisiko) und bei der Schrittfolge „Alles auf einmal“ die Werte nach den Maßnahmen; die Meldung endet dann mit „(nach Maßnahmen)“.</p>
''')

# ---------------------------------------------------------------- Daten
kap('daten', 'Zahlen stehen in der Datentabelle und kommen am schnellsten aus Excel', bild('20-daten', 'Reiter Daten', cap='Reiter „Daten“ mit Spaltentypen und Werkzeugen') + '''
<p>Der Reiter „Daten“ erscheint bei allen Darstellungen mit Datentabelle. Bei Darstellungen ohne Tabelle, etwa Schaubildern, stehen alle Inhalte im Reiter <a href="#inhalt">Inhalt</a>.</p>
<h3>Tabelle bearbeiten</h3>
<ul>
<li><b>Zellen:</b> anklicken und tippen. <kbd>Eingabe</kbd> springt eine Zeile tiefer, <kbd>Umschalt</kbd>+<kbd>Eingabe</kbd> eine Zeile höher. <kbd>Alt</kbd>+<kbd>↑</kbd> oder <kbd>Alt</kbd>+<kbd>↓</kbd> verschiebt die Zeile.</li>
<li><b>Zeilennummer:</b> öffnet ein Menü mit „Nach oben“, „Nach unten“, „Zeile darüber einfügen“, „Zeile darunter einfügen“, „Zeile duplizieren“ und „Zeile löschen“. Das Kreuz am Zeilenende löscht ebenfalls.</li>
<li><b>Spaltenname:</b> im Kopf der Spalte überschreiben; er erscheint in Legende und Hinweisen. Das Kreuz oben rechts löscht die Spalte; Pflichtspalten des Moduls haben keines.</li>
<li><b>Knöpfe unter der Tabelle:</b> „Zeile“ fügt eine leere Zeile an. „Spalte“ gibt es bei Darstellungen mit beliebig vielen Reihen. „Periode“ legt die Spalte für den Zeitregler an (siehe unten). „Länder eintragen“ gibt es bei Karten: Der Knopf schreibt alle Länder oder Regionen des Gebiets in die Tabelle, danach fehlen nur noch die Werte. „Aus Excel einfügen“, „Datei laden (Excel, CSV)“ und „CSV“ beschreibt der nächste Abschnitt.</li>
</ul>
<h3>Spaltentypen</h3>
<p>Unter jedem Spaltennamen wählen Sie den Typ:</p>
<div class="tab"><table><tbody>
<tr><td>Text</td><td>Beschriftungen, etwa Kategorien oder Quartale</td></tr>
<tr><td>Zahl</td><td>Werte; weitere Zahlenspalten werden zu zusätzlichen Reihen mit eigener Legende. Beim Umstellen auf „Zahl“ liest das Studio vorhandene Einträge als Zahlen.</td></tr>
<tr><td>Periode</td><td>Zeitpunkte für den Zeitregler</td></tr>
<tr><td>Auswahl</td><td>feste Werte, die das Modul vorgibt, etwa ein Status; die Zelle zeigt eine Auswahlliste</td></tr>
</tbody></table></div>
<p>Pflichtspalten des Moduls (etwa „Kategorie“) sind festgelegt; nur Zahlenspalten lassen sich dort umstellen.</p>
<h3>Zahlen folgen der Sprache der Grafik</h3>
<p>Zahlen tippen und lesen Sie im Format der Sprache, in der die Grafiken stehen (siehe <a href="#sprache">Sprache</a>):</p>
<div class="tab"><table><thead><tr><th></th><th>Deutsch</th><th>Englisch</th></tr></thead><tbody>
<tr><td>Dezimalzahl</td><td>12,5</td><td>12.5</td></tr>
<tr><td>mit Tausendertrennung</td><td>1.234,5</td><td>1,234.5</td></tr>
<tr><td>„1.250“</td><td>eintausendzweihundertfünfzig</td><td>eins Komma zwei fünf</td></tr>
<tr><td>„1,250“</td><td>eins Komma zwei fünf</td><td>eintausendzweihundertfünfzig</td></tr>
</tbody></table></div>
<p>Prozent- und Währungszeichen, Leerzeichen und eine nachgestellte Einheit („3,2 Mio.“) fallen beim Lesen weg; das Minuszeichen − und Klammern für negative Werte werden erkannt. Eindeutige Schreibweisen liest das Studio in beiden Sprachen gleich: „0.125“ ist immer ein Achtel. Steht so ein Wert in einer eingefügten Tabelle, gilt sein Dezimalzeichen auch für mehrdeutige Werte wie „1.250“. Datumsangaben und Uhrzeiten sind keine Zahlen. Eine Eingabe, die keine Zahl ist, wird am Feld markiert und nicht gespeichert. Wechseln Sie die Sprache der Grafiken, zeigt die Tabelle dieselben Werte im anderen Format.</p>
<h3>Eine leere Zelle ist keine Null</h3>
<p>Fehlt ein Wert, lassen Sie die Zelle leer; „n/a“, „k. A.“, „–“ und „#NV“ aus Excel gelten ebenfalls als leer. Die Grafik zeichnet dort nichts und rechnet ohne diesen Wert; die Prüfung nennt die Zahl der fehlenden Werte. Meinen Sie wirklich null, tragen Sie 0 ein.</p>
<h3>Einfügen aus Excel</h3>
<ul>
<li><b>In eine Zelle einfügen:</b> Bereich in Excel markieren, kopieren, in eine Zelle klicken und <kbd>Strg</kbd>+<kbd>V</kbd>. Die Tabelle wird ab dieser Zelle gefüllt und bei Bedarf um Zeilen erweitert, bei Darstellungen mit beliebig vielen Reihen auch um Spalten. Enthält die erste kopierte Zeile nur Text oder Jahreszahlen und die zweite Zahlen, übernimmt das Studio sie als Spaltenüberschriften. Spalten, die nicht mehr in die Tabelle passen, lässt es aus und sagt das. Die Meldung bietet „Rückgängig“ an.</li>
<li><b>„Aus Excel einfügen“</b> öffnet den Dialog „Daten aus Excel einfügen“ für ganze Tabellen. Zwei Schalter: „Erste Zeile enthält Überschriften“ und „Vorhandene Daten ersetzen“ (beide voreingestellt). Beim Ersetzen behalten Pflichtspalten ihre Rolle und übernehmen die neue Überschrift; weitere Spalten werden zu Zahlenspalten, wenn sie nur Zahlen enthalten, sonst zu Textspalten. Eine Spalte mit der Überschrift Periode, Quartal, Monat oder Jahr (nicht die erste) wird zur Periode. Ohne Ersetzen werden die Zeilen angehängt.</li>
<li><b>„CSV“</b> gibt die Daten als CSV-Datei aus: deutsch mit Semikolon und Dezimalkomma, englisch mit Komma und Dezimalpunkt.</li>
</ul>
<h3>Excel-Arbeitsmappe oder CSV-Datei laden</h3>
''' + zwei(bild('23-excel-blatt', 'Blatt wählen', breite=700, cap='Bei mehreren Blättern fragt das Studio nach dem Blatt', klasse='schmal'), bild('24-excel-einfuegen', 'Daten prüfen und übernehmen', breite=700, cap='Die Werte erscheinen zur Kontrolle; dann „Übernehmen“', klasse='schmal')) + '''
<ol class="schritte">
<li>„Datei laden (Excel, CSV)“ wählen und die Datei öffnen: Arbeitsmappe (.xlsx, .xlsm), CSV-, TSV- oder Textdatei.</li>
<li>Enthält die Arbeitsmappe mehrere Blätter, im Dialog „Excel-Blatt wählen“ das Blatt wählen; die Liste nennt je Blatt die Zahl der Zeilen. „Weiter“.</li>
<li>Die Werte erscheinen im Dialog „Daten aus Excel einfügen“. Schalter prüfen, dann „Übernehmen“.</li>
</ol>
<p>Gelesen werden die angezeigten Werte. Formeln, Makros und Verweise auf andere Dateien bleiben unberücksichtigt. Zahlen erscheinen im Format der Grafiksprache, Prozentwerte so, wie Excel sie zeigt (12,5 %), Uhrzeiten als 14:30, Datumswerte deutsch als 14.05.2026, englisch als 2026-05-14. CSV-Dateien dürfen in UTF-8 oder im westeuropäischen Format von Windows gespeichert sein, Umlaute stimmen in beiden Fällen. Das alte Format .xls lässt sich nicht lesen; speichern Sie die Datei in Excel als .xlsx oder .csv. Die Datei verlässt Ihren Rechner nicht.</p>
<h3>Datenblatt unter der Grafik</h3>
''' + bild('21-datenblatt', 'Datenblatt unter der Grafik', cap='Das Datenblatt unter der Grafik: Zelle und Element leuchten gegenseitig auf') + '''
<p>Der Knopf „Daten“ in der Leiste über der Bühne blendet die Tabelle direkt unter der Grafik ein. So sehen Sie Werte und Grafik zugleich, auch wenn die Eigenschaften rechts eingeklappt sind.</p>
<ul>
<li>Fahren Sie über eine Zelle oder setzen Sie den Cursor hinein, leuchtet das zugehörige Element in der Grafik auf; fahren Sie über ein Element, leuchtet seine Zelle.</li>
<li>Spaltennamen und Zellen sind bearbeitbar, der Papierkorb entfernt eine Zeile. „Zeile“, bei passenden Darstellungen „Spalte“ und „Aus Excel einfügen“ wirken wie im Reiter. Einen Excel-Bereich fügen Sie mit <kbd>Strg</kbd>+<kbd>V</kbd> in eine Zelle ein.</li>
<li>Hat die Darstellung keine Datentabelle, sagt das Datenblatt das und verweist auf den Reiter „Inhalt“.</li>
</ul>
<h3>„Andere Form“: dieselben Inhalte in anderer Darstellung</h3>
''' + bild('22-andere-form', 'Andere Form', cap='„Andere Form“ zeigt die Inhalte der Grafik in passenden anderen Darstellungen') + '''
<p>Der Knopf „Andere Form“ zeigt unter der Grafik bis zu acht andere Darstellungen mit denselben Inhalten. Das Studio zeigt nur Formen, in die die Daten sauber passen: ohne Warnung, ohne zu lange Texte. Bei Zeitreihen stehen Verlaufsformen vorn, sonst Rangfolgen und Anteile.</p>
<ul>
<li>Ein Klick wechselt die Darstellung. Titel, Untertitel, Quelle, Fußnote, Kennzeichnung, Format, Rahmen, Werte und Zusatzelemente wandern mit, ebenso Einheit, Nachkommastellen und Hervorhebung, wenn die neue Darstellung diese Felder hat. Tempo, Haltezeit und die Schalter der Interaktion bleiben, wie sie sind.</li>
<li>Die Bildunterschriften der Schritte (Titel, Text, Notiz und Haltezeit je Schritt) wandern mit, wenn die neue Darstellung gleich viele Schritte hat. Die Schrittfolge beginnt mit dem Standard der neuen Darstellung. Anpassungen einzelner Elemente (Farbe, Verschiebung, Schritt) entfallen.</li>
<li>Die Meldung „Jetzt als …“ sagt, was entfällt, etwa „Die Bildunterschriften passen nicht zur neuen Schrittzahl und entfallen“, und bietet „Rückgängig“ an; das holt auch das Entfallene zurück.</li>
<li>„Andere Form“ gibt es für Grafiken mit einer Tabelle aus Beschriftungen und Zahlen, nicht für Tabellen mit Perioden. Alle Darstellungen finden Sie über „Neu“.</li>
</ul>
<p>Datenblatt und „Andere Form“ teilen sich den Platz unter der Grafik; es ist immer nur eines offen. Beides erreichen Sie auch über die <a href="#direkt">Befehlszeile</a>.</p>
<h3>Zeitregler: Perioden nacheinander abspielen</h3>
''' + bild('25-zeitregler', 'Zeitregler beim Abspielen', cap='Die Stadtteile im Beispielprojekt wandern Jahr für Jahr über die Fläche; in der Steuerleiste steht „Zeitregler“') + '''
<ol class="schritte">
<li>Im Reiter „Daten“ mit „Periode“ eine Spalte vom Typ Periode anlegen.</li>
<li>Je Periode die Zeilen eintragen, zum Beispiel fünf Bereiche für Juli, dann dieselben fünf für August. Die Reihenfolge der Perioden ergibt sich aus ihrem ersten Auftreten in der Tabelle.</li>
<li>In der Steuerleiste die Auswahl von „Schritte“ auf „Zeitregler“ stellen. Die Chips zeigen nun die Perioden; „Abspielen“ geht weich von Periode zu Periode über, die Pfeiltasten springen um eine Periode. Die Auswahl wird mit der Grafik gespeichert.</li>
</ol>
<p>Die Auswahl erscheint erst, wenn die Tabelle mindestens zwei Perioden enthält. Der Reiter „Grafik“ zeigt die erkannten Perioden. Ohne Zeitregler zeigen Grafik, Vorschau, Prüfung und Exporte den Stand der letzten Periode.</p>
<p>Den Zeitregler unterstützen zwölf Module: Säulen gruppiert und gestapelt, Balken als Rangfolge, Zusammenhang zweier Größen (Streuung, Blasen), Werte als Farbmatrix (Heatmap), Anteile als Flächen (Treemap), Vier-Felder-Matrix mit Positionen, Rangliste Top N, Altersstruktur, Bewegte Blasen über die Zeit, Zinsstrukturkurve im Zeitverlauf, Werte je Land als Flächenkarte und Mengen je Land als Kreise auf der Karte. In der <a href="#module">Modulübersicht</a> sind sie mit „Zeitregler möglich“ gekennzeichnet.</p>
<p>Im Export wählen Sie bei Video „Ablauf: Zeitregler (Perioden)“, bei GIF „Ablauf: Zeitregler“; bei PowerPoint mit animiertem Ablauf macht „Zeitregler als Animation: jede Periode ein Schritt“ aus den Perioden Klickschritte.</p>
''')

# ---------------------------------------------------------------- Animation
kap('animation', 'Die Animation bauen Sie im Reiter „Schritte“ als Folge von Gedanken auf', zwei(
bild('30-schritte', 'Reiter Schritte', breite=404, cap='Reiter „Schritte“', klasse='schmal'),
'''<div>
<h3>Aufbau</h3>
<ul>
<li><b>Schrittfolge:</b> Jedes Modul bietet passende Pläne, bei Säulen etwa „Je Reihe ein Schritt“, „Je Kategorie ein Schritt“ und „Alles auf einmal“. Der Plan bestimmt, welche Elemente in welchem Schritt erscheinen. Einzelne Elemente ordnen Sie zusätzlich im Reiter „Element“ oder über die Leiste am Element einem Schritt zu.</li>
<li><b>Tempo:</b> „ruhig“, „normal“ oder „zügig“. Es gilt für die Effekte und Übergänge: „ruhig“ verlängert sie um 35 %, „zügig“ verkürzt sie um 35 %. Die Haltezeit bleibt gleich.</li>
<li><b>Haltezeit je Schritt (s):</b> wie lange ein Schritt beim Abspielen stehen bleibt; voreingestellt sind 2 Sekunden. Der Export von Video und GIF übernimmt den Wert als Vorgabe. Je Schritt lässt sie sich abweichend setzen.</li>
</ul>
<h3>Schritte</h3>
<p>Die Überschrift nennt die Zahl der Schritte, etwa „Schritte (4)“. Je Schritt:</p>
<ul>
<li><b>Titel:</b> erscheint im Schrittchip der Steuerleiste und in den Notizen.</li>
<li><b>Bildunterschrift und Sprechertext:</b> erscheint unter der Steuerleiste, als Untertitel in Präsentation und Video, in der Untertiteldatei, in den PowerPoint-Notizen und in der Lesefassung. Ein bis zwei Sätze, etwa zehn Sekunden gesprochen. Fehlt sie bei mehreren Schritten, gibt die Prüfung einen Hinweis.</li>
<li><b>Haltezeit:</b> leer lassen für den Standard.</li>
<li>Ein grauer Vermerk sagt, ob der Schritt „mit Hervorhebung“ oder „mit Kamerafahrt“ arbeitet oder „automatisch ergänzt“ bzw. „selbst ergänzt“ wurde.</li>
</ul>
</div>''') + '''
<h3>Knöpfe je Schritt</h3>
<div class="tab"><table><tbody>
<tr><td>Abspielsymbol</td><td>„Schritt abspielen“: springt in den Schritt und spielt ihn ab.</td></tr>
<tr><td>Zeigersymbol</td><td>schaltet den <b>Zuordnen-Modus</b> ein: Klicken Sie danach Elemente in der Grafik an, erscheinen sie in diesem Schritt; die Meldung nennt das Element mit lesbarem Namen, etwa „Element „…“ dem Schritt 2 zugeordnet“. Ein Hinweis im Reiter zeigt, dass der Modus aktiv ist; ein zweiter Klick auf das Symbol oder <kbd>Esc</kbd> beendet ihn.</td></tr>
<tr><td>Papierkorb</td><td>erscheint am letzten Schritt, wenn Sie ihn selbst angefügt haben oder das Studio ihn ergänzt hat, und entfernt ihn. Elemente, die ihm zugeordnet waren, erscheinen dann im Schritt davor.</td></tr>
<tr><td>„Schritt“ (in der Überschrift)</td><td>fügt einen zusätzlichen Schritt an, etwa für ein Fazit mit Hinweisfeld.</td></tr>
</tbody></table></div>
<h3>Was die Animation selbst macht</h3>
<ul>
<li><b>Effekte</b> passen zur Form: Balken wachsen, Linien zeichnen sich, Karten blenden ein. Im Reiter „Element“ wählen Sie je Element einen anderen Effekt (Liste unten). Elemente eines Schritts erscheinen leicht versetzt nacheinander.</li>
<li><b>Hervorhebung:</b> Wo ein Plan einen Schwerpunkt setzt, treten die übrigen Elemente zurück; Titel und Rahmen bleiben unverändert. Endet die Folge mit einer Hervorhebung, hängt das Studio einen Schritt „Gesamtbild“ an, in dem wieder alles gleich stark zu sehen ist. Brauchen Sie ihn nicht, entfernen Sie ihn mit dem Papierkorb.</li>
<li><b>Kamera:</b> Einige Darstellungen fahren auf einen Ausschnitt, etwa „Ausschnitt vergrößern (Lupe)“ mit dem Schalter „Am Ende in die Lupe fahren“ oder die freie Szene mit der Angabe <code>kamera</code>.</li>
<li><b>Übergänge:</b> Ändern Sie Inhalte, geht die Grafik weich in den neuen Stand über.</li>
<li><b>Bewegung reduzieren:</b> Ist im Betriebssystem „Bewegung reduzieren“ eingestellt, blendet das Studio alle Elemente nur noch kurz ein, ohne Versatz und ohne weiche Übergänge.</li>
</ul>
<h3>Effekte</h3>
<div class="tab"><table><tbody>
<tr><td>Automatisch</td><td>wie das Modul es vorsieht</td></tr>
<tr><td>Einblenden</td><td>Element erscheint weich</td></tr>
<tr><td>Wachsen</td><td>Säulen, Balken und Flächen wachsen aus der Grundlinie</td></tr>
<tr><td>Linie zeichnen</td><td>Linien und Umrisse zeichnen sich; bei gefüllten Flächen wird daraus Einblenden</td></tr>
<tr><td>Hereingleiten</td><td>Element gleitet an seinen Platz</td></tr>
<tr><td>Aufdecken</td><td>Element wird von einer Seite her aufgedeckt</td></tr>
<tr><td>Zählen</td><td>Zahlen zählen hoch; nur bei Zahlen, sonst Einblenden</td></tr>
<tr><td>Pfad entlanglaufen</td><td>Element läuft einen Weg entlang; nur wo ein Weg vorhanden ist</td></tr>
<tr><td>Sofort</td><td>Element steht ohne Bewegung da</td></tr>
</tbody></table></div>
<h3>Steuerleiste</h3>
<p>Die Steuerleiste unter der Bühne spielt die Grafik ab. Über das Menü „Ansicht“ blenden Sie Steuerleiste, Zeitleiste und Bildunterschrift einzeln aus und ein.</p>
<div class="tab"><table><tbody>
<tr><td>Zum Anfang, Schritt zurück, Nächster Schritt, Zum Ende</td><td>Schrittweise prüfen; auch mit <kbd>Pos1</kbd>, <kbd>←</kbd>, <kbd>→</kbd>, <kbd>Ende</kbd>, solange der Cursor in keinem Eingabefeld steht. Vorwärts spielt den Schritt ab, rückwärts springt ohne Animation.</td></tr>
<tr><td>„Abspielen“, „Pause“</td><td>alle Schritte mit Haltezeit; die <kbd>Leertaste</kbd> startet und hält an</td></tr>
<tr><td>Schrittchips</td><td>direkt zu einem Schritt springen und ihn abspielen. Ab vier Schritten zeigen die Chips nur die Nummer, der aktuelle Schritt zusätzlich seinen Titel; der volle Titel erscheint beim Darüberfahren.</td></tr>
<tr><td>„Schritte“ oder „Zeitregler“</td><td>Abspielart; nur bei Grafiken mit mindestens zwei Perioden (siehe <a href="#daten">Daten</a>)</td></tr>
<tr><td>Tempo</td><td>„Tempo ruhig“, „Tempo normal“, „Tempo zügig“; dieselbe Einstellung wie im Reiter „Schritte“, gespeichert mit der Grafik</td></tr>
<tr><td>„Schleife“</td><td>„Abspielen“ beginnt am Ende wieder von vorn; gilt für die laufende Sitzung und wird nicht gespeichert</td></tr>
<tr><td>Zeitleiste</td><td>mit dem Regler an jede Stelle der Animation springen; daneben „1,5 von 12,0 s“</td></tr>
<tr><td>Zeile darunter</td><td>„Bildunterschrift: …“ des aktuellen Schritts, im Zeitregler „Periode: …“</td></tr>
</tbody></table></div>
''')

# ---------------------------------------------------------------- Element
kap('element', 'Einzelne Elemente passen Sie im Reiter „Element“ an oder ergänzen sie', bild('31-element', 'Reiter Element mit ausgewähltem Balken', cap='Ein Balken ist ausgewählt (gestrichelter Rahmen); der Reiter „Element“ zeigt seine Einstellungen') + '''
<h3>Auswählen</h3>
<ul>
<li><b>Klick</b> auf ein Element wählt die ganze Gruppe, zu der es gehört, etwa eine Karte mit Symbol und Text. Ein gestrichelter Rahmen zeigt die Auswahl, darüber erscheint die <a href="#direkt">Leiste am Element</a>. Ein Klick auf einen Text öffnet dagegen gleich das Eingabefeld.</li>
<li><b><kbd>Alt</kbd>+Klick</b> wählt einen einzelnen Bestandteil, auch einen Text, ohne das Eingabefeld zu öffnen.</li>
<li>Den Reiter „Element“ öffnen Sie über „…“ in der Leiste oder über den Reiter selbst. Ohne Auswahl zeigt er einen Hinweis, die Liste der Zusatzelemente mit „Auswählen“ und die ausgeblendeten Elemente mit „Einblenden“.</li>
<li><kbd>Esc</kbd> hebt die Auswahl auf.</li>
</ul>
<h3>Einstellungen eines Elements</h3>
<p>Die Überschrift nennt das Element mit lesbarem Namen, etwa „Element Q1 2026 · Kritisch“.</p>
<div class="tab"><table><tbody>
<tr><td>Inhalt</td><td>Text oder Wert des Elements, wenn es einen hat; die Änderung landet im Inhalt oder in den Daten der Grafik.</td></tr>
<tr><td>Farbe</td><td>„wie Darstellung“ oder eine Farbrolle des Designs: Leitfarbe, Akzent, Text, Text gedämpft, Linie hell, Linie kräftig, Fläche, Fläche hell, Hintergrund, Positiv, Negativ, Grenze, Reihe 1 bis 6, Status gut, Status Warnung, Status kritisch, Status offen oder keine. Freie Farbwerte gibt es nicht; so passt das Element zu jedem <a href="#gestaltung">Design</a>.</td></tr>
<tr><td>Erscheint in Schritt</td><td>„wie Darstellung“ oder ein bestimmter Schritt; überschreibt die Schrittfolge für dieses Element.</td></tr>
<tr><td>Effekt</td><td>einer der Effekte aus dem Kapitel <a href="#animation">Animation</a>.</td></tr>
<tr><td>Hinweis</td><td>Text, der beim Darüberfahren erscheint; er ersetzt den Hinweis, den das Modul sonst zeigt.</td></tr>
<tr><td>Verschiebung waagerecht, senkrecht</td><td>Feinjustierung in Pixeln der Grafikfläche (bei 16:9 1920 × 1080). Ziehen und <kbd>Alt</kbd>+Pfeiltasten schreiben hier hinein.</td></tr>
<tr><td>„Ausblenden“</td><td>verbirgt das Element; wieder einblenden unter „Ausgeblendete Elemente“. <kbd>Entf</kbd> wirkt ebenso.</td></tr>
<tr><td>„Anpassungen zurücksetzen“</td><td>hebt alle eigenen Änderungen an diesem Element auf.</td></tr>
</tbody></table></div>
<p>Farbe, Effekt und Hinweis gelten für das gewählte Element selbst. Schritt, Verschiebung und Ausblenden gelten für das Element mit allen seinen Bestandteilen.</p>
<h3>Zusatzelemente einfügen</h3>
''' + bild('32-extra', 'Hinweisfeld eingefügt', cap='Ein Hinweisfeld wurde über die Einfügen-Leiste ergänzt und kann gezogen und skaliert werden') + '''
<p>Die Leiste über der Bühne bietet unter „Einfügen“ acht Zusatzelemente: <b>Text, Hinweisfeld, Rechteck, Markierung, Kreis, Linie, Pfeil und Symbol</b>. Das Element erscheint in der Mitte der Grafik, im gerade gezeigten Schritt; es ist gleich ausgewählt, und der Reiter „Element“ öffnet sich. Text und Hinweisfeld bringen den Platzhalter „Text“ bzw. „Hinweis“ mit, das Symbol zunächst den Begriff „Ziel“; die Markierung ist ein Rahmen in der Fokusfarbe, der sich zeichnet.</p>
<ul>
<li>Ziehen Sie das Element an seinen Platz; das Quadrat unten rechts ändert die Größe. Bei Linie und Pfeil ändert es Länge und Richtung.</li>
<li>Texte im Zusatzelement ändern Sie mit einem Klick direkt auf der Grafik oder im Reiter „Element“. Weil ein Klick auf den Text das Eingabefeld öffnet, wählen Sie Text und Hinweisfeld zum Verschieben mit <kbd>Alt</kbd>+Klick aus.</li>
<li>Im Reiter „Element“ stehen: „Text“ (bei Text und Hinweisfeld), „Symbol“ (beim Symbol), „Farbe“ („Standard“ oder eine Farbrolle), „Größe“ (Standard, Titel, Untertitel, Text, Beschriftung, Klein, Zahl groß) und „fett“ bei Texten, „Links“, „Oben“, „Breite“, „Höhe“, „Erscheint in Schritt“, „Effekt“ und „Hinweis beim Darüberfahren“. „Löschen“ entfernt das Element.</li>
<li>In der Leiste am Element dupliziert „Duplizieren“ es leicht versetzt; der Papierkorb und <kbd>Entf</kbd> entfernen es.</li>
</ul>
<div class="box">Halten Sie Linien und Pfeile waagerecht oder senkrecht. Die <a href="#pruefung">Prüfung</a> meldet eine schräge Zusatzlinie oder einen schrägen Zusatzpfeil als Warnung; „Korrigieren“ richtet sie nach ihrer längeren Seite waagerecht oder senkrecht aus.</div>
''')

# ---------------------------------------------------------------- Grafik
kap('grafik', 'Darstellung, Format, Barrierefreiheit und Interaktion stellen Sie im Reiter „Grafik“ ein', zwei(
bild('33-grafik', 'Reiter Grafik', breite=404, cap='Reiter „Grafik“', klasse='schmal'),
'''<div>
<h3>Darstellung</h3>
<ul>
<li>Oben stehen Name und Kurzbeschreibung der Darstellung.</li>
<li><b>„Wechseln“</b> öffnet die Modulbibliothek als „Darstellung wechseln“ und zeigt die Grafik in einer anderen Darstellung. Was beide Darstellungen gemeinsam haben, bleibt. Passt die Datentabelle in die neue Darstellung, wandern Titel, Texte und Werte mit wie bei <a href="#daten">„Andere Form“</a>, dazu Tempo, Haltezeit und Interaktion. Sonst bleiben Titel, Untertitel, Quelle, Fußnote, Kennzeichnung, Format, Rahmen, Zusatzelemente, Einheit und Nachkommastellen, die Daten bei gleichen Spalten; die übrigen Inhalte der neuen Darstellung beginnen leer. Schalten Sie „Beispielinhalt übernehmen (ersetzt Titel und Inhalte)“ ein, ersetzt stattdessen der Beispielinhalt der neuen Vorlage die Grafik, auch den Titel. Die Meldung „Jetzt als …“ bietet „Rückgängig“ an.</li>
<li><b>„Als eigenen Baustein speichern“</b> legt die Grafik mit Inhalt unter einem Namen im Projekt ab. Sie erscheint in der Modulbibliothek unter „Eigene Bausteine“ und wandert mit „Speichern“ in die Datei (siehe <a href="#anlegen">Neue Grafiken anlegen</a>).</li>
</ul>
<h3>Fläche</h3>
<ul>
<li><b>Format:</b> 16:9 (1920 × 1080), 4:3 (1440 × 1080), 1:1 (1080 × 1080), 9:16 hochkant (1080 × 1920) oder A4 quer (1754 × 1240).</li>
<li><b>Folienanteile:</b> „Halbe Folie“, „Zwei Drittel der Folie“, „Ein Drittel der Folie“, „Halbe Folie quer“ und „Viertel der Folie“ füllen nur einen Teil einer 16:9-Folie, damit daneben Platz für eigene Inhalte bleibt. „Platz auf der Folie“ legt fest, wo die Grafik in PowerPoint steht (links, rechts, oben, unten oder eine Ecke); der Rest der Folie bleibt frei. „Größe der Inhalte“ (100 bis 50 %) verkleinert Schrift und Formen, damit mehr in den Anteil passt; die Prüfung nennt die kleinste Schriftgröße auf der Folie. Bilder, SVG und PDF enthalten nur die Grafik.</li>
<li><b>Mehrere Inhalte auf einer Folie:</b> „Zu einer Folie mit mehreren Teilen machen“ setzt die Grafik als ersten Teil in eine „Folie aus mehreren Teilen“; dieselbe Darstellung steht auch in der Modulbibliothek. Die Folie hat einen gemeinsamen Aussage-Titel und eine „Aufteilung“ in Felder: zwei Hälften, zwei Drittel und ein Drittel, drei Spalten, oben und unten, links groß mit zwei kleinen oder vier Felder. Ein freies Feld füllen Sie per Klick mit „Textblock“ (freier Text mit Absätzen, Aufzählung und optionaler großer Kennzahl), mit „Darstellung wählen …“ aus der Galerie oder mit einer vorhandenen Grafik („Hierher: …“). Ein Klick auf einen Teil, auf der Bühne oder in der Grafikliste, öffnet ihn zum Bearbeiten: Inhalt, Daten, Schritte und Elemente wie bei jeder Grafik, die übrige Folie bleibt sichtbar. Jeder Teil trägt statt eines Titels eine kurze „Zwischenüberschrift“. Unter „Teil einer Folie“ wechseln Sie das Feld, stellen die „Größe der Inhalte“ ein oder wählen „Aus der Folie lösen“; der Teil wird dann wieder eine eigene Grafik. Der Schrittplan der Folie baut sie Teil für Teil auf, mit den Schritten jedes Teils oder zeigt alles zugleich. Die Prüfung nennt freie Felder und Teile, die ihr Feld kaum füllen.</li>
<li><b>Rahmen:</b> „Mit Titel, Untertitel und Quelle“; „Nur Grafik und Quelle“, wenn der Titel auf der Folie steht; „Nur Grafik“ ohne Kopf und Fußzeile.</li>
</ul>
</div>''') + bild('34-folie', 'Folie aus mehreren Teilen', cap='Folie aus mehreren Teilen: links das Diagramm, rechts oben der gewählte Textblock, darunter ein freies Feld; die Grafikliste zeigt die Teile unter der Folie') + '''
<div class="box"><b>„Wechseln“ oder „Andere Form“?</b> „Wechseln“ bietet alle Darstellungen an. <a href="#daten">„Andere Form“</a> zeigt nur Darstellungen, in die die Inhalte sauber passen, und nimmt bei gleicher Schrittzahl auch die Bildunterschriften mit. Beide Wege lassen sich mit <kbd>Strg</kbd>+<kbd>Z</kbd> rückgängig machen.</div>
<h3>Barrierefreiheit</h3>
<p><b>Alternativtext:</b> Bleibt das Feld leer, erzeugt das Studio den Text aus Titel und Inhalt; der Vorschlag steht grau im Feld. „Vorschlag übernehmen“ schreibt ihn ins Feld, damit Sie ihn bearbeiten können. Der Alternativtext wird in SVG, PDF, PowerPoint und HTML übernommen und von Bildschirmlesern vorgelesen.</p>
<h3>Interaktion</h3>
<p>Vier Schalter, alle voreingestellt an, gelten für Studio, Präsentation und Empfänger:</p>
<div class="tab"><table><tbody>
<tr><td>„Hinweise beim Darüberfahren“</td><td>zeigt beim Darüberfahren einen Hinweis mit Namen und Werten des Elements</td></tr>
<tr><td>„Verbundene Elemente hervorheben“</td><td>beim Darüberfahren über einen Knoten treten nicht verbundene Elemente zurück, über einem Legendeneintrag alle anderen Reihen</td></tr>
<tr><td>„Reihen über die Legende ein- und ausblenden“</td><td>ein Klick auf einen Legendeneintrag blendet die Reihe aus; ein Chip „ausgeblendet: …“ über der Grafik holt sie zurück</td></tr>
<tr><td>„Filtern per Klick auf eine Kategorie“</td><td>ein Klick auf eine Kategorie zeigt nur ihre Werte; der Chip „Filter: …“ hebt den Filter auf. Der Schalter gilt für alle Darstellungen mit filterbaren Kategorien, also mit Elementen, die einer Spalte der Datentabelle zugeordnet sind, etwa Säulen; im Lagebild filtert ein Klick alle Kacheln.</td></tr>
</tbody></table></div>
<p>Im Studio wählt ein Klick ein Element zum Bearbeiten aus; Filter und den Sprung über die Kacheln eines Lagebilds (mit dem Chip „Zurück“) probieren Sie deshalb in der <a href="#praesentieren">Präsentation</a> aus. Die Legende reagiert auch im Studio.</p>
<h3>Zeitregler</h3>
<p>Bei Modulen mit Zeitregler zeigt der Abschnitt, welche Perioden das Studio erkannt hat, etwa „4 Perioden erkannt: Jul, Aug, Sep, Okt“, oder erklärt, wie Sie eine Spalte „Periode“ anlegen. Das Vorgehen steht im Kapitel <a href="#daten">Daten</a>.</p>
<h3>Was nicht im Reiter „Grafik“ steht</h3>
<p>Design und Sprache gelten für das ganze Projekt und stehen in eigenen Menüs (siehe <a href="#gestaltung">Design</a> und <a href="#sprache">Sprache</a>). Duplizieren, Verschieben und Löschen einer Grafik erledigen Sie in der <a href="#liste">Grafikliste</a>, mehrere Grafiken auf einmal ändern Sie mit „Mehrere Grafiken ändern“.</p>
''')
