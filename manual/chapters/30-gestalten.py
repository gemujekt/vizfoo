# Teil C des Benutzerhandbuchs: sprache, gestaltung, pruefung, praesentieren, projekt
# erwartet: kap(), bild(), zwei()

# ------------------------------------------------------------------ sprache
kap('sprache', 'Oberfläche und Grafiken sprechen Deutsch oder Englisch, auf Wunsch auch getrennt', bild('50-sprache-menu', 'Sprachmenü in der Kopfleiste geöffnet', cap='Das Sprachmenü: oben die Sprache der Oberfläche, unten die Sprache der Grafiken') + '''
<p>Das Studio ist vollständig zweisprachig. Es unterscheidet zwei Ebenen, die meist gleich eingestellt sind, sich aber getrennt wählen lassen:</p>
<div class="tab"><table><thead><tr><th>Ebene</th><th>Was dazugehört</th><th>Wo sie gespeichert ist</th></tr></thead><tbody>
<tr><td><b>Sprache der Oberfläche</b></td><td>Menüs, Dialoge, Knöpfe, Meldungen, Prüfbefunde, Kurzanleitung, Namen und Feldbezeichnungen der Module.</td><td>Im Browser. Das Studio öffnet beim nächsten Mal wieder in dieser Sprache. Beim allerersten Start gilt die Sprache des Browsers (Deutsch oder sonst Englisch), sofern Ihre Edition keine Sprache vorgibt.</td></tr>
<tr><td><b>Sprache der Grafiken</b></td><td>Beispielinhalte, von der Grafik erzeugte Beschriftungen (etwa Achsen, Legenden, „Quelle:“), Schrittnamen, Zahlen- und Einheitenformat, Schreibregeln der Prüfung, Aufträge an p&amp;c, Tabellenköpfe in Exporten.</td><td>Im Projekt, also in der gespeicherten Datei.</td></tr>
</tbody></table></div>
''' + bild('51-englisch', 'Das Studio mit englischer Oberfläche', cap='Dasselbe Projekt mit englischer Oberfläche und englischen Grafiken') + '''
<h3>Sprache umstellen</h3>
<p>Der Sprachknopf rechts in der Kopfleiste zeigt das Kürzel der Oberflächensprache („DE“ oder „EN“). Ein Klick öffnet das Menü mit zwei Abschnitten:</p>
<ul>
<li><b>„Sprache der Oberfläche“:</b> „Deutsch“ oder „English“. Diese Wahl stellt Oberfläche <i>und</i> Grafiken gemeinsam um. Die Einträge stehen immer in ihrer eigenen Sprache, damit Sie sie auch in einer fremden Oberfläche finden.</li>
<li><b>„Sprache der Grafiken“:</b> stellt nur die Grafiken um. Der Zusatz nennt das Zahlenformat: „Zahlen wie 1.234,5; Beschriftungen und Beispiele auf Deutsch“ oder „Zahlen wie 1,234.5; Beschriftungen und Beispiele auf Englisch“.</li>
</ul>
<p>Die aktuelle Wahl ist jeweils abgehakt. Die Sprache der Grafiken lässt sich auch in den <a href="#projekt">Projekt-Einstellungen</a> im Feld „Sprache der Grafiken“ wählen.</p>
<div class="box"><b>Englische Oberfläche, deutsche Grafiken:</b> Wählen Sie zuerst oben „English“ (beides wird englisch) und dann unten unter „Sprache der Grafiken“ den Eintrag „Deutsch“. Umgekehrt geht es ebenso.</div>
<h3>Was beim Umstellen der Grafiksprache passiert</h3>
<ul>
<li><b>Beispiel- und Vorgabetexte werden übersetzt.</b> Übersetzt werden nur Texte, die das Studio selbst angelegt hat und die noch wörtlich so dastehen: Beispielinhalte und Vorgaben der Module, die Texte des Beispielprojekts, Standardschritte wie „Ausgangslage“ und „Gesamtbild“, Platzhalter wie „Text“ und „Hinweis“ sowie Einheiten wie „Mio. Euro“ oder „Prozentpunkte“. Das gilt für alle Grafiken, den Projekttitel und Ihre eigenen Bausteine.</li>
<li><b>Eigene Texte bleiben.</b> Was Sie selbst formuliert haben, ändert das Studio nicht, auch wenn der Text nur aus einem Wort besteht, das im Wörterbuch des Studios steht, etwa ein Untertitel „Ziel“.</li>
<li><b>Zahlen und Einheiten folgen der Sprache.</b> Zahlen aus der Datentabelle und von der Grafik erzeugte Werte erscheinen sofort im neuen Format. Zahlen, die Sie in einen Text geschrieben haben, bleiben, wie sie sind; die <a href="#pruefung">Prüfung</a> weist auf ein unpassendes Format hin und korrigiert es auf Wunsch.</li>
<li><b>Alternativtexte:</b> Ein Alternativtext, der noch genau dem automatisch erzeugten Text entspricht, wird in der neuen Sprache neu erzeugt. Eigene Alternativtexte bleiben.</li>
<li><b>Exakte Rückkehr.</b> Das Studio merkt sich im Projekt jede Übersetzung. Wechseln Sie zurück, steht jeder übersetzte Text wieder genau so da wie vorher, auch wenn ein englischer Begriff mehrere deutsche Entsprechungen hätte.</li>
<li><b>Ein Rückgängig-Schritt.</b> Der ganze Wechsel ist ein Schritt. Die Meldung nach dem Wechsel bietet „Rückgängig“ an, ebenso <kbd>Strg</kbd>+<kbd>Z</kbd>. Haben Sie über den oberen Abschnitt beides umgestellt, kehrt dabei auch die Oberfläche in ihre vorige Sprache zurück.</li>
</ul>
''' + zwei(bild('52-sprache-de', 'Grafik mit deutschen Beschriftungen', breite=600, cap='Sprache der Grafiken Deutsch'), bild('53-sprache-en', 'Dieselbe Grafik mit englischen Beschriftungen', breite=600, cap='Dieselbe Grafik in Englisch')) + '''
<h3>Zahlen und Einheiten je Sprache</h3>
<div class="tab"><table><thead><tr><th>Wert</th><th>Deutsch</th><th>Englisch</th></tr></thead><tbody>
<tr><td>Dezimalzahl mit Tausendertrennung</td><td>1.234,5</td><td>1,234.5</td></tr>
<tr><td>Prozent</td><td>12,5 % (mit Leerzeichen)</td><td>12.5% (ohne Leerzeichen)</td></tr>
<tr><td>Betrag in Millionen</td><td>18,6 Mio. Euro</td><td>EUR 18.6m</td></tr>
<tr><td>Negativer Betrag</td><td>−0,8 Mio. Euro</td><td>−EUR 0.8m</td></tr>
<tr><td>Betrag ohne Größenordnung</td><td>1.450 EUR</td><td>EUR 1,450</td></tr>
<tr><td>Größenordnungen</td><td>Tsd., Mio., Mrd.</td><td>k, m, bn</td></tr>
<tr><td>Unterschied zweier Prozentwerte</td><td>Prozentpunkte (Pkt.)</td><td>percentage points (pp)</td></tr>
<tr><td>Datum in Beispieltexten</td><td>30.11.2026</td><td>11/30/2026</td></tr>
</tbody></table></div>
<p>Im Englischen stehen Währungen vor der Zahl, Größenordnungen direkt dahinter. Das Minuszeichen steht vor der Währung. Die Einheit tragen Sie im Modul ein (etwa im Feld „Einheit“). Gängige Einheiten wie „Mio. Euro“, „Tsd. Euro“, „Mrd. Euro“, „Pkt.“ oder „Prozentpunkte“ übersetzt das Studio beim Sprachwechsel mit („Mio. Euro“ wird „EUR m“), andere Einheiten bleiben, wie Sie sie geschrieben haben.</p>
<h3>Prüfung, p&amp;c und Exporte</h3>
<ul>
<li>Die <a href="#pruefung">Prüfung</a> wendet die Schreibregeln der Grafiksprache an: für englische Grafiken etwa „12.5%“, englische Anführungszeichen “ ” und Satzschreibung im Titel. Die Befunde erscheinen in der Sprache der Oberfläche.</li>
<li>Anweisung, Wissensdatei und Aufträge für <a href="#pc">p&amp;c</a> folgen der Sprache der Grafiken. Antwortet der Assistent in einer anderen Sprache, weist der Übernahmebericht darauf hin.</li>
<li>Exporte übernehmen die Sprache der Grafiken, einschließlich Zahlenformat und Tabellenköpfen.</li>
<li>Neue Grafiken aus der Modulbibliothek erhalten Beispielinhalte in der Sprache der Grafiken. Grafiken, die Sie aus einer JSON-Datei oder einer anderen Studio-Datei ergänzen, bringt das Studio in die Sprache des Projekts.</li>
</ul>
<h3>Empfängerfassung</h3>
<p>Die <a href="#empfaenger">Empfängerfassung</a> öffnet immer in der Sprache des Projekts, unabhängig davon, was der Browser des Empfängers gemerkt hat. Empfänger können über den Sprachknopf die Oberfläche umstellen; die Wahl gilt nur bis zum Schließen. Die Sprache der Grafiken können sie nur ändern, wenn Sie die Bearbeitung freigegeben haben und „Bearbeiten“ eingeschaltet ist.</p>
<h3>Welche Sprache beim Öffnen gilt</h3>
<ol>
<li>Haben Sie im Browser schon einmal eine Oberflächensprache gewählt, öffnet das Studio in dieser Sprache.</li>
<li>Sonst folgt die Oberfläche der Sprache des gespeicherten Projekts, ohne sich das zu merken.</li>
<li>Ein neues Studio ohne gespeichertes Projekt beginnt auf Deutsch; das Beispielprojekt entsteht in der Sprache der Oberfläche.</li>
</ol>
''')

