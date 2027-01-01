# Teil A des Benutzerhandbuchs: einfuehrung, neu, schnellstart, oberflaeche, anlegen, liste
# erwartet: kap(), bild(), zwei(); Platzhalter §NAME§, §DATEI§, §GESTALTUNGEN§ ersetzt der Generator

kap('einfuehrung', 'Das Studio macht aus Ihren Inhalten animierte Grafiken in einheitlichem Design', '''
<p>§SATZNAME§ ist eine einzelne HTML-Datei. Sie öffnen <code>§DATEI§</code> per Doppelklick im Browser, ohne Installation, ohne Server und ohne Netzverbindung; das Studio greift nicht auf das Netz zu. Darin bauen Sie Diagramme, Schaubilder, Erklärgrafiken, Lagebilder und Entscheidungsvorlagen auf, animieren sie Schritt für Schritt und geben sie als PowerPoint mit Animation, PDF, SVG, PNG, Video, GIF, draw.io, Excel, CSV oder als interaktive HTML-Datei aus. Oberfläche und Grafiken gibt es auf Deutsch und auf Englisch.</p>
<p>Die Arbeitsteilung ist klar: <b>Sie liefern den Inhalt</b> (Aussage, Texte, Zahlen, Struktur), selbst oder mit einem KI-Assistenten über die Brücke „p&amp;c“. <b>Das Studio übernimmt Gestaltung, Anordnung, Animation, Prüfung und Export</b> nach den Regeln des gewählten Designs. Sie müssen nichts zeichnen oder ausrichten.</p>
<h3>Für wen dieses Handbuch gedacht ist</h3>
<ul>
<li><b>Einsteigende</b> beginnen mit dem <a href="#schnellstart">Schnellstart</a> und dem Kapitel <a href="#oberflaeche">Oberfläche</a>.</li>
<li><b>Erstellende</b> legen Grafiken an, pflegen Inhalte und geben sie aus: von <a href="#anlegen">Grafiken anlegen</a> über <a href="#inhalt">Inhalt</a>, <a href="#daten">Daten</a>, <a href="#animation">Animation</a> und <a href="#pruefung">Prüfung</a> bis <a href="#export">Export</a>.</li>
<li><b>Wer mit einem KI-Assistenten arbeitet</b>, lässt Inhalte über <a href="#pc">p&amp;c</a> erzeugen und prüft sie vor der Übernahme.</li>
<li><b>Wer englische Grafiken braucht</b>, findet den Sprachwechsel im Kapitel <a href="#sprache">Sprache</a>.</li>
<li><b>Empfänger</b> einer interaktiven Datei bedienen oder ändern sie ohne Studio: <a href="#empfaenger">Empfänger</a>.</li>
<li><b>Betreuende</b> bauen, testen und verteilen die Anwendung: <a href="#betrieb">Betrieb</a>.</li>
</ul>
<h3>Die wichtigsten Begriffe</h3>
<div class="tab"><table><tbody>
<tr><td><b>Projekt</b></td><td>Alle Grafiken einer Studio-Datei mit Projekttitel, Klassifizierung, Design, Sprache der Grafiken, gesicherten Versionen und eigenen Bausteinen. Das Projekt wird in der Studio-Datei selbst gespeichert.</td></tr>
<tr><td><b>Grafik</b></td><td>Eine Darstellung mit Aussage-Titel, Untertitel, Quelle, Inhalt, bei Diagrammen einer Datentabelle, Schritten und Zusatzelementen.</td></tr>
<tr><td><b>Modul</b></td><td>Die Darstellungsart einer Grafik, zum Beispiel „Säulen gruppiert und gestapelt“, „Systemkontext und Container (C4)“ oder „Risiko-Heatmap 5×5“. Es gibt 292 Module in dreizehn Gruppen, geordnet nach dem Zweck: Was soll die Grafik zeigen? Die vollständige Liste steht im Kapitel <a href="#module">Module</a>.</td></tr>
<tr><td><b>Vorlage</b></td><td>In der Modulbibliothek ein Modul mit Beispielinhalt, aus dem eine neue Grafik entsteht.</td></tr>
<tr><td><b>Projektvorlage</b></td><td>Zusammengehörige Grafiken mit Beispielinhalt, etwa „Monatliches Lagebild“ oder „Beschlussvorlage mit Herleitung“. Es gibt 27 Projektvorlagen; sie lassen sich kombinieren.</td></tr>
<tr><td><b>Baustein</b></td><td>Eine eigene, im Projekt gespeicherte Grafik mit Inhalt, die Sie wie eine Vorlage erneut einfügen.</td></tr>
<tr><td><b>Schritt</b></td><td>Ein Zustand der Animation. Jeder Schritt zeigt einen Gedanken und kann eine Bildunterschrift haben.</td></tr>
<tr><td><b>Schrittfolge</b></td><td>Der Aufbauplan eines Moduls, zum Beispiel „Je Reihe ein Schritt“, „Ebene für Ebene“ oder „Alles auf einmal“. Sie wählen ihn im Reiter „Schritte“.</td></tr>
<tr><td><b>Periode</b></td><td>Ein Zeitpunkt in den Daten, etwa ein Monat oder Quartal, in einer Spalte vom Typ „Periode“. Mehrere Perioden spielt der Zeitregler nacheinander ab.</td></tr>
<tr><td><b>Freie Szene</b></td><td>Eine Darstellung, die in der Szenensprache beschrieben ist, wenn kein Modul passt (Modul „Freie Szene (Szenensprache)“). p&amp;c kann eine freie Szene direkt liefern.</td></tr>
<tr><td><b>Zusatzelement</b></td><td>Text, Hinweisfeld, Rechteck, Markierung, Kreis, Linie, Pfeil oder Symbol, das Sie über die Einfügen-Leiste auf die Grafik legen.</td></tr>
<tr><td><b>Design</b></td><td>Farben, Schriften und Symbole der Grafiken; es gilt für das ganze Projekt. Einstellungen und Dialoge nennen es „Design“; nur der Dialog „Symbol wählen“ spricht noch von „Gestaltungen“. Mitgeliefert sind §GESTALTUNGEN§. Eigene Designs legen Sie aus Farbcodes, einer PowerPoint-Vorlage oder einem Logo an (<a href="#gestaltung">Design</a>).</td></tr>
<tr><td><b>Sprache der Grafiken</b></td><td>Die Sprache von Beschriftungen und Beispielinhalten samt Zahlenformat (1.234,5 oder 1,234.5). Sie gehört zum Projekt und lässt sich getrennt von der Sprache der Oberfläche wählen (<a href="#sprache">Sprache</a>).</td></tr>
</tbody></table></div>
<div class="box"><b>Voraussetzung:</b> ein aktueller Browser auf einem Computer. Das Studio läuft in Chrome und Edge, in Firefox ab Version 113 und in Safari ab Version 16.4. Zwei Funktionen hängen vom Browser ab:
<ul>
<li><b>Speichern in dieselbe Datei</b> gibt es nur in Chrome und Edge. Firefox und Safari legen beim Speichern eine neue Datei im Download-Ordner ab; arbeiten Sie künftig mit ihr weiter.</li>
<li><b>MP4-Video</b> erzeugen Chrome und Edge. Kann ein Browser kein H.264-Video erzeugen, meldet das Studio das; wählen Sie dann WebM.</li>
</ul>
Am bequemsten arbeiten Sie in einem Fenster ab etwa 1.400 Pixel Breite. Wie sich die Oberfläche auf kleineren Bildschirmen verhält, beschreibt das Kapitel <a href="#oberflaeche">Oberfläche</a>.</div>
''')

