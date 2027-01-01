# vizfoo: Sprachen (Deutsch und Englisch)

*English version: [LANGUAGES.md](LANGUAGES.md). Dort steht auch der genaue Weg zu einer dritten Sprache („Add a language“).*

vizfoo ist vollständig zweisprachig. Deutsch ist die **Quellsprache im Code**, Englisch kommt aus Wörterbüchern in `source/src/i18n/`. Schlüssel ist immer der deutsche Text; fehlt eine Übersetzung, erscheint der deutsche Text.

## Zwei Ebenen

| Ebene | Variable | Wofür | Funktionen |
|---|---|---|---|
| Oberfläche | `GS.sprache` (im Browser gemerkt) | Menüs, Dialoge, Knöpfe, Meldungen, Prüfbefunde, Warnungen, Bezeichnungen der Module (Name, Kurztext, Felder, Pläne, Gruppen) | `GS.t`, `GS.tn`, `GS.tm` |
| Inhalt der Grafiken | `GS.inhalt` (aus `meta.sprache` des Projekts) | Beispielinhalte, in der Grafik erzeugte Beschriftungen, Schrittnamen, Zahlenformat (`1.234,5` oder `1,234.5`), Aufträge an p&c, Prüfregeln für Texte | `GS.tg`, `GS.tmg`, `B.t`, `B.tn` |

Der Sprachknopf in der Kopfleiste stellt beide Ebenen gemeinsam um (`A.spracheWechseln(lang)`); im selben Menü lässt sich die Sprache der Grafiken getrennt wählen (`A.inhaltWechseln(lang)`, ein Rückgängig-Schritt). Beim Wechsel der Grafiksprache werden nur Texte übersetzt, die noch wörtlich aus Beispiel, Vorgaben, Beispielprojekt oder für Inhalte freigegebenen Wörterbucheinträgen stammen (`GS.I18N.projektUebersetzen`); eigene Inhalte bleiben unverändert, auch einzelne Wörter, die zufällig im Wörterbuch stehen. Texte, die die Anwendung selbst als Inhalt anlegt (Standardschritte, Platzhalter, Einheiten des Glossars, Platzhalter der Projektvorlagen), gibt `GS.I18N.inhaltErlauben(texte, key)` frei; `GS.I18N.inhaltQuelle(fn)` meldet weitere Quellen beider Sprachfassungen an (so das Beispielprojekt).

## Funktionen

```js
GS.t('Neue Grafik')                                   // Oberfläche
GS.t('{n} Grafiken übernommen', { n: 3 })             // Platzhalter
GS.tn(n, '1 Grafik ausgewählt', '{n} Grafiken ausgewählt')   // Einzahl/Mehrzahl, {n} formatiert
GS.tm(g.modul, f.label)                               // Bezeichnung eines Moduls (Modulwörterbuch, dann allgemein)
GS.tg('Quelle: {q}', { q })                           // Text in der Grafik (Inhaltssprache)
B.t('Ziel'), B.tn(n, '1 Fall', '{n} Fälle')           // im Aufbau eines Moduls
B.warnung('Spalte „{s}“ fehlt.', { s })               // Warnung (Sprache der Oberfläche), Vorlage + Werte
GS.tl('en', 'Text')                                   // feste Sprache (etwa Auftrag an p&c in Inhaltssprache)
GS.beispielVon(key, lang)                             // Beispiel eines Moduls in einer Sprache (statt m.beispiel)
GS.themeName(T, kurz)                                 // Anzeigename einer Gestaltung
GS.einheitSuffix(einheit), GS.mitEinheit(txt, einheit), GS.fmt(n, dec)   // Zahlen und Einheiten je Inhaltssprache
A.mitInhalt(lang, fn)                                 // fn mit fester Inhaltssprache (Beispielprojekt anlegen, bevor A.p existiert)
GS.inhaltFest(lang)                                   // Inhaltssprache fest einstellen (Werkzeuge, Tests); null hebt auf
```

Weitere Helfer:

```js
GS.tm('#bereich', 'Text')            // mehrdeutige Kurzwörter mit Zusammenhang: '#praes' Untertitel = Captions, '#vorlagen' Ziel = Destination,
                                      //   '#inspektor' Fläche, Hinweis, Einfügen, Einblenden …; Einträge unter GS.I18N.module('en', { '#bereich': {…} })
GS.fmtL(n, dec, lang)                 // Zahl in fester Sprache; GS.tn formatiert {n} nach der Sprache der Oberfläche
GS.I18N.zahlText(s, 'en')             // Beispiel- und Vorgabetexte ohne Buchstaben ins englische Format („96 %“ → „96%“, „30.11.2026“ → „11/30/2026“)
GS.D.pz(v, dec, vz), GS.D.zahlIn(B, vorlage, v, …)   // Prozent und Zählwerte mit Vorlage (10-m-daten.js)
GS.Pruefung.text(befund, lang)        // Prüfbefund mit vorlage/werte in einer Sprache (UI oder Auftrag an p&c)
A.tx(text)                            // übersetzt fremde Texte in Meldung, Dialog und Menü, wenn das Wörterbuch sie kennt (ohne Protokolleintrag)
```