# ------------------------------------------------------------------ gestaltung
kap('gestaltung', 'Das Design bestimmt Farben und Schrift aller Grafiken; eigene Designs entstehen aus Ihren Markenfarben', bild('40-gestaltung-menu', 'Auswahl des Designs geöffnet', cap='Der Designknopf in der Kopfleiste öffnet Standarddesigns, eigene Designs und den Design-Editor') + '''
<p>Das Design gilt für das ganze Projekt: Ein Wechsel färbt alle Grafiken auf einmal um, ohne Inhalte zu verändern. Farben für Reihen, Flächen, Ampeln und Hervorhebungen kommen immer aus dem Design. Mitgeliefert sind §GESTALTUNGEN§; neue Projekte beginnen mit „§STD§“.</p>
<h3>Design wählen</h3>
<ul>
<li>Der <b>Designknopf</b> in der Kopfleiste zeigt einen Farbstreifen und den Namen des aktuellen Designs. Ein Klick öffnet das Menü mit den Abschnitten „Standarddesigns“ und „Eigene Designs“. Dunkle Designs tragen den Zusatz „dunkel“, sofern ihr Name ihn nicht schon enthält.</li>
<li>Alternativ wählen Sie das Design in den <a href="#projekt">Projekt-Einstellungen</a> im Feld „Design“.</li>
<li>Der Wechsel ist ein Rückgängig-Schritt.</li>
</ul>
''' + bild('42-dunkel', 'Grafik in dunklem Design', cap='Dieselbe Grafik im Design „§DUNKEL§“') + '''
<p>Dunkle Designs wie „§DUNKEL§“ eignen sich für Bühne, Bildschirm und Video. Für gedruckte Unterlagen und PDF sind helle Designs besser lesbar.</p>
<h3>Eigenes Design anlegen</h3>
''' + bild('41-design-editor', 'Dialog Eigenes Design mit Vorschau', cap='Der Design-Editor: links die Eingaben, rechts Vorschau mit der aktuellen Grafik, Paletten und Prüfung') + '''
<p>Im Menü des Designknopfs öffnet „Eigenes Design erstellen …“ den Editor. „Aktuelles Design als Vorlage nutzen …“ übernimmt die Farben eines Standarddesigns als Ausgangspunkt (Name „… angepasst“); bei einem eigenen Design heißt der Eintrag „Aktuelles Design bearbeiten …“. Der Stift neben einem eigenen Design öffnet es ebenfalls zum Bearbeiten.</p>
<div class="tab"><table><thead><tr><th>Eingabe</th><th>Wirkung</th></tr></thead><tbody>
<tr><td><b>Name</b></td><td>Erscheint im Designknopf und in der Auswahl, höchstens 60 Zeichen.</td></tr>
<tr><td><b>Markenfarben</b></td><td>Bis zu acht Farben über Farbwähler oder Farbcode (auch dreistellig, etwa #07C). Die erste ist die <b>Leitfarbe</b> für Titel und Hervorhebungen, die zweite der <b>Akzent</b>. In dieser Reihenfolge färben die Farben auch Säulen, Linien und Anteile. Der Pfeil („Nach vorn“) rückt eine Farbe eine Stelle nach vorn, das Kreuz („Entfernen“) nimmt sie heraus.</td></tr>
<tr><td><b>Hintergrund</b></td><td>„Hell“ oder „Dunkel“.</td></tr>
<tr><td><b>Grautöne</b></td><td>„Kühl“, „Neutral“ oder „Warm“ für Linien, Flächen und gedämpften Text.</td></tr>
<tr><td><b>Schrift</b></td><td>„Eingebettet, auch im PDF“ (die Schriften des Studios), „Auf dem Gerät installiert“ (übliche Systemschriften) oder „Andere Schrift …“ mit dem Namen, wie PowerPoint ihn kennt. Für nicht eingebettete Schriften nutzt das PDF ersatzweise Helvetica oder Times; ist die Schrift auf Ihrem Gerät nicht installiert, zeigt die Vorschau eine Ersatzschrift.</td></tr>
<tr><td><b>Feinschliff</b></td><td>„Signalfarben für Status und Ampel“ (Positiv, Warnung, Negativ; „Standard“ setzt zurück), bei dunklem Hintergrund die „Hintergrundfarbe“ (sonst automatisch aus der Leitfarbe) und der Schalter „Markenfarben exakt verwenden, auch wenn Texte oder Linien dadurch schwer lesbar werden“.</td></tr>
</tbody></table></div>
<h3>Farben übernehmen statt abtippen</h3>
<p>Die Leiste „Übernehmen aus“ oben im Editor liest Farben aus vorhandenen Unterlagen. Sie können eine Datei auch einfach auf den Dialog ziehen.</p>
<div class="tab"><table><thead><tr><th>Knopf</th><th>Was übernommen wird</th></tr></thead><tbody>
<tr><td><b>„PowerPoint-Vorlage“</b></td><td>Aus .potx, .pptx, .ppsx oder .thmx: die Akzentfarben 1 bis 6 des Farbschemas, eine farbige zweite Dunkelfarbe, die Schrift des Masters und der Name des Farbschemas. Ist der Folienhintergrund dunkel, wird das Design dunkel.</td></tr>
<tr><td><b>„Logo oder Bild“</b></td><td>Bis zu sechs auffällige Farben, gewichtet nach Fläche und Sättigung. Weiß, Schwarz und Grau zählen kaum.</td></tr>
<tr><td><b>„Farbcodes einfügen“</b></td><td>Text aus Styleguide, Website oder E-Mail. Erkannt werden #RGB, #RRGGBB, rgb(…), hsl(…), „RGB 0/69/125“, „R 0 G 69 B 125“ und „HEX 00457D“. Weiß und Schwarz werden übergangen. Das Feld zeigt vor dem Übernehmen, wie viele Farben es erkannt hat.</td></tr>
<tr><td><b>„Designdatei“</b></td><td>Eine Designdatei des Studios (<code>.vizfoo-design.json</code>), eine Gestaltungsdatei oder eine Text-, CSS- oder Palettendatei mit Farbcodes (.json, .txt, .css, .scss, .gpl, höchstens 5 MB).</td></tr>
</tbody></table></div>
<p>Nach dem Übernehmen nennt eine Meldung, was gelesen wurde, zum Beispiel „4 Farben und die Schrift Aptos“. Prüfen Sie Reihenfolge und Vorschau; „Rückgängig“ in der Meldung stellt den Stand davor wieder her. „Design importieren …“ im Menü des Designknopfs öffnet den Editor direkt mit einer gewählten Datei.</p>
<h3>Was das Studio ergänzt und prüft</h3>
<ul>
<li><b>Fehlende Farben:</b> Aus wenigen Markenfarben entsteht ein vollständiges Design mit mindestens sechs unterscheidbaren Datenreihen, Abstufungen, Abweichungsskala, Ampelfarben, Grautönen und Flächen. Die Paletten „Datenreihen“, „Abstufung“, „Abweichung“ und „Ampel“ zeigen das Ergebnis.</li>
<li><b>Lesbarkeit:</b> Ist eine Markenfarbe für Text oder Linien zu hell (oder auf dunklem Grund zu dunkel), verschiebt das Studio nur ihre Helligkeit; der Farbton bleibt. Jede Anpassung steht mit altem und neuem Farbcode in der Liste „Prüfung“, „Original verwenden“ nimmt sie zurück.</li>
<li><b>Prüfung:</b> Texte mindestens 4,5 : 1 auf Hintergrund und Flächen, lesbare Schrift auf der Leitfarbe, Datenreihen mindestens 3 : 1 zum Hintergrund, die ersten sechs Reihen gut unterscheidbar, die ersten vier auch bei Rot-Grün-Sehschwäche. Warnungen nennen den Grund; bei exakt verwendeten Farben bietet „Automatisch anpassen“ den Ausgleich an.</li>
<li><b>Vorschau:</b> die aktuelle Grafik und drei Beispielmodule. Die Auswahl „Sehweise“ simuliert „Rot-Grün-Sehschwäche“, „Rot-Sehschwäche“, „Blau-Gelb-Sehschwäche“ und „Graustufen“.</li>
</ul>
<p>„Design anwenden“ (beim Bearbeiten „Änderungen anwenden“) setzt das Design für das Projekt; das ist ein Rückgängig-Schritt. „Abbrechen“ verwirft die Eingaben.</p>
<h3>Wo eigene Designs gespeichert sind</h3>
<ul>
<li><b>Im Projekt:</b> Das Design reist mit der gespeicherten Datei, mit Versionen und mit HTML-Exporten; Empfänger sehen dieselben Farben. Beim PowerPoint-Export landen die Farben im Farbschema der Präsentation. Ein JSON-Export einzelner Grafiken nimmt das verwendete eigene Design mit.</li>
<li><b>Unter „Meine Designs“ im Browser:</b> Zusätzlich merkt sich der Browser das Design, damit es in neuen Projekten unter „Eigene Designs“ bereitsteht. Erlaubt der Browser das nicht, bleibt das Design nur im Projekt; die Meldung sagt das.</li>
<li><b>Als Designdatei:</b> „Als Datei“ im Editor speichert eine <code>.vizfoo-design.json</code> zum Weitergeben. Andere übernehmen sie mit „Designdatei“ oder „Design importieren …“.</li>
<li><b>Löschen:</b> „Löschen“ im Editor entfernt das Design aus „Meine Designs“ und aus dem Projekt. Grafiken mit diesem Design erhalten wieder „§STD§“. Die Meldung danach bietet „Rückgängig“ an.</li>
</ul>
<h3>Freizuhaltende Flächen</h3>
<p>Schreibt eine fremde Vorlage in Bereiche der Folie, etwa Logo, Fußzeile oder Seitenzahl, oder müssen Bereiche frei bleiben, legen Sie diese einmal am Design fest: Menü des Designs, „Freizuhaltende Flächen …“. Möglich sind Randstreifen oben, unten, links und rechts, Rechtecke in den Ecken sowie Angaben, die die Vorlage selbst schreibt (Quelle, Kennzeichnung, Klassifizierung). Die Werte sind Pixel einer Folie mit 1920 × 1080 Pixeln; in PowerPoint entspricht 1 cm rund 57 Pixeln.</p>
<p>Titel, Grafik, die Felder einer Folie aus mehreren Teilen und die Fußzeile nutzen danach nur die übrige Fläche. In der Bearbeitung erscheinen die Flächen gestrichelt, in allen Exporten bleiben sie leer. Die Angabe liegt im Projekt und gilt für alle Grafiken mit diesem Design. Eine einzelne Folie weicht im Reiter „Grafik“ unter „Freizuhaltende Flächen“ ab: wie im Design, keine oder eigene, etwa für eine Titelfolie mit großem Logo. Die Prüfung meldet Elemente, die in eine freizuhaltende Fläche ragen.</p>
''')