kap('neu', 'Version §VERSION§ verbindet 292 Formen, Folien aus mehreren Teilen und die Anbindung Ihrer KI-Anwendung', '''
<p>Dieses Handbuch beschreibt Version §VERSION§. Die Tabelle zeigt die wichtigsten Bereiche auf einen Blick; die letzte Spalte führt zum Kapitel mit den Einzelheiten.</p>
<div class="tab"><table><thead><tr><th>Bereich</th><th>Was das Studio bietet</th><th>Kapitel</th></tr></thead><tbody>
<tr><td>292 Formen</td><td>292 Darstellungsformen in dreizehn Gruppen, vom Balkendiagramm bis zu Kerzen mit gleitenden Durchschnitten, Rangfolge im Zeitraffer, Marey-Diagramm, Nightingale-Rose, Netzwerkanalyse, Kreiskartogramm, Strömen zwischen Orten und 24-Stunden-Uhr. Jede Form rechnet eine eigene Auswertung und schreibt daraus einen Kernsatz.</td><td><a href="#module">Module</a></td></tr>
<tr><td>Folien aus mehreren Teilen</td><td>Eine Folie mit gemeinsamem Aussage-Titel teilt ihre Fläche in zwei bis vier Felder; jedes Feld nimmt eine Grafik oder einen Textblock auf. Die Formate „Halbe Folie“, „Zwei Drittel“, „Ein Drittel“, „Halbe Folie quer“ und „Viertel“ lassen eine Grafik nur einen Teil der Folie füllen.</td><td><a href="#direkt">Direkt auf der Grafik</a>, <a href="#grafik">Grafik</a></td></tr>
<tr><td>Neues Projekt</td><td>„Neues Projekt …“ im Menü „Weitere Funktionen“ beginnt mit einer Darstellung, mit p&amp;c oder aus Projektvorlagen und ersetzt die vorhandenen Grafiken in einem Rückgängig-Schritt; Design, Bausteine und Versionen bleiben. In der p&amp;c-Übernahme gibt es dafür „Als neues Projekt übernehmen“.</td><td><a href="#anlegen">Grafiken anlegen</a>, <a href="#pc">p&amp;c</a></td></tr>
<tr><td>KI-Anbindung</td><td>Mit p&amp;c füllt jeder Chat-Assistent Grafiken mit Inhalt. Eine KI-Anwendung wie Claude erstellt, ändert, prüft und exportiert Grafiken über einen lokalen MCP-Server oder als Browser-Agent; jede Änderung ist im Studio sichtbar und lässt sich zurücknehmen. Die Storyline plant einen Foliensatz Folie für Folie.</td><td><a href="#pc">p&amp;c</a>, <a href="#projekt">Weitere Funktionen, Storyline</a></td></tr>
<tr><td>Gemeinsam arbeiten</td><td>Mehrere Personen ändern dieselbe Präsentation. Beim Speichern und beim Einarbeiten einer zweiten Datei führt das Studio beide Stände zusammen.</td><td><a href="#gemeinsam">Gemeinsam arbeiten</a></td></tr>
<tr><td>Freizuhaltende Flächen</td><td>Bereiche für Logo, Seitenzahl oder Vermerk lassen sich am Design festlegen und je Grafik überschreiben; die Prüfung meldet Inhalte, die hineinragen.</td><td><a href="#gestaltung">Design</a>, <a href="#pruefung">Prüfung</a></td></tr>
<tr><td>Prüfung</td><td>Die Prüfung meldet unter anderem zu geringen Kontrast, zu kleine Schrift, Textüberlauf auch in Kästen freier Szenen, uneinheitliche Zahlenformate und Titel ohne Aussage. Als Annahme gekennzeichnete Grafiken erhalten einen Hinweis, Werte vor der Weitergabe zu belegen.</td><td><a href="#pruefung">Prüfung</a></td></tr>
<tr><td>Deutsch und Englisch</td><td>Oberfläche, Grafiken, Zahlenformate und Handbuch gibt es auf Deutsch und Englisch; Oberfläche und Grafiken lassen sich getrennt umstellen.</td><td><a href="#sprache">Deutsch und Englisch</a></td></tr>
<tr><td>Export</td><td>PowerPoint mit Animation oder Morph, PDF, SVG, PNG, Video, GIF, draw.io, Excel und interaktives HTML. Der PowerPoint-Dialog nennt vorab die Zahl der Folien. Zum Lieferumfang gehören Handbuch und Kurzanleitung in beiden Sprachen, Beispielausgaben und die p&amp;c-Dateien.</td><td><a href="#export">Export</a></td></tr>
</tbody></table></div>
''')

kap('schnellstart', 'In zehn Minuten entsteht Ihre erste animierte Grafik', '''
<ol class="schritte">
<li><b>Studio öffnen.</b> Doppelklick auf <code>§DATEI§</code>. Beim ersten Öffnen erscheint das „Beispielprojekt Stadtmobilität“ mit zehn Grafiken; vier weitere Beispielprojekte (Klima, IT-Strategie, Wahlergebnisse, Technologie) öffnen Sie im Menü „Weitere Funktionen“ unter „Beispielprojekte …“. Für ein eigenes Projekt öffnen Sie rechts oben das Menü „Weitere Funktionen“ (drei Punkte), wählen „Projektvorlagen …“, stellen „Neues Projekt (ersetzt das aktuelle)“ ein, setzen den Haken bei einer Vorlage und klicken auf „Neues Projekt mit … Grafiken“. Ganz unten im Dialog beginnt „Leeres Projekt“ mit einer leeren Säulengrafik.</li>
<li><b>Neue Grafik anlegen.</b> „Neu“ in der Kopfleiste öffnet die Modulbibliothek. Wählen Sie eine Gruppe, etwa „Zahlen und Verläufe“, und klicken Sie auf ein Modul, zum Beispiel „Säulen gruppiert und gestapelt“. Der Schalter „mit Beispielinhalt“ ist eingeschaltet und füllt die Grafik vor, damit Sie sehen, wie sie gedacht ist.</li>
<li><b>Aussage formulieren.</b> Klicken Sie in der Grafik auf den Titel und schreiben Sie die Kernaussage als vollständigen Satz: Was soll die Betrachterin mitnehmen? <kbd>Tab</kbd> springt zum nächsten Text, <kbd>Eingabe</kbd> übernimmt, <kbd>Esc</kbd> verwirft. Im Untertitel steht, was gezeigt wird, mit Einheit und Zeitraum; tragen Sie die Quelle ein. Dieselben Felder finden Sie rechts im Reiter „Inhalt“.</li>
<li><b>Beispielstellen ersetzen.</b> Texte, die noch aus dem Beispiel stammen, sind gestrichelt unterstrichen. Der Knopf über der Grafik, etwa „0 von 24 · Nächste Stelle“, zählt die schon angepassten Stellen und springt zur nächsten.</li>
<li><b>Daten übernehmen.</b> Markieren Sie den Bereich in Excel, kopieren Sie ihn und drücken Sie im Studio <kbd>Strg</kbd>+<kbd>V</kbd>, ohne dass ein Eingabefeld aktiv ist. Das Studio zeigt im Dialog „Einfügen“ eine Vorschau; „Übernehmen“ setzt die Werte ein. Alternativ fügen Sie die Werte im Reiter „Daten“ ein oder wählen dort „Datei laden (Excel, CSV)“.</li>
<li><b>Animation ansehen.</b> In der Steuerleiste unter der Grafik auf „Abspielen“ klicken oder mit <kbd>→</kbd> Schritt für Schritt durchgehen. Im Reiter „Schritte“ wählen Sie die Schrittfolge und ergänzen Bildunterschriften.</li>
<li><b>Prüfen.</b> „Prüfung“ in der Kopfleiste öffnet den Reiter „Prüfung“ mit den Befunden; die Zahl am Knopf nennt, wie viele es sind.</li>
<li><b>Ausgeben.</b> „Exportieren“, Format wählen, zum Beispiel PowerPoint oder interaktives HTML.</li>
<li><b>Speichern.</b> „Speichern“ oder <kbd>Strg</kbd>+<kbd>S</kbd> schreibt den Stand in die Studio-Datei selbst. In Chrome und Edge wählen Sie beim ersten Speichern die geöffnete Datei aus und erlauben das Schreiben, danach speichert das Studio ohne Rückfrage dorthin. Firefox und Safari legen eine neue Datei im Download-Ordner ab. Beim nächsten Öffnen ist alles wieder da.</li>
<li><b>Automatische Sicherung.</b> Das Studio hält Ihre Arbeit zusätzlich im Browser dieses Geräts fest. Nach einem Absturz oder versehentlichem Schließen bietet es sie beim nächsten Öffnen derselben Datei zum Wiederherstellen an. Waren mehrere Fenster offen, stehen alle Stände zur Wahl; die nicht gewählten bleiben gesichert. Nach dem Speichern bleibt die Sicherung, bis das Studio Ihre Arbeit beim nächsten Öffnen in der Datei wiederfindet. Hat jemand im selben Moment gespeichert und fehlt dort etwas von Ihnen, bietet es das Einarbeiten an. Sicherungen, die älter als 30 Tage sind, löscht das Studio beim nächsten Öffnen. An gemeinsam genutzten Rechnern schalten Sie sie im Menü „Weitere Funktionen“ aus. Sie ersetzt das Speichern nicht.</li>
</ol>
<div class="box"><b>Keine Angst vor Fehlgriffen:</b> <kbd>Strg</kbd>+<kbd>Z</kbd> nimmt jeden Schritt zurück, <kbd>Strg</kbd>+<kbd>Y</kbd> stellt ihn wieder her. Meldungen am unteren Rand bieten nach größeren Änderungen einen Knopf „Rückgängig“ an. Die wichtigsten Tastenkürzel zeigt „Kurzanleitung“ im Menü „Weitere Funktionen“.</div>
''')

