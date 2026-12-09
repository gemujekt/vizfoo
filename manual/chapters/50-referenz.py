# Kapitel „regeln“, „module“ und „betrieb“ (eingebunden von handbuch.py)
# verfügbar: kap(), bild(), zwei(), ed(), E, modultabelle(), vorlagentabelle(), FAKTEN, NAME, EDITION, HB

# ------------------------------------------------------------------ Gestaltungsregeln
# Eine Edition kann in manual.json unter "regeln" eigene Zeilen voranstellen: [[Regel, Umsetzung, Ihr Anteil], …]
_regeln_ed = ''.join('<tr><td>%s</td><td>%s</td><td>%s</td></tr>' % tuple(z) for z in ed('regeln', []))
kap('regeln', 'Gestaltungs- und Schreibregeln setzt das Studio weitgehend selbst um', '''
<p>Das Studio trennt Inhalt und Gestaltung. Sie entscheiden, was eine Grafik sagt; Farben, Schriften, Abstände, Linienführung und Animation folgen festen Regeln der gewählten Gestaltung. Deshalb gibt es keine freien Farbwerte und keine freie Schriftwahl je Element; eigene Farben und Schriften kommen über ein eigenes Design für das ganze Projekt (siehe <a href="#gestaltung">Gestaltung und Designs</a>).</p>
''' + ed('regelnEinleitung', '') + '''
<div class="tab"><table><thead><tr><th>Regel</th><th>Wie das Studio sie umsetzt</th><th>Ihr Anteil</th></tr></thead><tbody>
''' + _regeln_ed + '''
<tr><td>Farben aus Farbrollen der Gestaltung</td><td>Leitfarbe, Akzent, Datenreihen, Ampel und Grautöne kommen aus der Gestaltung; im Reiter „Element“ wählen Sie nur eine Farbrolle.</td><td>Keiner</td></tr>
<tr><td>Höchstens eine Hervorhebung je Grafik</td><td>Module heben über Felder wie „hervorheben“ oder „empfohlen“ genau eine Stelle hervor; die übrigen Elemente treten zurück.</td><td>Die wichtigste Stelle wählen</td></tr>
<tr><td>Verbinder gerade oder rechtwinklig; mehrere Quellen über eine Sammelschiene</td><td>Schaubilder routen rechtwinklig; schräge Verbinder meldet die Prüfung, wenn das Modul sie nicht ausdrücklich vorsieht.</td><td>Keiner</td></tr>
<tr><td>Kontrast mindestens 4,5 : 1, Farbe nie einziges Merkmal</td><td>Textfarben werden bei Bedarf abgedunkelt; Status steht immer zusätzlich als Form und Wort; die Prüfung misst den Kontrast.</td><td>Keiner</td></tr>
<tr><td>Mindestschrift</td><td>Texte werden nicht unter die Mindestgröße verkleinert; zu lange Texte meldet die Prüfung als Überlauf.</td><td>Texte kurz halten</td></tr>
<tr><td>Symbole aus der §SYMBOLE§</td><td>Die Symbolauswahl enthält nur diese Bibliothek; p&c kann nur Begriffe daraus verwenden.</td><td>Passenden Begriff wählen</td></tr>
<tr><td>Aussage-Titel statt Themenüberschrift</td><td>Die Prüfung meldet kurze Thementitel wie „Übersicht“.</td><td>Aussage als Satz formulieren</td></tr>
<tr><td>Quelle und Kennzeichnung bei Zahlen</td><td>Die Prüfung meldet Datendiagramme ohne Quelle; Beispielwerte, Annahmen und Vorschläge erscheinen als Chip.</td><td>Quelle eintragen</td></tr>
<tr><td>Zahlenformat der Sprache</td><td>Deutsche Grafiken schreiben 1.234,5 und 12,5 %, englische 1,234.5 und 12.5%; Achsen, Beschriftungen und Exporte folgen der Sprache der Grafik.</td><td>In eigenen Texten dieselbe Schreibweise verwenden</td></tr>
<tr><td>Keine Geviertstriche, keine Wörter in Großbuchstaben außer Abkürzungen</td><td>Die Prüfung meldet beides und bietet eine Korrektur an.</td><td>Eigene Abkürzungen in den Projekt-Einstellungen eintragen</td></tr>
<tr><td>Ansprache „Sie“, sachlich und aktiv</td><td>Oberflächentexte und p&c-Aufträge folgen dieser Regel.</td><td>In eigenen Texten beibehalten</td></tr>
</tbody></table></div>
''')