# ------------------------------------------------------------------ pruefung
kap('pruefung', 'Die Prüfung findet Regelverstöße, bevor andere sie sehen', zwei(bild('43-pruefung', 'Reiter Prüfung mit Befunden', breite=404, cap='Reiter „Prüfung“ mit Befunden und dem Knopf „An p&amp;c“', klasse='schmal'), '''<div>
<p>Die Prüfung läuft im Hintergrund über alle Grafiken des Projekts, kurz nach jeder Änderung. Der Knopf „Prüfung“ in der Kopfleiste zeigt die Zahl der <b>Fehler und Warnungen</b>; Hinweise zählt er nicht mit. Die Zahl ist rot hinterlegt, sobald ein Fehler vorliegt, bei Warnungen gelb. Ein Klick öffnet den Reiter „Prüfung“ rechts.</p>
<p>Oben steht die Summe, etwa „15 Befunde in 8 Grafiken“. Eine Zeile darunter nennt alle Prüfungen, von Geviertstrichen und Versalien bis zu schrägen Verbindern und schrägen Zusatzlinien; bei englischen Grafiken sagt sie, dass nach englischen Schreibregeln geprüft wird. Darunter folgen die Befunde nach Stufe geordnet und nach Grafik gruppiert. Unter jedem Befund nennt eine Zeile die Stelle, etwa „Aussage-Titel“, „Daten, Zeile 3, Spalte 2“ oder „Schritt 2, Bildunterschrift“.</p>
<ul>
<li><b>„Anzeigen“</b> wechselt zur Grafik und markiert das betroffene Element oder öffnet den passenden Reiter („Inhalt“, „Daten“, „Schritte“ oder „Grafik“).</li>
<li><b>„Korrigieren“</b> behebt einfache Fälle sofort. Gibt es mehrere korrigierbare Befunde, korrigiert „Alle … korrigieren“ oben alle auf einmal. Beides ist ein Rückgängig-Schritt.</li>
<li><b>„An p&amp;c“</b> neben dem Grafiktitel kopiert die Befunde dieser Grafik zusammen mit ihrem Inhalt als Auftrag in die Zwischenablage. Der Auftrag steht in der Sprache der Grafiken. Die Antwort übernehmen Sie wie gewohnt (<a href="#pc">p&amp;c</a>).</li>
</ul>
</div>''') + '''
<h3>Die Regeln</h3>
<p>Geprüft werden Titel, Untertitel, Quelle, Fußnote, alle Textfelder des Moduls, Textzellen der Datentabelle, Schritttitel, Bildunterschriften und Zusatzelemente. Die Schreibregeln richten sich nach der <a href="#sprache">Sprache der Grafiken</a>.</p>
<div class="tab"><table><thead><tr><th>Regel</th><th>Stufe</th><th>„Korrigieren“</th><th>Bei englischen Grafiken</th></tr></thead><tbody>
<tr><td>Text passt nicht in sein Feld</td><td><span class="chip fehler">Fehler</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Schräger Verbinder (nur gerade oder rechtwinklige Linien). Ausgenommen sind Module, deren schräge Linien zur Darstellung gehören: Donut, Kreislauf, Radialbaum, Bilanzstruktur, Fischgräte, Wardley-Karte und Risikowanderung.</td><td><span class="chip fehler">Fehler</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Schräge Zusatzlinie oder schräger Zusatzpfeil (Linie und Pfeil aus der Einfügen-Leiste)</td><td><span class="chip warnung">Warnung</span></td><td>ja: richtet sie nach der längeren Seite waagerecht oder senkrecht aus</td><td>gleich</td></tr>
<tr><td>Geviertstrich (—) im Text</td><td><span class="chip fehler">Fehler</span></td><td>ja: in Sätzen Komma, in kurzen Texten Mitteltrennpunkt; ein allein stehender Strich wird „entfällt“</td><td>allein stehender Strich wird „n/a“</td></tr>
<tr><td>Kein Aussage-Titel</td><td><span class="chip fehler">Fehler</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Aufbau der Grafik fehlgeschlagen</td><td><span class="chip fehler">Fehler</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Titel wirkt wie eine Themenüberschrift (weniger als fünf Wörter)</td><td><span class="chip warnung">Warnung</span></td><td>nein</td><td>kein Befund, wenn der Titel ein Verb enthält („Costs fall“)</td></tr>
<tr><td>Datendiagramm ohne Quelle oder Kennzeichnung</td><td><span class="chip warnung">Warnung</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Versalschreibung: Wort ab vier Großbuchstaben, das keine bekannte Abkürzung ist</td><td><span class="chip warnung">Warnung</span></td><td>nein</td><td>zusätzlich erlaubt sind Finanzabkürzungen wie EBITDA, CAGR, CAPEX, IFRS</td></tr>
<tr><td>Prozentzeichen ohne Leerzeichen („12%“)</td><td><span class="chip warnung">Warnung</span></td><td>ja</td><td>umgekehrt: Leerzeichen vor dem Prozentzeichen („12 %“) ist der Befund</td></tr>
<tr><td>Englisches Zahlenformat vermutet („3.5 %“, „1,234.5“)</td><td><span class="chip warnung">Warnung</span></td><td>nein</td><td>umgekehrt: deutsches Zahlenformat vermutet („3,5 %“, „1.234,5“, „3 Mio.“); korrigierbar, wo es eindeutig ist</td></tr>
<tr><td>Deutsche Anführungszeichen „…“ im englischen Text</td><td><span class="chip warnung">Warnung</span></td><td>ja</td><td>nur bei englischen Grafiken</td></tr>
<tr><td>Beispieltext der Vorlage steht noch in der Grafik</td><td><span class="chip warnung">Warnung</span>, <span class="chip hinweis">Hinweis</span> bei Kennzeichnung „Beispielwerte“</td><td>nein</td><td>gleich</td></tr>
<tr><td>Meldungen des Moduls, etwa eine hervorgehobene Kategorie, die in den Daten nicht vorkommt (die Hervorhebung wird ignoriert)</td><td><span class="chip warnung">Warnung</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Verbindung verweist auf eine Kennung, die es nicht gibt (die Verbindung wird nicht gezeichnet)</td><td><span class="chip warnung">Warnung</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Kachel im Lagebild zeigt auf keine Grafik im Projekt</td><td><span class="chip warnung">Warnung</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Kontrast unter 4,5 : 1 (Text auf Fläche)</td><td><span class="chip warnung">Warnung</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Texte kleiner als 10 pt (20 px bei 1920 Breite)</td><td><span class="chip warnung">Warnung</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Bindestrich als Minuszeichen („-3“ statt „−3“)</td><td><span class="chip hinweis">Hinweis</span></td><td>ja</td><td>gleich</td></tr>
<tr><td>Freistehender Bindestrich als Gedankenstrich („A - B“)</td><td><span class="chip hinweis">Hinweis</span></td><td>ja: Komma</td><td>gleich</td></tr>
<tr><td>Schritte ohne Bildunterschrift</td><td><span class="chip hinweis">Hinweis</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Mehr als 14 Schritte in einer Grafik</td><td><span class="chip hinweis">Hinweis</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Kein eigener Alternativtext</td><td><span class="chip hinweis">Hinweis</span></td><td>ja: übernimmt den automatischen Text als eigenen</td><td>gleich</td></tr>
<tr><td>Beschriftungen in Lagebild-Kacheln verkleinert oder gekürzt</td><td><span class="chip hinweis">Hinweis</span></td><td>nein</td><td>gleich</td></tr>
<tr><td>Jedes Wort im Titel oder Untertitel beginnt groß (Title Case)</td><td><span class="chip hinweis">Hinweis</span></td><td>nein</td><td>nur bei englischen Grafiken</td></tr>
<tr><td>Titel länger als 110 Zeichen</td><td><span class="chip hinweis">Hinweis</span></td><td>nein</td><td>nur bei englischen Grafiken</td></tr>
<tr><td>Bildunterschrift länger als 200 Zeichen (im Video höchstens drei Zeilen)</td><td><span class="chip hinweis">Hinweis</span></td><td>nein</td><td>nur bei englischen Grafiken</td></tr>
</tbody></table></div>
<p>Die Regeln zum Titel gelten, wenn die Grafik im Reiter „Grafik“ den Rahmen „Mit Titel, Untertitel und Quelle“ hat; Lagebilder sind ausgenommen. Die Kennzeichnung („Beispielwerte“, „Annahme“, „Vorschlag“, „Eigene Einordnung“) wählen Sie im Reiter „Inhalt“.</p>
<h3>Eigene Abkürzungen</h3>
<p>Die Regel zur Versalschreibung kennt bereits viele Fachabkürzungen (etwa DSGVO, CISO, OWASP, SIEM). Weitere tragen Sie in den <a href="#projekt">Projekt-Einstellungen</a> unter „Zusätzliche Abkürzungen für die Prüfung“ ein, getrennt durch Leerzeichen oder Komma, zum Beispiel „MINT UNESCO“. Sie gelten nur für dieses Projekt. Der Hilfetext unter dem Feld erinnert an die Regel: Die Prüfung meldet Wörter ab vier Großbuchstaben als Versalschreibung; Wörter mit bis zu drei Großbuchstaben meldet sie nie.</p>
''')