kap('oberflaeche', 'Die Oberfläche hat zwölf Bereiche, die immer gleich angeordnet sind', bild('01-uebersicht-nr', 'Studio mit nummerierten Bereichen', cap='Das Studio mit den bewegten Blasen aus dem Beispielprojekt „Stadtmobilität“ im dritten Schritt') + '''
<div class="tab"><table><thead><tr><th>Nr.</th><th>Bereich</th><th>Wofür</th></tr></thead><tbody>
<tr><td>1</td><td>Projekttitel</td><td>Links Name und Version des Studios, daneben der Titel des Projekts. Ein Klick in den Titel ändert ihn, <kbd>Eingabe</kbd> übernimmt. Ein farbiger Punkt vor dem Titel zeigt ungespeicherte Änderungen.</td></tr>
<tr><td>2</td><td>Neu und p&amp;c</td><td>„Neu“ öffnet die Modulbibliothek (<a href="#anlegen">Grafiken anlegen</a>). „p&amp;c“ öffnet die KI-Brücke für Aufträge und die Übernahme von Antworten (<a href="#pc">p&amp;c</a>).</td></tr>
<tr><td>3</td><td>Rückgängig und Wiederholen</td><td>Nimmt den letzten Schritt zurück oder stellt ihn wieder her (<kbd>Strg</kbd>+<kbd>Z</kbd>, <kbd>Strg</kbd>+<kbd>Y</kbd>).</td></tr>
<tr><td>4</td><td>Ansicht und Design</td><td>„Ansicht“ blendet Bereiche ein und aus (siehe unten). Der Design-Knopf zeigt Farbstreifen und Namen des aktuellen Designs; sein Menü wählt das Design für das ganze Projekt und legt eigene an (<a href="#gestaltung">Design</a>).</td></tr>
<tr><td>5</td><td>Prüfung</td><td>Die Zahl nennt die Befunde der Prüfung; ein Klick öffnet den Reiter „Prüfung“ (<a href="#pruefung">Prüfung</a>).</td></tr>
<tr><td>6</td><td>Exportieren, Präsentieren, Speichern</td><td>Export-Dialog (<a href="#export">Export</a>), Präsentationsmodus mit <kbd>F5</kbd> (<a href="#praesentieren">Präsentieren</a>) und Speichern in die Studio-Datei mit <kbd>Strg</kbd>+<kbd>S</kbd> (<a href="#projekt">Projekt</a>).</td></tr>
<tr><td>7</td><td>Sprache und weitere Funktionen</td><td>Der Sprachknopf zeigt das Kürzel der Oberflächensprache (DE oder EN) und stellt Oberfläche und Grafiken um (<a href="#sprache">Sprache</a>). Das Menü mit den drei Punkten enthält „Projektvorlagen …“, „Mehrere Grafiken ändern …“, „Projekt-Einstellungen“, „Versionen“, Export und Import als JSON, „Aus anderer Studio-Datei übernehmen“, „Speichern unter …“, „Musterkatalog anlegen“ und die „Kurzanleitung“ (<a href="#projekt">Projekt</a>).</td></tr>
<tr><td>8</td><td>Grafikliste</td><td>Alle Grafiken des Projekts mit Vorschau und Nummer. Ein Klick wählt aus, Ziehen ordnet, „Auswählen“ startet die Mehrfachauswahl; „Neue Grafik“ unten legt eine weitere an (<a href="#liste">Grafikliste</a>).</td></tr>
<tr><td>9</td><td>Einfügen-Leiste</td><td>Links die Zusatzelemente Text, Hinweisfeld, Rechteck, Markierung, Kreis, Linie, Pfeil und Symbol (<a href="#element">Element</a>). Rechts „Daten“ für das Datenblatt unter der Grafik, „Andere Form“ für dieselben Inhalte in anderer Darstellung, der Knopf für die Befehlszeile (<kbd>Strg</kbd>+<kbd>K</kbd>, <a href="#direkt">Direkt auf der Grafik</a>), „Lesefassung“ (<a href="#praesentieren">Präsentieren</a>) und zwei Knöpfe, die Grafikliste und Eigenschaften aus- und einblenden.</td></tr>
<tr><td>10</td><td>Bühne</td><td>Die Grafik im aktuellen Schritt. Ein Klick auf einen Text oder eine Zahl ändert ihn an Ort und Stelle, ein Klick auf ein anderes Element zeigt daran eine Leiste mit Aktionen, Ziehen verschiebt (<a href="#direkt">Direkt auf der Grafik</a>). Links über der Grafik zählt ein Knopf die schon ersetzten Beispielstellen.</td></tr>
<tr><td>11</td><td>Steuerleiste</td><td>Zum Anfang, Schritt zurück, „Abspielen“, nächster Schritt, zum Ende; Schrittchips zum direkten Springen; Tempo und „Schleife“, bei Daten mit mehreren Perioden die Wahl zwischen „Schritte“ und „Zeitregler“. Darunter Zeitleiste und Bildunterschrift des aktuellen Schritts (<a href="#animation">Animation</a>).</td></tr>
<tr><td>12</td><td>Eigenschaften</td><td>Die Reiter „Inhalt“, „Daten“, „Schritte“, „Element“, „Grafik“ und „Prüfung“. Hier pflegen Sie alles, was die Grafik ausmacht. „Daten“ erscheint nur bei Modulen mit Datentabelle (<a href="#inhalt">Inhalt</a>, <a href="#daten">Daten</a>, <a href="#animation">Animation</a>, <a href="#element">Element</a>, <a href="#grafik">Grafik</a>).</td></tr>
</tbody></table></div>
<h3>Bereiche über das Menü „Ansicht“ ein- und ausblenden</h3>
''' + zwei(bild('02-ansicht-menu', 'Menü Ansicht', breite=700, cap='Menü „Ansicht“: Haken zeigen die sichtbaren Bereiche', klasse='schmal'), '''<div>
<p>„Ansicht“ in der Kopfleiste öffnet ein Menü mit sechs Bereichen. Ein Klick blendet einen Bereich ein oder aus, ein Haken zeigt, was sichtbar ist:</p>
<ul>
<li><b>Grafikliste:</b> die Liste aller Grafiken links</li>
<li><b>Eigenschaften:</b> die Reiter „Inhalt“, „Daten“, „Schritte“, „Element“, „Grafik“ und „Prüfung“ rechts</li>
<li><b>Einfügen-Leiste:</b> Zusatzelemente und Lesefassung über der Bühne</li>
<li><b>Steuerleiste:</b> Abspielen und Schritte unter der Bühne</li>
<li><b>Zeitleiste:</b> der Schieberegler in der Steuerleiste</li>
<li><b>Bildunterschrift:</b> der Text des aktuellen Schritts</li>
</ul>
<p>„Alle einblenden“ stellt alles wieder her, „Nur die Bühne“ blendet alle sechs Bereiche aus. Die Kopfleiste bleibt immer sichtbar, das Menü ist also stets erreichbar. Die Bühne nutzt den frei werdenden Platz. Die Einstellung wird mit der Datei gespeichert.</p>
</div>''') + '''
<h3>Auf kleineren Bildschirmen</h3>
<ul>
<li>Bis 1.500 Pixel Fensterbreite zeigt die Einfügen-Leiste nur Symbole.</li>
<li>Bis 1.360 Pixel zeigt auch die Kopfleiste nur Symbole, außer bei „Speichern“; Grafikliste und Eigenschaften werden schmaler.</li>
<li>Bis 1.100 Pixel entfallen Name und Version des Studios in der Kopfleiste, und „Auswählen“ über der Grafikliste wird zum Symbol.</li>
<li>Bis 760 Pixel, also auf dem Smartphone oder einem schmalen Tablet, stehen die Bereiche untereinander: Kopfleiste, Einfügen-Leiste, Bühne, Steuerleiste, Eigenschaften. Die Grafikliste ist dann ausgeblendet. Zu einer anderen Grafik wechseln Sie über die Befehlszeile mit dem Befehl „Gehe zu …“.</li>
</ul>
<p>Beim Darüberfahren nennt jeder Symbolknopf seinen Namen. Für mehr Platz blenden Sie Bereiche über „Ansicht“ aus.</p>
<h3>Mit der Tastatur</h3>
<p>Die erste <kbd>Tab</kbd>-Taste zeigt die Sprunglinks „Zur Grafik springen“ und „Zu den Eigenschaften springen“. Danach folgt der Fokus der Reihenfolge Kopfleiste, Grafikliste, Einfügen-Leiste, Bühne, Steuerleiste, Eigenschaften.</p>
<ul>
<li><b>Menüs:</b> <kbd>↑</kbd> und <kbd>↓</kbd> wählen einen Eintrag, <kbd>Pos1</kbd> und <kbd>Ende</kbd> springen an den Anfang oder das Ende, <kbd>Eingabe</kbd> führt aus, <kbd>Esc</kbd> oder <kbd>Tab</kbd> schließen das Menü.</li>
<li><b>Dialoge:</b> Der Fokus bleibt im Dialog, <kbd>Tab</kbd> läuft im Kreis. <kbd>Esc</kbd> schließt den obersten Dialog, der Fokus kehrt an den Ausgangspunkt zurück.</li>
<li><b>Grafikliste und Modulbibliothek:</b> Wie Sie dort mit der Tastatur auswählen und ordnen, beschreiben die Kapitel <a href="#liste">Grafikliste</a> und <a href="#anlegen">Grafiken anlegen</a>.</li>
</ul>
<p>Tastenkürzel wirken nicht, während Sie in einem Eingabefeld tippen oder ein Dialog offen ist; <kbd>Strg</kbd>+<kbd>S</kbd> speichert immer. Alle Kürzel stehen im Kapitel <a href="#tasten">Tastenkürzel</a>.</p>
''')

