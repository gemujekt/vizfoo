# Teil des Benutzerhandbuchs: gemeinsam arbeiten (Dateien zusammenführen)
# erwartet: kap(), bild(); Platzhalter §NAME§ ersetzt der Generator

kap('gemeinsam', 'Mehrere Personen arbeiten mit Dateien an einer Präsentation', '''
<p>Arbeiten mehrere Personen an derselben Präsentation, führt das Studio ihre Änderungen zusammen: beim Speichern in einem gemeinsamen Ordner und beim Einarbeiten einer zweiten Datei. Widersprechen sich zwei Eingaben, bleiben beide erhalten.</p>

<h3>Mit Dateien: Speichern führt zusammen</h3>
<p>In Chrome und Edge liest das Studio die Datei vor jedem Speichern noch einmal. Hat inzwischen jemand anderes gespeichert, vereint es beide Stände. So bleibt die Arbeit beider Personen erhalten.</p>
<ol class="schritte">
<li><b>Datei öffnen.</b> Alle öffnen dieselbe Studio-Datei aus dem gemeinsamen Ordner per Doppelklick.</li>
<li><b>Einmal je Fenster die Datei auswählen.</b> Beim ersten „Speichern“ fragt das Studio, wo die Datei liegt. Klicken Sie auf „Datei auswählen“, wählen Sie dieselbe Datei und erlauben Sie das Schreiben. Danach speichern Sie ohne Rückfrage.</li>
<li><b>Lesen, was dazukam.</b> Die Meldung nennt es, zum Beispiel „Gespeichert. Aus der Datei übernommen: 3 Änderungen, 1 neue Folie.“ „Ansehen“ zeigt die Folien, „Zurücknehmen“ macht die Übernahme in einem Schritt rückgängig.</li>
<li><b>Zwischendurch auf dem Laufenden bleiben.</b> Haben Sie in diesem Fenster schon einmal gespeichert, schaut das Studio alle paar Sekunden nach der Datei. Erscheint „Die Datei hat sich geändert.“, holen Sie die Änderungen mit „Einarbeiten“ herein.</li>
</ol>
<p>Firefox und Safari speichern als Download. Führen Sie die Dateien dort so zusammen, wie es der nächste Abschnitt beschreibt.</p>

<h3>Eine Fassung einarbeiten</h3>
<p>Haben Sie eine zweite Datei derselben Präsentation, etwa aus einer E-Mail oder eine Konfliktkopie aus dem gemeinsamen Ordner, ziehen Sie sie in das geöffnete Studio. Sie können sie auch im Menü „Weitere Funktionen“ über „Fassung einarbeiten …“ wählen. Das geht in jedem Browser.</p>
<ul>
<li>Vorher sehen Sie, was sich ändert, was dazukommt und was entfernt wird. Erst „Einarbeiten“ übernimmt es, und ein Rückgängig-Schritt nimmt alles zurück.</li>
<li>Bearbeitete Empfängerfassungen und Dateien aus Version 2.8.1 oder älter arbeiten Sie genauso ein. Ihnen fehlt die gemeinsame Vorgeschichte: Abweichende Folien stehen dann als zweite Fassung daneben, und was dort fehlt, gilt nicht als gelöscht.</li>
<li>Gehört die Datei zu einer anderen Präsentation, sagt das Studio das und bietet an, einzelne Inhalte zu übernehmen.</li>
</ul>

<h3>Zwei Fassungen: Sie entscheiden in Ruhe</h3>
''' + bild('58-zwei-fassungen', 'Dialog Zwei Fassungen', cap='Dialog „Zwei Fassungen“: Beide Eingaben erscheinen als fertige Folien nebeneinander') + '''
<p>Haben zwei Personen denselben Text oder dieselbe Zahl geändert, bleiben beide Eingaben erhalten. Ein kleines Zeichen an der Folie und am Eingabefeld weist darauf hin. Ein Klick darauf zeigt beide Fassungen als fertige Folien.</p>
<ul>
<li>„Diese behalten“ lässt die geltende Fassung stehen, „Andere nehmen“ setzt die andere ein.</li>
<li>„Beide als Folien behalten“ stellt beide Fassungen hintereinander.</li>
<li>„Später entscheiden“ schließt den Dialog. Beide Fassungen bleiben in der Datei.</li>
</ul>
<p>Bei Einstellungen wie Farbe, Lage oder Tempo gilt eine der beiden Angaben, ohne zweite Fassung.</p>

<h3>Entferntes holen Sie zurück</h3>
<p>Entfernte Folien stehen links unter der Liste im Bereich „Entfernt“, auch nach dem Speichern. „Zurückholen“ bringt eine Folie wieder, samt allem, was jemand inzwischen daran geändert hat. Das Papierkorb-Symbol entfernt sie endgültig aus der Datei. Speichern Sie danach. In Kopien der Datei und in gesicherten Versionen kann der Inhalt noch stehen.</p>

<h3>Beim Weitergeben: Das steht in der Datei</h3>
<p>Damit sich Dateien zusammenführen lassen, merkt sich die Studio-Datei auch, was vorher dastand. Für die Weitergabe gibt es deshalb die bereinigte Kopie.</p>
<div class="tab"><table><thead><tr><th>Datei</th><th>Entferntes, zweite Fassungen, frühere Werte</th><th>Notizen, Storyline, eigene Bausteine, Versionen</th></tr></thead><tbody>
<tr><td><b>Studio-Datei</b> („Speichern“, „Speichern unter …“)</td><td>enthalten</td><td>enthalten</td></tr>
<tr><td><b>Bereinigte Kopie</b> („Bereinigte Kopie speichern …“)</td><td>nicht enthalten</td><td>nach Wahl; voreingestellt ist weglassen</td></tr>
<tr><td><b>Empfängerfassung</b> (interaktives HTML)</td><td>nicht enthalten</td><td>nicht enthalten</td></tr>
</tbody></table></div>
<ul>
<li>Nach dem Speichern sagt das Studio, wenn die Datei noch offene Fassungen oder Entferntes enthält, und bietet die bereinigte Kopie an.</li>
<li>Bearbeitet jemand die bereinigte Kopie, arbeiten Sie sie später ein. Speichern Sie dafür auch Ihre eigene Datei, nachdem Sie die Kopie erstellt haben.</li>
<li>„Als eigene Präsentation speichern …“ macht aus einer Vorlage etwas Eigenes. Diese Datei wird mit der ursprünglichen nicht mehr zusammengeführt.</li>
</ul>
''')