# ------------------------------------------------------------------ praesentieren
kap('praesentieren', 'Präsentation und Lesefassung zeigen Ihre Grafiken ohne Bearbeitungsoberfläche', bild('44-praesentation', 'Präsentationsmodus', cap='Präsentationsmodus mit Steuerleiste unten') + '''
<h3>Präsentieren</h3>
<p>„Präsentieren“ in der Kopfleiste oder <kbd>F5</kbd> startet die Präsentation mit der aktuell gewählten Grafik. Im Studio wechselt der Browser dabei in den Vollbildmodus. Jeder Klick und jede Taste geht einen Schritt weiter; am Ende einer Grafik folgt die nächste, vom ersten Schritt zurück kommen Sie zum Ende der vorigen Grafik.</p>
<div class="tab"><table><thead><tr><th>Bedienung</th><th>Wirkung</th></tr></thead><tbody>
<tr><td><kbd>→</kbd>, <kbd>Bild ab</kbd>, <kbd>Leertaste</kbd>, <kbd>Enter</kbd> oder Klick neben die Grafik</td><td>nächster Schritt</td></tr>
<tr><td><kbd>←</kbd>, <kbd>Bild auf</kbd>, <kbd>Rücktaste</kbd></td><td>voriger Schritt</td></tr>
<tr><td><kbd>Pos1</kbd>, <kbd>Ende</kbd></td><td>erste Grafik, Ende der letzten Grafik</td></tr>
<tr><td><kbd>P</kbd></td><td>Abspielen und Pause</td></tr>
<tr><td><kbd>Esc</kbd></td><td>Präsentation beenden</td></tr>
</tbody></table></div>
<p>Klicks auf die Grafik selbst bleiben für Hinweise, Legende und Interaktion frei. Die Steuerleiste unten enthält:</p>
<ul>
<li>„Zurück“, „Abspielen“ (während der Wiedergabe „Pause“) und „Weiter“;</li>
<li>den Zähler für Grafik und Schritt, etwa „4 / 10 · Schritt 2 / 7“;</li>
<li>den Schalter <b>„Untertitel“</b>: Er blendet die Bildunterschrift des aktuellen Schritts unter der Grafik ein und ist zu Beginn eingeschaltet;</li>
<li><b>„Vollbild“</b> schaltet den Vollbildmodus ein und aus;</li>
<li>„Beenden“ kehrt ins Studio zurück.</li>
</ul>
<h3>Lesefassung zum Scrollen</h3>
''' + bild('45-lesefassung', 'Lesefassung', cap='Lesefassung: links Schritte und Bildunterschriften, rechts die Grafik, die beim Scrollen mitläuft') + '''
<p>„Lesefassung“ rechts in der Leiste über der Bühne zeigt alle Grafiken des Projekts untereinander. Links stehen Titel, Untertitel, Schritte und Bildunterschriften; rechts bleibt die Grafik stehen und springt beim Scrollen zu dem Schritt, der gerade in der Mitte des Fensters steht. „Schließen“ oder <kbd>Esc</kbd> beendet die Lesefassung.</p>
<p>Die Lesefassung eignet sich für Empfänger, die lieber lesen als klicken, und wirkt am besten, wenn jeder Schritt eine Bildunterschrift hat; die <a href="#pruefung">Prüfung</a> meldet fehlende. Damit Empfänger einen HTML-Export direkt als Lesefassung öffnen, wählen Sie im Export unter „Start“ die Option „Lesefassung mit Scroll-Steuerung“ (<a href="#export">Exporte</a>).</p>
''')