kap('anlegen', 'Neue Grafiken entstehen aus der Modulbibliothek, aus eigenen Bausteinen oder aus Projektvorlagen', bild('03-galerie', 'Dialog Neue Grafik', cap='Die Modulbibliothek mit Gruppen, Suche, Schalter „mit Beispielinhalt“ und Vorschau jeder Vorlage') + '''
<h3>Eine Grafik aus der Modulbibliothek anlegen</h3>
<p>„Neu“ in der Kopfleiste, „Neue Grafik“ unter der Grafikliste oder der Befehl „Neue Grafik“ in der Befehlszeile öffnen den Dialog „Neue Grafik“. Jede Karte zeigt eine Vorlage mit Vorschau, Modulname und Kurzbeschreibung. Ein Klick auf die Karte legt die Grafik sofort hinter der aktuellen Grafik an und wählt sie aus.</p>
<ul>
<li><b>Gruppen:</b> Die Knöpfe oben filtern nach den dreizehn Gruppen; die Zahl in Klammern nennt die Module der Gruppe, „Alle (292)“ zeigt die ganze Bibliothek. Die Gruppe „Eigene Bausteine“ erscheint, sobald das Projekt Bausteine enthält.</li>
<li><b>Suche:</b> Das Feld „In allen Gruppen suchen“ findet Module nach Name, Kurzbeschreibung und Schlüssel (dem internen Kurznamen, etwa <code>saeulen</code>), dazu eigene Bausteine. Mit dem ersten Zeichen sucht es in der ganzen Bibliothek und wählt „Alle“; die Zahl in Klammern an jedem Gruppenknopf nennt nun die Treffer in dieser Gruppe, Gruppen ohne Treffer sind gestrichelt. Ein Klick auf eine Gruppe grenzt die Treffer auf sie ein. Passt in der gewählten Gruppe nichts, nennt der Dialog die Zahl der Treffer unter „Alle“, etwa „In „Anteile und Zusammensetzung“ passt keine Vorlage zu „linie“; unter „Alle“ gibt es 33 Treffer.“ Leeren Sie das Suchfeld unter „Alle“, gilt wieder die Gruppe von vorher.</li>
<li><b>Mit Beispielinhalt:</b> Eingeschaltet (Vorgabe) übernimmt die neue Grafik Texte, Daten und Schritte des Beispiels; Sie überschreiben nur, was nicht passt. Die Kennzeichnung steht dann in der Regel auf „Beispielwerte“; stellen Sie sie im Reiter „Inhalt“ um, sobald belegte Zahlen darin stehen. Ausgeschaltet entsteht die Grafik ohne Beispieltexte und ohne Datenzeilen, mit der Kennzeichnung „keine“.</li>
<li><b>Darstellung wechseln:</b> Die Darstellung einer bestehenden Grafik ändern Sie im Reiter „Grafik“ mit „Wechseln“. Der Dialog heißt dann „Darstellung wechseln“ und erlaubt nur eine Wahl; statt „mit Beispielinhalt“ steht dort der Schalter „Beispielinhalt übernehmen (ersetzt Titel und Inhalte)“, der ausgeschaltet ist. So nimmt die Grafik ihre Titel, Texte und Werte in die neue Darstellung mit (Einzelheiten im Kapitel <a href="#grafik">Grafik</a>). Eingeschaltet ersetzt das Beispiel des neuen Moduls die Grafik ganz. In beiden Fällen bietet die Meldung „Jetzt als …“ „Rückgängig“ an. Dieselben Inhalte in passenden anderen Darstellungen zeigt auch „Andere Form“ in der Einfügen-Leiste (<a href="#daten">Daten</a>).</li>
</ul>
<div class="box"><b>Welches Modul passt?</b> Fragen Sie, was die Grafik zeigen soll; danach sind die Gruppen benannt. Verlauf über die Zeit: „Zahlen und Verläufe“. Vergleich und Rangfolge: „Vergleiche und Rangfolgen“. Anteil und Überleitung: „Anteile und Zusammensetzung“. Verteilung, Streuung und Zusammenhang: „Verteilungen und Zusammenhänge“. Architektur, Organisation und Netze: „Strukturen und Architekturen“. Prozess und Erklärung: „Abläufe und Erklärungen“. Termine und Fortschritt: „Pläne und Projekte“. Risiken und Kontrollen: „Risiko und Kontrolle“. Optionen, Bewertung und Beschluss: „Entscheiden und Priorisieren“. Argument und Strategie: „Strategie und Argumentation“. Produktion, Instandhaltung und Lieferanten: „Betrieb und Lieferkette“. Emissionen, Energie und Klimarisiken: „Nachhaltigkeit und Energie“. Mehrere Grafiken auf einer Fläche oder eine freie Darstellung: „Zusammenstellen und frei gestalten“. Alle Module mit Kurzbeschreibung stehen im Kapitel <a href="#module">Module</a>.</div>
<h3>Mehrere Grafiken auf einmal anlegen</h3>
''' + bild('04-galerie-mehrfach', 'Mehrfachauswahl in der Modulbibliothek', cap='Drei Vorlagen ausgewählt: Die Ziffern zeigen die Reihenfolge, unten legt ein Knopf alle gemeinsam an') + '''
<p>Sie können mehrere Vorlagen auswählen und in einem Zug anlegen:</p>
<ul>
<li><b>„Mehrere auswählen“</b> rechts oben im Dialog schaltet die Mehrfachauswahl ein. Danach wählt jeder Klick eine Karte aus oder ab.</li>
<li><b><kbd>Strg</kbd>+Klick</b> wählt eine Karte aus, ohne dass Sie den Modus einschalten. Sobald etwas ausgewählt ist, schaltet auch ein einfacher Klick die Auswahl um. Beim Darüberfahren erscheint links oben auf jeder Karte ein Kästchen, das ebenfalls auswählt.</li>
<li><b><kbd>Umschalt</kbd>+Klick</b> wählt alle Karten zwischen der zuletzt angeklickten und dieser, in der sichtbaren Reihenfolge.</li>
<li><b>Tastatur:</b> Die Pfeiltasten bewegen den Fokus zwischen den Karten, <kbd>Leertaste</kbd> wählt aus oder ab (mit <kbd>Umschalt</kbd> einen Bereich), <kbd>Strg</kbd>+<kbd>A</kbd> wählt alle sichtbaren Karten, <kbd>Eingabe</kbd> legt die fokussierte Vorlage an, solange nichts ausgewählt ist.</li>
</ul>
<p>Ausgewählte Karten tragen eine Ziffer; in dieser Reihenfolge entstehen die Grafiken. Die Auswahl bleibt erhalten, wenn Sie die Gruppe wechseln oder suchen, und die Gruppenknöpfe zeigen, wie viele Vorlagen darin ausgewählt sind. Eigene Bausteine lassen sich mit auswählen. Unten nennt der Dialog die Zahl der ausgewählten Vorlagen, „Auswahl aufheben“ leert die Auswahl, und ein Knopf wie „3 Grafiken hinzufügen“ legt alle hinter der aktuellen Grafik an. Das ist ein einziger Rückgängig-Schritt, die Meldung bietet „Rückgängig“ an. Ist ein Lagebild dabei, zeigen seine Kacheln zuerst die mit angelegten Grafiken.</p>
<p>Solange Vorlagen ausgewählt sind, hebt die erste <kbd>Esc</kbd> die Auswahl auf und erst die zweite schließt den Dialog; ein Klick neben den Dialog schließt ihn dann nicht. So geht eine Auswahl nicht versehentlich verloren.</p>
<h3>Eigene Bausteine speichern und wiederverwenden</h3>
''' + bild('06-bausteine', 'Eigene Bausteine in der Modulbibliothek', cap='Modulbibliothek, Gruppe „Eigene Bausteine“; das Papierkorbsymbol entfernt einen Baustein') + '''
<ol>
<li>Richten Sie die Grafik so ein, wie sie wiederverwendet werden soll, etwa die monatlichen Kennzahlen.</li>
<li>Klicken Sie im Reiter „Grafik“ auf „Als eigenen Baustein speichern“, vergeben Sie einen Namen (vorgeschlagen ist der Titel) und bestätigen Sie mit „Speichern“.</li>
<li>Der Baustein erscheint in der Modulbibliothek in der Gruppe „Eigene Bausteine“ und bei jeder Suche, zu der er passt. Ein Klick fügt eine Kopie mit allen Inhalten, Daten, Schritten und Anpassungen ein; der Schalter „mit Beispielinhalt“ spielt dafür keine Rolle.</li>
<li>Das Papierkorbsymbol auf der Karte entfernt den Baustein ohne Rückfrage. Die Meldung „Baustein „…“ entfernt“ bietet „Rückgängig“ an und holt ihn zurück, auch bei offenem Dialog. Solange die Meldung steht, wirkt dort ebenso <kbd>Strg</kbd>+<kbd>Z</kbd>.</li>
</ol>
<p>Bausteine liegen im Projekt und werden mit der Datei gespeichert. Verteilen Sie eine Studio-Datei mit Bausteinen, haben alle dieselben Vorlagen. Ein neues Projekt aus einer Projektvorlage behält die Bausteine. Wechselt die Sprache der Grafiken, wechseln unveränderte Beispieltexte in den Bausteinen mit. In Empfänger-Exporte werden Bausteine nicht übernommen.</p>
<h3>Mit Projektvorlagen zusammengehörige Grafiken anlegen</h3>
''' + bild('05-projektvorlagen', 'Dialog Projektvorlagen', cap='Projektvorlagen: zwei Vorlagen gewählt, in einer ist eine Grafik abgewählt') + '''
<p>Eine Projektvorlage bündelt Grafiken, die zusammengehören, mit Beispielinhalt. Den Dialog öffnen Sie im Menü „Weitere Funktionen“ (drei Punkte rechts oben) mit „Projektvorlagen …“.</p>
<ol class="schritte">
<li><b>Ziel wählen.</b> „Zum aktuellen Projekt hinzufügen“ (Vorgabe) legt die Grafiken hinter der aktuellen Grafik an, in der Sprache des Projekts; vorhandene Grafiken bleiben. „Neues Projekt (ersetzt das aktuelle)“ beginnt ein neues Projekt in der Sprache der Oberfläche. Die Projekt-Einstellungen außer Titel und Sprache bleiben erhalten, also Design, eigene Designs, Bausteine, Abkürzungen, Klassifizierung samt Vermerk in der Fußzeile und Autorin oder Autor, dazu die gesicherten Versionen. Das neue Projekt heißt wie die Vorlage, bei mehreren Vorlagen „Neues Grafikprojekt“.</li>
<li><b>Vorlagen wählen.</b> Setzen Sie den Haken bei einer oder mehreren Vorlagen. Rechts steht, wie viele Grafiken jede enthält.</li>
<li><b>Grafiken abwählen.</b> „Grafiken wählen“ klappt die Grafiken einer Vorlage auf; entfernen Sie die Haken bei allem, was Sie nicht brauchen. Die Vorlage zeigt dann etwa „5 von 6“, ihr Haken ist nur halb gesetzt.</li>
<li><b>Anlegen.</b> Unten steht, wie viele Grafiken aus wie vielen Vorlagen entstehen. Der Knopf heißt je nach Ziel etwa „10 Grafiken hinzufügen“ oder „Neues Projekt mit 10 Grafiken“. Beides ist ein Rückgängig-Schritt, die Meldung bietet „Rückgängig“ an.</li>
</ol>
<p>„Leeres Projekt“ unter der Liste ersetzt das aktuelle Projekt sofort durch eine leere Säulengrafik; auch das nimmt „Rückgängig“ zurück. Die Vorlage „Monatliches Lagebild“ enthält zusätzlich ein Lagebild aus den gewählten Grafiken. Wählen Sie dessen Kachelgrafiken ab, zeigt das Lagebild andere gewählte Grafiken.</p>
<p>Die Grafiken aus Projektvorlagen sind mit Beispielwerten gefüllt und so gekennzeichnet. Ersetzen Sie Titel, Zahlen und Quellen, oder lassen Sie sie von einem KI-Assistenten aus Ihrem Material füllen (<a href="#pc">p&amp;c</a>).</p>
<div class="tab"><table><thead><tr><th>Projektvorlage</th><th>Grafiken</th><th>Inhalt</th></tr></thead><tbody>
<tr><td><b>Monatliches Lagebild</b></td><td>6</td><td>Kennzahlkachel mit Verlaufslinie; Statusliste mit Ampel; Zielerreichung mit Fortschritt; Risiko-Heatmap 5×5; Linie mit Ziel- und Schwellenwert; dazu ein Lagebild aus Kennzahlen, Status und Zielerreichung</td></tr>
<tr><td><b>Architektur-Review</b></td><td>5</td><td>Systemkontext und Container (C4); Datenfluss mit Vertrauensgrenzen; Netzzonen und Segmentierung; Angriffs- und Rechtepfade; Schichtenmodell (Tiefenschutz)</td></tr>
<tr><td><b>Vorfallbericht</b></td><td>5</td><td>Zeitstrahl eines Vorfalls; Angriffsablauf in zwei Bahnen; Ereignisbaum; Kennzahlkachel mit Verlaufslinie; Statusliste mit Ampel</td></tr>
<tr><td><b>Entscheidungsvorlage</b></td><td>5</td><td>Überleitung vom Start- zum Endwert (Wasserfall); Vier-Felder-Matrix mit Positionen; Entscheidungsbaum mit Erwartungswerten; Verlustverteilung mit und ohne Maßnahme; Filtertrichter mit K.-o.-Kriterien</td></tr>
<tr><td><b>Vorstandsvorlage</b></td><td>6</td><td>Management Summary mit Kernaussagen; Kernbotschaft mit Begründung (Pyramide); Optionsbewertung mit Harvey Balls; Business Case mit Amortisation; Umsetzungsplan mit Arbeitssträngen und Meilensteinen; Entscheidungsvorlage auf einer Seite</td></tr>
<tr><td><b>Architekturboard</b></td><td>6</td><td>Problembaum mit Hypothesen; Fähigkeitslandkarte mit Reifegradlücke; Anwendungsportfolio nach TIME; Zielarchitektur mit Veränderungsart; Migrationswellen zur Zielplattform; Technologiestandards nach Lebenszyklus</td></tr>
<tr><td><b>Strategieprojekt</b></td><td>8</td><td>Strategiekaskade (wo spielen, wie gewinnen); Drei Horizonte des Wachstums; Gewinnverteilung entlang der Wertschöpfung (Profit Pool); Wachstumsmatrix mit Bewegung; Priorisierung nach Nutzen und Umsetzbarkeit; Wertrampe je Hebel bis zum Ziel; Führungsspannen und Ebenen; Zielbetriebsmodell heute und morgen</td></tr>
<tr><td><b>Lenkungskreis</b></td><td>6</td><td>Programmstatus über alle Projekte; Earned-Value-Analyse mit Prognose; Meilensteintrendanalyse; Netzplan mit kritischem Pfad; Risikoappetit, Toleranz und Kapazität; Ursachen, Barrieren und Folgen (Bowtie)</td></tr>
<tr><td><b>Datenanalyse</b></td><td>6</td><td>Pareto-Analyse mit ABC-Klassen; Regelkarte mit Eingriffsgrenzen; Kohortenanalyse mit Verlaufskurven; Korrelationsmatrix der Kennzahlen; Schätzungen mit Konfidenzintervall; Effizienzgrenze aus Kosten und Nutzen</td></tr>
<tr><td><b>Strategieklausur</b></td><td>6</td><td>Strategiehaus mit Vision, Säulen und Fundament; Fünf Wettbewerbskräfte; Portfoliomatrix 3 × 3 mit Zielbild; Wertkurve im Wettbewerbsvergleich; Reifegrad Ist und Ziel je Dimension; Stakeholderlandkarte nach Einfluss und Haltung</td></tr>
<tr><td><b>Erklärung und Schulung</b></td><td>5</td><td>Prinzipbild Schritt für Schritt; Vorher und Nachher mit Schieber; Sichtbar und verborgen (Eisberg); Rechenweg einer Formel; Freie Szene (Szenensprache)</td></tr>
<tr><td><b>Datenlandschaft</b></td><td>8</td><td>Datenlandschaft mit Höhenlinien (Topo); Punktdichte als Wabenraster; Verteilungsform je Gruppe (Violine); Einzelwerte je Gruppe (Bienenschwarm); Konzentration (Lorenzkurve mit Gini); Paarweise Zusammenhänge (Streumatrix); Drei Anteile im Dreieck (Ternärdiagramm); Zusammenhang mit Trendlinie und Residuen</td></tr>
<tr><td><b>Verläufe im Detail</b></td><td>10</td><td>Viele Verläufe kompakt (Horizontgraph); Jahreszyklus im Kreis (Radialverlauf); Zwei Verläufe mit Differenzfläche; Indexierter Verlauf (Basis 100); Stufenverlauf (Treppe); Verlauf mit Spanne und Mittelwert; Tages- und Wochenprofil (Stunde × Wochentag); Zielerreichung als Tacho; Mehrere Merkmale je Option (Parallele Koordinaten); Werte als Punktmatrix (Größe je Spalte)</td></tr>
<tr><td><b>Netz und Beziehungen</b></td><td>8</td><td>Netztopologie mit Ebenen; Beziehungen im Kreis (Chord); Hierarchie im Kreis (Radialbaum); Verbindungen als Bögen (Arc-Diagramm); Wanderung zwischen Gruppen (Alluvial); Gruppen als Kreispackung; Hierarchie als Schichtstreifen (Icicle); Anteile als Ring mit Kennzahl (Donut)</td></tr>
<tr><td><b>Steuerung und Bewertung</b></td><td>9</td><td>Statusverlauf je Thema (Ampelband); Alter offener Punkte nach Klassen; Burn-down mit Ideallinie und Prognose; Kumulierter Fluss der Arbeit (CFD); Nutzwertanalyse mit Gewichtung; Balanced Scorecard mit vier Perspektiven; Pro und Kontra als Waage; Kreislauf in Schritten; Rangfolge als Radialbalken</td></tr>
<tr><td><b>Einblicke mit Finesse</b></td><td>15</td><td>Themen im Zeitverlauf (Themenfluss); Rendite je Kauf- und Verkaufsjahr (Renditedreieck); Schnittmengen vieler Gruppen (UpSet); Konversionstrichter mit Abbruchquoten; Bilanzstruktur (Vermögen und Kapital); Unsicherheit als Punkte (Quantil-Punktdiagramm); Verweildauer je Gruppe (Überlebenskurve); Weg zweier Kennzahlen durch die Zeit (verbundene Streuung); Geordnete Farbmatrix mit Gruppenbaum (Cluster-Heatmap); Werte je Region als Kachelkarte; Ursachen eines Problems (Fischgräte); Wertstrom mit Bearbeitungs- und Liegezeiten; Durchlaufzeiten einzelner Vorgänge (Punktwolke); Fehlerbaum mit UND- und ODER-Verknüpfung; Wertkette nach Reifegrad (Wardley-Karte)</td></tr>
<tr><td><b>Evidenz und Unsicherheit</b></td><td>8</td><td>Mögliche Ergebnisse nacheinander (Hypothetical Outcome Plots); Unterschied zweier Gruppen mit Schätzintervall (Gardner-Altman); Studien im Überblick (Forest-Plot); Simulierte Pfade mit Schwelle (Monte-Carlo); Treffsicherheit von Prognosen (Kalibrierung); Modellgüte mit Schwelle (ROC-Kurve); Ergebnis eines A/B-Tests; Wahrscheinlichkeit als natürliche Häufigkeiten (Symbolfeld)</td></tr>
<tr><td><b>Produkt und Wachstum</b></td><td>8</td><td>Dieselben Werte in vier Formen (Formwandel); Leistung je Energie im Vergleich (Leistungskurve); Verbreitung über die Zeit (S-Kurve); Merkmale nach Wirkung auf Zufriedenheit (Kano-Modell); Gewinnschwelle (Break-even); Umsatz nach Kundenjahrgängen (Kohortenschichtung); Wachstumsbilanz (neu, Ausbau, Rückgang, Abgang); Bewegte Blasen über die Zeit</td></tr>
<tr><td><b>Erklären und Entscheiden</b></td><td>14</td><td>Größenordnungen im Vergleich (Zehnerpotenzen); Zeitreihe in Trend, Saison und Rest zerlegen; Abweichung nach Preis, Menge und Mix; Skalierungsgesetz im doppelt logarithmischen Netz; Ähnlichkeitskarte (Multidimensionale Skalierung); Streuung mit Randverteilungen; Einfluss der Annahmen (Sensitivitätsspinne); Paarweiser Vergleich mit Gewichten (AHP); Prozessvarianten aus Ereignisdaten (Prozess-Mining); Risikowanderung in der Risikomatrix; Sitzverteilung im Halbkreis; Zinsstrukturkurve im Zeitverlauf; Wertverluste vom Höchststand (Unterwasserkurve); Wirkung eines Ereignisses (Ereignisstudie)</td></tr>
<tr><td><b>Beschlussvorlage mit Herleitung</b></td><td>15</td><td>Herleitung der Empfehlung in Stufen; Muss-Kriterien je Option (Vorauswahl); Optionen im Steckbrief nebeneinander; Kriterien und Gewichtung (Kriterienbaum); Kosten und Nutzen je Option; Risiken je Option im Vergleich; Optionen über Szenarien (Robustheit); Annahmen nach Sicherheit und Tragweite; Kipppunkte der Empfehlung (Schwellenwerte); Kosten des Abwartens (Verzug der Entscheidung); Empfehlung mit Gründen, Bedingungen und Alternativen; Abhängigkeiten der Entscheidung (davor und danach); Abstimmungsstand und Mitzeichnung; Beschlussantrag in Punkten; Nächste Schritte nach dem Beschluss (30, 60, 90 Tage)</td></tr>
<tr><td><b>Besondere Darstellungsformen</b></td><td>10</td><td>Kursverlauf mit Kerzen und gleitenden Durchschnitten (Candlestick); Abweichung von der Normalverteilung (Q-Q-Diagramm); Rangfolge im Zeitraffer (Bar Chart Race); Durchläufe durch Stationen über die Zeit (Marey-Diagramm); Mengen im Kreis nach Monat oder Richtung (Nightingale-Rose); Einflussmatrix mit Rollen der Faktoren (Papiercomputer nach Vester); Beziehungsnetz mit Gruppen und Brücken (Netzwerkanalyse); Werte je Region als Kreiskartogramm (Dorling); Pufferverbrauch gegen Fortschritt (Fieberkurve); Lösungsraum im morphologischen Kasten</td></tr>
<tr><td><b>Karten, Größen und Zeit</b></td><td>10</td><td>Ströme zwischen Orten (Pfeilkarte); Entfernung und Richtung um einen Mittelpunkt (Entfernungsringe); Zwei Merkmale je Region (bivariate Kachelkarte); Höhen und Tiefen neben bekannten Bauwerken (Größenvergleich); Anteile oder Füllstand in einer Silhouette (Füllform); Prognosen im Rückblick gegen das Ist (Igeldiagramm); Wie oft etwas passiert (Takt); Lange Zeiträume auf einen Tag verdichtet; Besetzung, Lücken und Ereignisse auf einer 24-Stunden-Uhr; Ereignisse nach Datum und Größe (Blasenleiste)</td></tr>
<tr><td><b>Länder und Kontinente</b></td><td>6</td><td>Werte je Land als Flächenkarte, Mengen als Kreise, Anteile als Ringe, Verläufe je Land, Umrisse im Größenvergleich und Länderprofil mit Regionen</td></tr>
<tr><td><b>Produktion und Qualität</b></td><td>6</td><td>Anlageneffektivität, Taktabstimmung, Maschinenbelegung, Prozessfähigkeit, Fehlerorte und Fehlermöglichkeiten</td></tr>
<tr><td><b>Bestand und Lieferkette</b></td><td>6</td><td>Bestandsverlauf, Artikel nach Wert und Schwankung, Reichweite, Termintreue, Bestellmenge und aufschaukelnde Bestellungen</td></tr>
<tr><td><b>Nachhaltigkeitsbericht</b></td><td>6</td><td>Doppelte Wesentlichkeit, Treibhausgase, Minderungspfad, Emissionsbudget, Taxonomie-Quoten und Klimarisiken</td></tr>
<tr><td><b>Energie und Gebäude</b></td><td>6</td><td>Jahresdauerlinie, Residuallast, Eigenverbrauch mit Speicher, Verbrauch nach Außentemperatur, Energieklassen und Dekarbonisierungspfad</td></tr>
<tr><td><b>Leeres Projekt</b></td><td>1</td><td>eine leere Säulengrafik („Säulen gruppiert und gestapelt“); ersetzt das aktuelle Projekt sofort</td></tr>
</tbody></table></div>
<h3>Den Musterkatalog anlegen</h3>
<p>„Musterkatalog anlegen“ im Menü „Weitere Funktionen“ hängt an das aktuelle Projekt für jedes Modul außer dem Lagebild eine Grafik mit Beispielinhalt an, zusammen 291 Grafiken. Das eignet sich zum Stöbern und Vergleichen, macht das Projekt aber groß. Speichern Sie Ihr Projekt vorher oder legen Sie den Katalog in einer Kopie der Datei an. Die Meldung nach dem Anlegen bietet „Rückgängig“ an.</p>
''')