- Prüfbefunde tragen `vorlage` und `werte` neben `msg`, damit die Prüfung sie nach einem Sprachwechsel neu übersetzt und p&c sie in der Sprache der Grafiken weitergibt.
- Texte an den Assistenten (Anweisung, Wissensdatei, Aufträge) stehen im Wörterbuch `_pc` (`GS.I18N.module('en', { _pc: … })` in `en-ui-pc.js`) und folgen der Sprache der Grafiken.
- Menüeinträge mit `it.roh` werden nicht übersetzt (Sprachnamen im Sprachmenü), `it.lang` setzt das `lang`-Attribut.
- Felder mit Kennungen (id, von, nach, eltern, zone …) sind oft `typ: 'text'` und laufen durch `GS.I18N.texte`; Verweise bleiben gültig, weil gleiche Texte gleich übersetzt werden. Wo eine Kennung nicht übersetzt werden darf, trägt das Modulwörterbuch einen Identitätseintrag.

Platzhalter `{name}` werden nur ersetzt, wenn ein Wert übergeben wird; geschweifte Klammern ohne Wert (etwa JSON-Beispiele) bleiben stehen.

## Wörterbücher

```js
GS.I18N.add('en', { 'Neue Grafik': 'New graphic' });                         // allgemein
GS.I18N.module('en', { saeulen: { 'Säulen gruppiert und gestapelt': 'Grouped and stacked columns' } });   // je Modul
```

- Eine Datei je Bereich oder Moduldatei: `src/i18n/en-<bereich>.js` (Oberfläche) und `src/i18n/en-<moduldatei>.js` (Module). Der Build lädt alle Dateien in `src/i18n/` alphabetisch nach den Modulen. Neue Formen tragen ihr Wörterbuch neben sich: `src/forms/<schluessel>.en.js`.
- Moduldateien entstehen mit `node tools/sprache.js vorlage <moduldatei.js>` (alle Bezeichnungen, Vorgaben und Beispieltexte der Module mit `""` als Platzhalter). Nach dem Übersetzen erneut aufrufen ist gefahrlos: vorhandene Übersetzungen und von Hand ergänzte Einträge (Texte aus `B.t`, Warnungen) bleiben erhalten.
- Leere Werte (`""`) gelten als nicht übersetzt.

## Regeln

1. **Deutsch bleibt unverändert.** Beim Einwickeln den deutschen Text nicht umformulieren: `GS.t('X')` liefert im Deutschen genau `'X'`. Die Referenzbilder der Testsuite müssen ohne Neuanlage bestehen.
2. **Beim Zeichnen übersetzen, nicht bei der Definition.** Statische Listen (`GS.GRUPPEN`, `A.PANEELE`, Auswahloptionen) bleiben deutsch; übersetzt wird dort, wo der Text angezeigt wird. So wirkt ein Sprachwechsel ohne Neuladen.
3. **Keine zusammengesetzten Sätze.** `n + ' Grafiken'` wird `GS.tn(n, '1 Grafik', '{n} Grafiken')`; `'Spalte „' + s + '“ fehlt'` wird `GS.t('Spalte „{s}“ fehlt', { s })`.
4. **Nicht übersetzen:** Werte von `data-act`, Kennungen, CSS-Klassen, Schlüssel im Datenformat (`modul`, `titel`, `felder` …), Auswahlwerte (der erste Eintrag in `opt`), Symbolbegriffe, Inhalte der Nutzer.
5. **Module:** Bezeichnungen und Beispiele über die Vorlage; in der Grafik erzeugte Texte über `B.t`; Warnungen über `B.warnung(vorlage, werte)`; Tooltips (`GS.tip`) über `B.t`. Texte, mit denen der Code vergleicht (etwa `if (r.status === 'erledigt')`), nicht übersetzen oder den Vergleich für beide Sprachen öffnen. Statt `m.beispiel` immer `GS.beispielVon(key)` verwenden.
6. **Zahlen und Einheiten** nur über `GS.fmt`, `GS.fmtS`, `GS.mitEinheit`, `GS.einheitSuffix`; nie `' %'` oder Dezimalkomma fest einbauen. Monatsnamen und Datumsformate über das Wörterbuch.
7. **Englisch:** amerikanische Schreibweise (color, prioritize, center), Satzanfang groß, sonst klein (sentence case), Anführungszeichen “ ”, keine Geviertstriche. Keine zwei Hauptsätze nur mit Komma verbinden (Semikolon oder „and/while/but“). Geldbeträge über `GS.mitEinheit` (EUR 18.6m, −EUR 0.8m), Unterschiede von Prozentwerten in Prozentpunkten (pp). Bezeichnungen mitten im Satz in “ ” setzen, wenn sie großgeschrieben bleiben. Titel bleiben Aussagen (action titles). Englische Beispieltexte dürfen nicht überlaufen (Mindestschrift 20 px); prüfen mit `node tools/sprache.js pruefen <moduldatei.js>`.