# ------------------------------------------------------------------ projekt
kap('projekt', 'Einstellungen, Versionen und Speichern sichern Ihre Arbeit', bild('56-mehr-menu', 'Menü Weitere Funktionen', cap='Das Menü „Weitere Funktionen“ rechts oben') + '''
<p>Das Symbol mit den drei Punkten ganz rechts in der Kopfleiste öffnet das Menü „Weitere Funktionen“.</p>
<div class="tab"><table><thead><tr><th>Eintrag</th><th>Wirkung</th></tr></thead><tbody>
<tr><td><b>„Projektvorlagen …“</b></td><td>Zusammengehörige Grafiken aus einer oder mehreren Vorlagen anlegen, als neues Projekt oder zusätzlich (<a href="#anlegen">Grafiken anlegen</a>).</td></tr>
<tr><td><b>„Mehrere Grafiken ändern …“</b></td><td>Quelle, Format, Animation sowie Suchen und Ersetzen für mehrere Grafiken in einem Schritt (<a href="#liste">Grafikliste</a>).</td></tr>
<tr><td><b>„Projekt-Einstellungen“</b></td><td>Titel, Klassifizierung, Design, Sprache der Grafiken und Abkürzungen (siehe unten).</td></tr>
<tr><td><b>„Versionen“</b></td><td>Benannte Stände sichern, vergleichen und wiederherstellen (siehe unten).</td></tr>
<tr><td><b>„Projekt als JSON exportieren“</b></td><td>Das ganze Projekt als JSON-Datei, zum Weitergeben, Archivieren oder als Grundlage für p&amp;c.</td></tr>
<tr><td><b>„Projekt oder Grafik aus JSON laden“</b></td><td>Liest eine JSON-Datei. Bei einem Projekt fragt der Dialog „Projekt laden“: „Grafiken ergänzen“ hängt die Grafiken an, „Projekt ersetzen“ tauscht Projekt und Grafiken aus; gesicherte Versionen bleiben. Eine JSON-Datei, die kein Projekt ist, öffnet das Studio als Antwort im <a href="#pc">p&amp;c</a>-Dialog.</td></tr>
<tr><td><b>„Aus anderer Studio-Datei übernehmen“</b></td><td>Liest das Projekt aus einer anderen §NAME§-Datei, auch aus einer älteren Version oder einem Empfänger-Export (siehe unten).</td></tr>
<tr><td><b>„Fassung einarbeiten …“</b></td><td>Führt eine zweite Datei derselben Präsentation mit der geöffneten zusammen (<a href="#gemeinsam">Gemeinsam arbeiten</a>).</td></tr>
<tr><td><b>„Speichern unter …“</b></td><td>Legt eine neue Datei derselben Präsentation an (<kbd>Strg</kbd>+<kbd>Umschalt</kbd>+<kbd>S</kbd>). Beide lassen sich später wieder zusammenführen.</td></tr>
<tr><td><b>„Als eigene Präsentation speichern …“</b></td><td>Macht aus einer Vorlage etwas Eigenes, das nicht mehr mit ihr zusammengeführt wird.</td></tr>
<tr><td><b>„Bereinigte Kopie speichern …“</b></td><td>Kopie zum Weitergeben ohne Entferntes und frühere Werte (<a href="#gemeinsam">Gemeinsam arbeiten</a>).</td></tr>
<tr><td><b>„Automatische Sicherung ausschalten“</b></td><td>Beendet die Sicherung in diesem Browser und löscht vorhandene Sicherungen. Danach heißt der Eintrag „Automatische Sicherung einschalten“.</td></tr>
<tr><td><b>„Musterkatalog anlegen“</b></td><td>Hängt alle Module mit Beispielinhalt an das Projekt an (291 Grafiken, alle Module außer dem Lagebild). Mit „Rückgängig“ zurückzunehmen.</td></tr>
<tr><td><b>„Kurzanleitung“</b></td><td>Arbeitsweise und Tastenkürzel im Überblick (<a href="#tasten">Tastenkürzel</a>).</td></tr>
<tr><td><b>„Storyline …“</b></td><td>Plan des Foliensatzes: Kernbotschaft, Zielgruppe und je Folie eine Aussage mit Rolle, Beleg und Darstellung; der Stand zeigt, welche Folien schon umgesetzt sind (siehe unten).</td></tr>
<tr><td><b>„KI-Anbindung …“</b></td><td>Mit der eigenen KI-Anwendung arbeiten: Einrichtung des lokalen MCP-Servers, Zugang für Browser-Agenten und Aufruf eines Werkzeugs als Text.</td></tr>
</tbody></table></div>
<h3>Storyline</h3>
''' + bild('57-storyline', 'Dialog Storyline', breite=900, cap='Dialog „Storyline“: Kernbotschaft, Aussage je Folie und Stand der Umsetzung') + '''
<p>Die Storyline ist der Plan des Foliensatzes. Eine KI-Anwendung legt sie über die KI-Anbindung an und setzt sie Folie für Folie um; im Dialog sehen und ändern Sie den Plan. „Aus den Titeln der Grafiken anlegen“ erzeugt ihn aus dem vorhandenen Projekt. Hintereinander gelesen sollen die Titel die ganze Geschichte erzählen; die Liste „Titel der Grafiken in ihrer Reihenfolge“ zeigt das auf einen Blick.</p>
<h3>Projekt-Einstellungen</h3>
''' + bild('54-einstellungen', 'Dialog Projekt-Einstellungen', breite=700, cap='Dialog „Projekt-Einstellungen“') + '''
<div class="tab"><table><thead><tr><th>Feld</th><th>Bedeutung</th></tr></thead><tbody>
<tr><td><b>„Titel“</b></td><td>Projekttitel. Er steht auch im Eingabefeld der Kopfleiste und dient als Vorschlag für den Dateinamen.</td></tr>
<tr><td><b>„Autorin oder Autor“</b></td><td>Name für die Unterlagen.</td></tr>
<tr><td><b>„Klassifizierung“</b></td><td>„öffentlich“, „intern“, „vertraulich“ oder „streng vertraulich“.</td></tr>
<tr><td><b>„Design“</b></td><td>Standarddesigns und, unter „Eigene Designs“, Ihre Designs (<a href="#gestaltung">Design</a>).</td></tr>
<tr><td><b>„Sprache der Grafiken“</b></td><td>„Deutsch“ oder „English“: Zahlenformat, Beschriftungen und unveränderte Beispieltexte; eigene Texte bleiben (<a href="#sprache">Sprachen</a>).</td></tr>
<tr><td><b>„Klassifizierung in der Fußzeile jeder Grafik zeigen“</b></td><td>Schalter für den Vermerk unten in jeder Grafik.</td></tr>
<tr><td><b>„Zusätzliche Abkürzungen für die Prüfung“</b></td><td>Wörter in Großbuchstaben, die die <a href="#pruefung">Prüfung</a> nicht als Versalschreibung melden soll, getrennt durch Leerzeichen oder Komma, zum Beispiel „MINT UNESCO“. Der Hilfetext erklärt, dass die Prüfung Wörter ab vier Großbuchstaben meldet.</td></tr>
</tbody></table></div>
<p>„Übernehmen“ setzt alle Änderungen zusammen; das ist ein Rückgängig-Schritt, auch wenn dabei die Sprache der Grafiken wechselt.</p>
<h3>Versionen</h3>
''' + bild('55-versionen', 'Dialog Versionen', breite=900, cap='Dialog „Versionen“ mit gesicherten Ständen') + '''
<ul>
<li>Geben Sie eine Bezeichnung ein (etwa „Abstimmung Fachbereich“) und wählen Sie „Stand sichern“ oder <kbd>Enter</kbd>. Ohne Bezeichnung heißt der Stand „Stand 1“, „Stand 2“ und so weiter. Jeder Stand zeigt Zeitpunkt und Anzahl der Grafiken. Der Zeitpunkt erscheint in der Sprache der Oberfläche, etwa „28.11.2026, 15:43“ oder „Nov 28, 2026, 3:43 PM“.</li>
<li><b>„Vergleichen“</b> listet die Unterschiede zum aktuellen Projekt: neue, entfernte und geänderte Grafiken. Bei geänderten Grafiken nennt er die Stellen so wie die Prüfung, je Stelle einmal und höchstens acht, etwa „Aussage-Titel; Daten, Zeile 1, Spalte 2; Schritt 1, Bildunterschrift“.</li>
<li><b>„Wiederherstellen“</b> ersetzt Grafiken und Projektangaben durch den Stand, einschließlich Design und Sprache der Grafiken. Die gesicherten Stände bleiben erhalten; die Meldung bietet „Rückgängig“ an.</li>
<li><b>„Löschen“</b> entfernt einen Stand ohne Rückfrage. Die Meldung „Stand „…“ gelöscht“ bietet „Rückgängig“ an und holt ihn zurück, auch bei offenem Dialog; solange die Meldung steht, wirkt dort ebenso <kbd>Strg</kbd>+<kbd>Z</kbd>.</li>
<li>Die Stände liegen in der Datei und werden mitgespeichert. In Empfänger-Exporte gehen sie nicht mit.</li>
</ul>
<h3>So funktioniert das Speichern</h3>
<p>„Speichern“ (<kbd>Strg</kbd>+<kbd>S</kbd>) schreibt Programm und aktuellen Stand zusammen in eine HTML-Datei von gut 4 MB plus Ihren Inhalten. Als Dateiname schlägt das Studio den Projekttitel vor.</p>
<div class="tab"><table><thead><tr><th>Browser</th><th>Verhalten</th></tr></thead><tbody>
<tr><td><b>Chrome, Edge</b></td><td>Haben Sie die Datei per Doppelklick geöffnet, klicken Sie beim ersten Speichern auf „Datei auswählen“, wählen dieselbe Datei und erlauben das Schreiben. Danach schreibt „Speichern“ ohne Rückfrage dorthin, bis Sie das Fenster schließen oder neu laden. Vor jedem Schreiben liest das Studio die Datei und führt fremde Änderungen mit Ihren zusammen. Die Meldung lautet „Gespeichert: …“.</td></tr>
<tr><td><b>Firefox, Safari</b></td><td>Das Studio lädt die Datei herunter („Als Download gespeichert: …“). Öffnen Sie künftig diese Datei.</td></tr>
</tbody></table></div>
<ul>
<li>Der farbige Punkt neben dem Projekttitel zeigt ungespeicherte Änderungen. Beim Schließen mit ungespeicherten Änderungen fragt der Browser nach.</li>
<li>„Speichern unter …“ fragt in Chrome und Edge immer nach einem neuen Speicherort; in anderen Browsern lädt es eine Datei herunter.</li>
</ul>
<div class="box warn"><b>Wichtig:</b> Verlassen Sie sich auf die gespeicherte Datei. Die automatische Sicherung liegt nur in diesem Browser auf diesem Gerät und hilft nach einem Absturz oder versehentlichem Schließen. Sichern Sie vor größeren Änderungen einen Stand unter „Versionen“.</div>
<h3>Rückgängig und Wiederholen</h3>
<ul>
<li><kbd>Strg</kbd>+<kbd>Z</kbd> nimmt zurück, <kbd>Strg</kbd>+<kbd>Y</kbd> oder <kbd>Strg</kbd>+<kbd>Umschalt</kbd>+<kbd>Z</kbd> wiederholt. Dieselben Befehle liegen als Pfeilsymbole in der Kopfleiste.</li>
<li>Das Studio merkt sich bis zu 100 Schritte. Schnelles Tippen im selben Feld zählt als ein Schritt.</li>
<li>Viele Meldungen, etwa nach dem Löschen einer Grafik, bieten „Rückgängig“ direkt an.</li>
<li>In einem offenen Dialog wirkt <kbd>Strg</kbd>+<kbd>Z</kbd> außerhalb von Eingabefeldern nur, solange eine Meldung mit „Rückgängig“ steht, etwa nach dem Entfernen eines Bausteins oder dem Löschen eines Stands; es löst dann deren „Rückgängig“ aus.</li>
<li>In Eingabefeldern gilt <kbd>Strg</kbd>+<kbd>Z</kbd> für den Text im Feld.</li>
<li>Der Verlauf gilt bis zum Schließen. Frühere Werte stehen trotzdem in der Studio-Datei, damit sie sich zusammenführen lässt; zum Weitergeben gibt es die bereinigte Kopie (<a href="#gemeinsam">Gemeinsam arbeiten</a>).</li>
</ul>
<h3>Von einer älteren Version umsteigen</h3>
<ol class="schritte">
<li>Die neue <code>§DATEI§</code> öffnen.</li>
<li>Im Menü „Weitere Funktionen“ den Eintrag „Aus anderer Studio-Datei übernehmen“ wählen und Ihre bisherige Datei öffnen. Der Dialog zeigt Dateiname, die Version, mit der sie erstellt wurde, Projekttitel, Anzahl der Grafiken und der gesicherten Stände. Bei einem Empfänger-Export weist er darauf hin, dass nur die enthaltenen Grafiken übernommen werden.</li>
<li><b>„Projekt ersetzen“</b> übernimmt das Projekt mit Grafiken, Einstellungen, Designs, Bausteinen und Versionen. <b>„Grafiken ergänzen“</b> hängt nur die Grafiken an das aktuelle Projekt an und bringt sie in dessen Sprache. Beides lässt sich mit „Rückgängig“ zurücknehmen.</li>
<li>Speichern. Die alte Datei bleibt unverändert und kann als Sicherung dienen.</li>
</ol>
<p>Ältere Dateien haben die Sprache der Grafiken Deutsch. Wollen Sie sie auf Englisch weiterführen, stellen Sie danach die <a href="#sprache">Sprache der Grafiken</a> um.</p>
''')