kap('liste', 'In der Grafikliste wählen, ordnen und ändern Sie Grafiken, auch mehrere auf einmal', '''
<p>Die Grafikliste links zeigt alle Grafiken des Projekts als Karten mit Vorschau, Nummer, Titel und Modul. Oben steht die Zahl der Grafiken.</p>
<h3>Eine Grafik auswählen</h3>
<ul>
<li>Ein Klick auf eine Karte macht die Grafik zur aktuellen Grafik: Die Bühne zeigt sie vollständig aufgebaut, die Eigenschaften zeigen ihre Reiter.</li>
<li>Mit der Tastatur führt <kbd>Tab</kbd> von Karte zu Karte, <kbd>Eingabe</kbd> macht die fokussierte Grafik zur aktuellen.</li>
<li>„Neue Grafik“ unter der Liste öffnet die Modulbibliothek (<a href="#anlegen">Grafiken anlegen</a>).</li>
</ul>
<h3>Aktionen an einer Karte</h3>
<p>Beim Darüberfahren oder wenn die Karte den Fokus hat, erscheinen rechts oben vier Knöpfe:</p>
<div class="tab"><table><thead><tr><th>Knopf</th><th>Wirkung</th></tr></thead><tbody>
<tr><td>„Nach oben“</td><td>Tauscht die Grafik mit der vorigen.</td></tr>
<tr><td>„Nach unten“</td><td>Tauscht die Grafik mit der nächsten.</td></tr>
<tr><td>„Duplizieren“</td><td>Legt direkt dahinter eine Kopie an, mit dem Zusatz „(Kopie)“ im Titel, und wählt sie aus.</td></tr>
<tr><td>„Löschen“</td><td>Entfernt die Grafik ohne Rückfrage; die Meldung bietet „Rückgängig“ an. Kacheln im Lagebild, die auf die Grafik zeigen, werden mit entfernt. Die letzte Grafik eines Projekts lässt sich nicht löschen.</td></tr>
</tbody></table></div>
<h3>Die Reihenfolge per Ziehen ändern</h3>
''' + zwei(bild('07-liste-ziehen', 'Grafikliste beim Ziehen', breite=520, cap='Beim Ziehen zeigt eine Linie die Einfügestelle', klasse='schmal'), '''<div>
<ul>
<li>Greifen Sie eine Karte mit der Maus oder dem Stift und ziehen Sie sie. Das Ziehen beginnt erst nach einigen Pixeln Bewegung; ein einfacher Klick wählt weiterhin aus.</li>
<li>Eine Linie zwischen den Karten zeigt die Einfügestelle, am Zeiger steht der Titel der gezogenen Grafik. Am oberen und unteren Rand rollt die Liste mit.</li>
<li>Gehört die gezogene Karte zu einer Mehrfachauswahl, wandern alle ausgewählten Grafiken gemeinsam, in ihrer bisherigen Reihenfolge und direkt hintereinander. Am Zeiger steht dann etwa „3 Grafiken“.</li>
<li><kbd>Esc</kbd> während des Ziehens bricht ab, nichts ändert sich.</li>
<li>Mit der Tastatur: Karte mit <kbd>Tab</kbd> ansteuern, <kbd>Alt</kbd>+<kbd>↑</kbd> oder <kbd>Alt</kbd>+<kbd>↓</kbd> verschiebt sie um eine Stelle, bei einer Mehrfachauswahl die ganze Auswahl.</li>
<li>Jede Verschiebung ist ein Rückgängig-Schritt; die Meldung „Grafik verschoben“ bietet „Rückgängig“ an.</li>
</ul>
</div>''') + '''
<h3>Mehrere Grafiken auswählen</h3>
''' + bild('x-liste-auswahl', 'Grafikliste mit Mehrfachauswahl', breite=520, cap='Auswahlmodus: drei Grafiken ausgewählt, unten die Auswahlleiste', klasse='schmal') + '''
<ul>
<li><b>„Auswählen“</b> oben in der Liste schaltet den Auswahlmodus ein: Auf den Karten erscheinen Kästchen statt der Nummern, jeder Klick wählt eine Karte aus oder ab. Ein zweiter Klick auf „Auswählen“ beendet den Modus und hebt die Auswahl auf.</li>
<li><b><kbd>Strg</kbd>+Klick</b> wählt einzelne Karten ohne den Modus aus, <b><kbd>Umschalt</kbd>+Klick</b> einen Bereich ab der zuletzt angeklickten Karte oder ab der aktuellen Grafik.</li>
<li><b>Tastatur:</b> <kbd>Leertaste</kbd> auf einer Karte wählt sie aus oder ab, sobald der Auswahlmodus an ist oder schon etwas ausgewählt ist. <kbd>Strg</kbd>+<kbd>A</kbd> in der Liste wählt alle Grafiken, <kbd>Esc</kbd> hebt die Auswahl auf.</li>
<li>Ein einfacher Klick auf eine Karte außerhalb des Auswahlmodus hebt die Auswahl auf und macht diese Grafik zur aktuellen.</li>
</ul>
<p>Unten in der Liste steht dann die Auswahlleiste: „3 Grafiken ausgewählt“ mit „Alle“ und „Aufheben“, darunter „Gemeinsam ändern“ für den Assistenten (siehe unten), „Exportieren“ für den Export-Dialog mit dem Umfang „Ausgewählte Grafiken“ (<a href="#export">Export</a>) und „Löschen“. „Löschen“ fragt vorher nach; mindestens eine Grafik muss bleiben, und Kacheln im Lagebild, die auf gelöschte Grafiken zeigen, entfallen mit. Auch das nimmt „Rückgängig“ zurück.</p>
<h3>Mehrere Grafiken in einem Schritt ändern</h3>
''' + bild('08-sammel', 'Assistent Mehrere Grafiken ändern', cap='Assistent „Mehrere Grafiken ändern“ im dritten Schritt: Wirkung je Änderung und Vorschau der geänderten Grafiken') + '''
<p>Der Assistent „Mehrere Grafiken ändern“ setzt dieselbe Änderung in vielen Grafiken auf einmal, etwa eine neue Quelle nach dem Monatswechsel oder ein einheitliches Format für eine Präsentation. Sie öffnen ihn mit „Gemeinsam ändern“ in der Auswahlleiste, dann sind die ausgewählten Grafiken vorgewählt, oder im Menü „Weitere Funktionen“ mit „Mehrere Grafiken ändern …“; ohne Auswahl sind dann alle Grafiken vorgewählt. Der Assistent führt in drei Schritten. Die Schrittnamen oben lassen sich anklicken, sobald ein Schritt erreichbar ist; unten führen „Weiter“ und „Zurück“, links steht, wie viele Grafiken ausgewählt sind.</p>
<ol class="schritte">
<li><b>Grafiken wählen.</b> Haken Sie Karten mit Vorschau an oder ab. „Alle“ und „Keine“ setzen alles, „Alle einer Darstellung …“ nimmt alle Grafiken eines Moduls hinzu, das Suchfeld filtert nach Titel oder Darstellung.</li>
<li><b>Änderungen festlegen.</b> Nur was Sie hier einschalten oder auswählen, wird geändert; alles andere bleibt, wie es ist. Ein Textfeld schaltet sich beim Tippen selbst ein und beim Leeren wieder aus; ein wieder geleertes Feld nimmt die Änderung also zurück. Wollen Sie einen Wert in allen Grafiken leeren, lassen Sie das Feld leer und schalten den Schalter vor der Zeile ein. Der Platzhalter nennt dann die Wirkung, etwa „leer: Fußnoten werden entfernt“. Steht neben einer Zeile etwa „passt zu 1 von 4“, fehlt den übrigen Grafiken dieses Feld; sie bleiben unberührt.</li>
<li><b>Prüfen und anwenden.</b> Eine Tabelle nennt je Änderung den neuen Wert und die Wirkung, etwa „4 geändert, 2 schon so“. Bei Suchen und Ersetzen zeigt der Assistent bis zu acht Beispiele mit gestrichenem und neuem Text. Darunter sehen Sie Vorschaubilder von bis zu acht geänderten Grafiken. Ein Knopf wie „4 Grafiken ändern“ wendet alles an.</li>
</ol>
''' + bild('x-sammel-aenderungen', 'Assistent im zweiten Schritt', cap='Zweiter Schritt „Änderungen festlegen“: links die Änderungsarten, rechts Suchen und Ersetzen mit der Zahl der Fundstellen') + '''
<div class="tab"><table><thead><tr><th>Gruppe</th><th>Änderung</th><th>Hinweis</th></tr></thead><tbody>
<tr><td>Angaben unter der Grafik</td><td>„Quelle“, „Fußnote“, „Kennzeichnung“ (keine, Beispielwerte, Annahme, Vorschlag, Eigene Einordnung)</td><td>Leer und eingeschaltet entfernt „Quelle“ die Quellen, „Fußnote“ die Fußnoten.</td></tr>
<tr><td>Zahlen</td><td>„Einheit“, „Nachkommastellen“</td><td>Nur bei Modulen mit diesem Feld. Leer und eingeschaltet entfernt „Einheit“ die Einheiten; leere Nachkommastellen bedeuten „automatisch“.</td></tr>
<tr><td>Fläche</td><td>„Format“ (16:9, 4:3, 1:1, 9:16 hochkant, A4 quer, Folienanteile wie „Halbe Folie“ mit Platz und Größe der Inhalte), „Rahmen“ (Mit Titel, Untertitel und Quelle; Nur Grafik und Quelle; Nur Grafik)</td><td></td></tr>
<tr><td>Animation</td><td>„Aufbau“ (Schritt für Schritt nach dem Standard der Darstellung oder alles auf einmal), „Tempo“ (ruhig, normal, zügig), „Haltezeit je Schritt in Sekunden“</td><td>„Alles auf einmal“ wirkt nur bei Modulen, die diesen Aufbau anbieten. Eine leere Haltezeit setzt den Standard von 2 Sekunden.</td></tr>
<tr><td>Interaktion</td><td>„Hinweise beim Darüberfahren“, „Verbundene Elemente hervorheben“, „Reihen über die Legende ein- und ausblenden“</td><td>Jeweils „einschalten“ oder „ausschalten“.</td></tr>
<tr><td>Aufräumen</td><td>„Manuelle Anpassungen an Elementen entfernen“</td><td>Setzt verschobene, ausgeblendete und einzeln angepasste Elemente zurück (<a href="#element">Element</a>).</td></tr>
<tr><td>Suchen und Ersetzen</td><td>„Suchen“, „Ersetzen durch“, „Groß- und Kleinschreibung beachten“, „Nur ganze Wörter“; „Suchen in“: Titel und Untertitel; Quelle, Fußnote, Alternativtext; Inhalte, Schritte, Zusatzelemente; Datentabellen</td><td>Ändert nur freie Texte, in Datentabellen nur Spaltennamen und Textzellen. Symbole, Auswahlwerte und Zahlen bleiben unberührt. Ein leeres „Ersetzen durch“ entfernt die Fundstelle. Die Zahl der Fundstellen erscheint schon beim Tippen.</td></tr>
</tbody></table></div>
<p>Eine ungültige Zahl, etwa bei den Nachkommastellen, sperrt den dritten Schritt, statt als 0 zu wirken. Ändert sich mit den Einstellungen keine Grafik, sagt der Assistent das, und der Knopf zum Anwenden bleibt gesperrt.</p>
<div class="box"><b>Alles mit einem Klick zurück:</b> Der Assistent wendet alle Änderungen als einen einzigen Schritt an. Die Meldung, etwa „4 Grafiken geändert“, bietet „Rückgängig“ an; ebenso nimmt <kbd>Strg</kbd>+<kbd>Z</kbd> alles auf einmal zurück. Nach dem Anwenden ist die Auswahl in der Liste aufgehoben.</div>
''')