## Begriffe (verbindlich)

| Deutsch | Englisch |
|---|---|
| Grafik, Grafiken | graphic, graphics |
| Modul, Modulbibliothek | module, module library |
| Vorlage (Modul in der Bibliothek) | template |
| Projektvorlage | project template |
| Beispielinhalt | sample content |
| Bühne | stage |
| Reiter | tab |
| Inhalt, Daten, Schritte, Element, Grafik, Prüfung | Content, Data, Steps, Element, Graphic, Check |
| Aussage-Titel | action title |
| Untertitel, Quelle, Fußnote | subtitle, source, footnote |
| Kennzeichnung (Beispielwerte, Annahme …) | tag (sample values, assumption, proposal, own assessment) |
| Schritt, Bildunterschrift | step, caption |
| Animationsplan, Tempo ruhig/normal/zügig | animation plan, pace slow/normal/fast |
| Gestaltung, Design | design |
| Symbol, Symbolbibliothek | icon, icon library |
| Einfügen-Leiste | insert bar |
| Steuerleiste, Zeitleiste | playback bar, timeline |
| Lesefassung | scroll version |
| Präsentieren, Exportieren, Speichern | Present, Export, Save |
| Empfänger, Empfängerfassung | recipient, recipient version |
| Baustein (eigener) | building block |
| Freie Szene, Szenensprache | free scene, scene language |
| Kachel, Ampel | tile, traffic light (RAG) |
| Lagebild | situation report |
| Zwei Fassungen, Entfernt | two versions, removed |
| Fassung einarbeiten, bereinigte Kopie | merge a version, clean copy |
| Mehrere Grafiken ändern | Edit multiple graphics |
| Auftrag (an p&c) | brief |
| Antwort übernehmen | import response |
| Anweisung, Wissensdatei | instructions, knowledge file |
| Übernahmebericht | import report |
| Klassifizierung intern, vertraulich | classification internal, confidential |
| Versionen, Stand | versions, snapshot |
| Darstellung, Darstellung wechseln | visualization, change visualization |
| Zeitregler | time slider |
| Befehlszeile | command palette |
| Datenblatt | data sheet |
| Bereiche (Ansicht) | panels |
| Kurzanleitung | quick guide |
| Haltezeit | hold time |
| Zusatzelement, Hinweisfeld, Markierung | additional element, callout, highlight |
| Stichpunkt | bullet point |
| Mio. Euro, Tsd. Euro, Mrd. | EUR m, EUR k, bn |
| Tage, Monate | days, months |
| Ist, Plan, Soll | actual, plan, target |
| im Plan, gefährdet, kritisch, offen (Status) | on track, at risk, critical, open |
| Aufsicht (Behörde), aufsichtlich | regulator, regulatory (Aufsichtsrat: supervisory board) |
| Zeit bis zur Erkennung, mittlere Zeit bis zur Eindämmung | time to detect (MTTD), mean time to contain (MTTC) |
| eigenes Rechenzentrum, Auftragsverwaltung, Onlineshop | in-house data center, order management, online shop |
| Schutzbedarf, Ziel (Sollwert), Aussage (Schritt) | protection level, target, key message |
| Prozentpunkte, Pkt. | percentage points, pp |
| Nebenbei mitnehmen (Quadrant) | fill-ins |
| Monat und Jahr | Mar ’26 oder Mar 2026 (nie „Mar 26“) |
| z. B. | for example (nicht e.g.) |

## Werkzeuge

```
python3 build.py
node tools/sprache.js vorlage <moduldatei.js>        # Wörterbuchvorlage anlegen oder ergänzen
node tools/sprache.js pruefen <moduldatei.js|key,key|alle> [--bilder]   # Module auf Englisch prüfen, Bilder nach module-images/en/
node tools/sprache.js ui                              # Oberfläche auf Englisch durchsuchen
node tools/sprache.js vorlage --lang xx               # Übersetzervorlage für eine weitere Sprache (deutscher Schlüssel, englische Fassung als Kommentar)
node tests/testsuite.js                                   # alle Prüfungen (Deutsch, mit Referenzbildern)
```