# ------------------------------------------------------------------ Modulliste
_n = FAKTEN.get('module', 256)
_z = FAKTEN.get('zeitregler', 0)
kap('module', 'Die %d Module decken Zahlen, Vergleiche, Strukturen, Abläufe, Pläne, Risiken, Entscheidungen und Strategie ab' % _n, '''
<p>Die Module sind nach dem Zweck der Grafik geordnet, so wie die Reiter der Modulbibliothek. Den Schlüssel unter dem Namen verwendet p&c im Feld <code>modul</code>; Sie finden ein Modul in der Modulbibliothek auch über die Suche nach dem Schlüssel. „Zeitregler möglich“ bedeutet, dass das Modul Perioden nacheinander abspielen kann (%d Module). Die Spalte „Schrittfolgen“ nennt die Aufbaupläne für die Animation; der erste ist voreingestellt.</p>
''' % _z + zwei(bild('m-kernbotschaft', 'Kernbotschaft mit Begründung', breite=900, cap='Kernbotschaft: Aussage oben, Argumente über eine Sammelschiene, Belege unten'),
                 bild('m-optionen', 'Optionsbewertung', breite=900, cap='Optionsbewertung: gewichtete Kriterien, Gesamtpunkte, Empfehlung hervorgehoben'), spalten='1fr 1fr')
  + zwei(bild('m-topo', 'Datenlandschaft mit Höhenlinien', breite=900, cap='Topo: Höhenlinien aus verstreuten Messpunkten'),
         bild('m-earnedvalue', 'Earned-Value-Analyse', breite=900, cap='Earned Value: Abweichungen am Stichtag, Prognose gestrichelt'), spalten='1fr 1fr')
  + modultabelle())

# ------------------------------------------------------------------ Betrieb
_datei = '§DATEI§'
_ed_build = ed('build', 'python3 build.py')
_ed_test = ed('test', 'node tests/testsuite.js')
_ed_ordner = ed('editionOrdner', 'editions/neutral')
kap('betrieb', 'Für Betreuende: Aufbau, Build, Tests, Handbuch und Verteilung', '''
<h3>Aufbau der Datei</h3>
<ul>
<li>Alle Programmteile, Bibliotheken, Schriften und Symbole liegen gzip-komprimiert in der einen HTML-Datei. Ein kleiner Lader entpackt sie beim Öffnen im Browser und fügt sie in fester Reihenfolge ein; Office- und Medienbibliotheken werden erst geladen, wenn ein Export sie braucht.</li>
<li>Eine Inhaltssicherheitsrichtlinie erlaubt nur den Lader und die entpackten Teile (Prüfsummen nach SHA-256). Netzwerkzugriffe, fremde Skripte, Frames und Formulare sind gesperrt. Das Studio sendet keine Daten.</li>
<li>Beim Speichern schreibt das Studio Programm und Projektstand zusammen in die Datei; die entpackten Teile werden dabei wieder entfernt.</li>
</ul>
<h3>Kern und Edition</h3>
<p>§SATZNAME§ besteht aus dem Kern <b>vizfoo</b> (Funktion, MIT-Lizenz, ohne Marke) und einer <b>Edition</b>, die Name, Logo, Gestaltungen, Schriften, Symbole und Oberflächenfarben liefert. Der Build setzt beides zu einer Datei zusammen. Neue Module und Funktionen entstehen nur im Kern und gelten damit für jede Edition; die Edition dieses Handbuchs liegt im Ordner <code>''' + E(_ed_ordner) + '''</code>.</p>
<h3>Bauen und testen</h3>
<div class="tab"><table><thead><tr><th>Befehl (im Ordner <code>vizfoo/source</code>)</th><th>Wirkung</th></tr></thead><tbody>
<tr><td><code>''' + E(_ed_build) + '''</code></td><td>Baut <code>''' + _datei + '''</code> ohne Internet aus <code>src</code>, <code>assets</code>, der Bibliothekskopie in <code>vendor</code> und der Edition. Ohne esbuild bleibt der eigene Code unverdichtet und funktioniert gleich.</td></tr>
<tr><td><code>npm ci</code>, dann <code>npx playwright install chromium</code></td><td>Einmalig: Bibliotheken, esbuild und Playwright für Tests, Abbildungen und Handbuch</td></tr>
<tr><td><code>''' + E(_ed_test) + '''</code></td><td>47 Prüfungen in wenigen Minuten: Laden, alle Module in allen Gestaltungen und in Englisch, Bildvergleich gegen Referenzbilder, Textüberlauf, alle Exporte mit Dateisignatur, PowerPoint-Klickfolge, Empfänger-HTML unter Sicherheitsrichtlinie, Speichern und Wiederladen, p&c-Übernahme mit 73 Testantworten, Sprachwechsel, Excel-Import. Bericht in <code>tests/bericht.json</code>.</td></tr>
<tr><td>dasselbe mit <code>--schnell</code></td><td>Ohne Video, GIF und Bildvergleich</td></tr>
<tr><td>dasselbe mit <code>--referenz</code></td><td>Referenzbilder nach gewollten Gestaltungsänderungen neu anlegen</td></tr>
</tbody></table></div>
<h3>Handbuch und Kurzanleitung erzeugen</h3>
<p>Dieses Handbuch wird aus dem Kern erzeugt; Text und Abbildungen bleiben so beim Stand der Anwendung.</p>
<ol>
<li>App bauen (siehe oben).</li>
<li>Abbildungen aufnehmen: im Ordner <code>vizfoo/source</code> <code>''' + E(ed('bilder', 'node ../manual/bilder.js')) + '''</code>. Die Bilder landen im Ordner <code>manual/images</code> der Edition.</li>
<li>Handbuch erzeugen: im Ordner <code>vizfoo/handbuch</code> <code>''' + E(ed('generator', 'python3 handbuch.py')) + '''</code> (braucht Pillow). Es entstehen <code>§HANDBUCH§</code> und <code>§ANLEITUNG§</code> neben der App.</li>
</ol>
<p>Die Kapitel stehen in <code>vizfoo/manual/chapters/*.py</code>. Editionsspezifisches (Beschreibung der Gestaltungen, eigene Regeln, Farben des Handbuchs) steht in <code>manual/manual.json</code> der Edition. <code>--pruefen</code> meldet fehlende Abbildungen, unbekannte Verweise und Geviertstriche, ohne etwas zu schreiben.</p>
<h3>Verteilen</h3>
<ul>
<li>Verteilt werden <code>''' + _datei + '''</code>, dieses Handbuch und die Kurzanleitung, am besten im selben Ordner: Die Kurzanleitung in der App verweist auf beide Dateien.</li>
<li>Für eine Organisation lohnt eine Studio-Datei mit eigenen Bausteinen und eigenem Design als gemeinsamer Ausgangspunkt.</li>
<li>Die Anweisung und den Modulkatalog für p&c erzeugt die App selbst (Dialog „p&c“, Reiter „p&c einrichten“), in Deutsch und Englisch.</li>
<li>Nutzerinnen und Nutzer steigen auf neue Versionen über „Aus anderer Studio-Datei übernehmen“ um (siehe <a href="#projekt">Projekt und Speichern</a>).</li>
</ul>
''')
