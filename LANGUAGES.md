# vizfoo: languages (German and English)

*Deutsche Fassung: [LANGUAGES.de.md](LANGUAGES.de.md).*

vizfoo is fully bilingual. German is the **source language in the code**; English comes from dictionaries in `source/src/i18n/`. The key is always the German text; if a translation is missing, the German text appears. You can translate without reading German code: the dictionaries list each German key next to its English text, and the tools below find what is missing.

A third language is welcome. The section [Add a language](#add-a-language) describes the exact way.

<a id="zwei-ebenen"></a>
## Two levels

| Level | Variable | What for | Functions |
|---|---|---|---|
| Interface | `GS.sprache` (stored in the browser) | Menus, dialogs, buttons, messages, check findings, warnings, labels of the modules (name, short text, fields, plans, groups) | `GS.t`, `GS.tn`, `GS.tm` |
| Content of the graphics | `GS.inhalt` (from `meta.sprache` of the project) | Sample content, labels created in the graphic, step names, number format (`1.234,5` or `1,234.5`), briefs to p&c, check rules for texts | `GS.tg`, `GS.tmg`, `B.t`, `B.tn` |

The language button in the header bar switches both levels together (`A.spracheWechseln(lang)`); in the same menu the language of the graphics can be chosen separately (`A.inhaltWechseln(lang)`, one undo step). When the graphics language changes, only texts are translated that still come word for word from the example, defaults, sample project or dictionary entries released for content (`GS.I18N.projektUebersetzen`); your own content stays unchanged, even single words that happen to be in the dictionary. Texts the application itself creates as content (default steps, placeholders, units of the glossary, placeholders of the project templates) are released with `GS.I18N.inhaltErlauben(texte, key)`; `GS.I18N.inhaltQuelle(fn)` registers further sources in both language versions (such as the sample project).

<a id="funktionen"></a>
## Functions

```js
GS.t('Neue Grafik')                                   // interface
GS.t('{n} Grafiken übernommen', { n: 3 })             // placeholder
GS.tn(n, '1 Grafik ausgewählt', '{n} Grafiken ausgewählt')   // singular/plural, {n} formatted
GS.tm(g.modul, f.label)                               // label of a module (module dictionary, then general)
GS.tg('Quelle: {q}', { q })                           // text in the graphic (content language)
B.t('Ziel'), B.tn(n, '1 Fall', '{n} Fälle')           // while a module builds
B.warnung('Spalte „{s}“ fehlt.', { s })               // warning (interface language), template + values
GS.tl('en', 'Text')                                   // fixed language (for example a brief to p&c in the content language)
GS.beispielVon(key, lang)                             // example of a module in a language (instead of m.beispiel)
GS.themeName(T, kurz)                                 // display name of a design
GS.einheitSuffix(einheit), GS.mitEinheit(txt, einheit), GS.fmt(n, dec)   // numbers and units per content language
A.mitInhalt(lang, fn)                                 // fn with a fixed content language (create the sample project before A.p exists)
GS.inhaltFest(lang)                                   // fix the content language (tools, tests); null releases it
```

More helpers:

```js
GS.tm('#bereich', 'Text')            // ambiguous short words with context: '#praes' Untertitel = Captions, '#vorlagen' Ziel = Destination,
                                      //   '#inspektor' Fläche, Hinweis, Einfügen, Einblenden …; entries under GS.I18N.module('en', { '#bereich': {…} })
GS.fmtL(n, dec, lang)                 // number in a fixed language; GS.tn formats {n} in the interface language
GS.I18N.zahlText(s, 'en')             // sample and default texts without letters to the English format („96 %“ → „96%“, „30.11.2026“ → „11/30/2026“)
GS.D.pz(v, dec, vz), GS.D.zahlIn(B, vorlage, v, …)   // percent and count values with a template (10-m-daten.js)
GS.Pruefung.text(befund, lang)        // check finding with vorlage/werte in a language (interface or brief to p&c)
A.tx(text)                            // translates foreign texts in message, dialog and menu if the dictionary knows them (without logging)
```

- Check findings carry `vorlage` (template) and `werte` (values) next to `msg`, so the check translates them again after a language switch and p&c passes them on in the language of the graphics.
- Texts for the assistant (instructions, knowledge file, briefs) are in the dictionary `_pc` (`GS.I18N.module('en', { _pc: … })` in `en-ui-pc.js`) and follow the language of the graphics.
- Menu entries with `it.roh` are not translated (language names in the language menu), `it.lang` sets the `lang` attribute.
- Fields with identifiers (id, von, nach, eltern, zone …) are often `typ: 'text'` and go through `GS.I18N.texte`; references stay valid because identical texts are translated identically. Where an identifier must not be translated, the module dictionary carries an identity entry.

Placeholders `{name}` are only replaced if a value is passed; curly braces without a value (for example JSON samples) stay.

<a id="wörterbücher"></a>
## Dictionaries

```js
GS.I18N.add('en', { 'Neue Grafik': 'New graphic' });                         // general
GS.I18N.module('en', { saeulen: { 'Säulen gruppiert und gestapelt': 'Grouped and stacked columns' } });   // per module
```

- One file per area or module file: `src/i18n/en-<area>.js` (interface) and `src/i18n/en-<module-file>.js` (modules). The build loads all files in `src/i18n/` alphabetically after the modules. New forms keep their dictionary next to them: `src/forms/<key>.en.js`.
- Module dictionaries are created with `node tools/sprache.js vorlage <module-file.js>` (all labels, defaults and sample texts of the modules with `""` as placeholder). Running it again after translating is safe: existing translations and entries added by hand (texts from `B.t`, warnings) are kept.
- Empty values (`""`) count as not translated.

<a id="regeln"></a>
## Rules

1. **German stays unchanged.** When wrapping a text, do not reword the German: `GS.t('X')` returns exactly `'X'` in German. The reference images of the test suite must pass without being regenerated.
2. **Translate when drawing, not when defining.** Static lists (`GS.GRUPPEN`, `A.PANEELE`, choice options) stay German; translation happens where the text is shown. That way a language switch works without reloading.
3. **No composed sentences.** `n + ' Grafiken'` becomes `GS.tn(n, '1 Grafik', '{n} Grafiken')`; `'Spalte „' + s + '“ fehlt'` becomes `GS.t('Spalte „{s}“ fehlt', { s })`.
4. **Do not translate:** values of `data-act`, identifiers, CSS classes, keys of the data format (`modul`, `titel`, `felder` …), choice values (the first entry in `opt`), icon terms, user content.
5. **Modules:** labels and examples through the template; texts created in the graphic through `B.t`; warnings through `B.warnung(template, values)`; tooltips (`GS.tip`) through `B.t`. Do not translate texts the code compares with (for example `if (r.status === 'erledigt')`), or open the comparison for both languages. Always use `GS.beispielVon(key)` instead of `m.beispiel`.
6. **Numbers and units** only through `GS.fmt`, `GS.fmtS`, `GS.mitEinheit`, `GS.einheitSuffix`; never build in `' %'` or a decimal comma. Month names and date formats through the dictionary.
7. **English:** American spelling (color, prioritize, center), sentence case (capital letter only at the start), quotation marks “ ”, no em dashes. Do not join two main clauses with a comma alone (use a semicolon or “and/while/but”). Money through `GS.mitEinheit` (EUR 18.6m, −EUR 0.8m), differences of percentages in percentage points (pp). Put labels in the middle of a sentence in “ ” if they keep their capitals. Titles stay statements (action titles). English sample texts must not overflow (minimum font size 20 px); check with `node tools/sprache.js pruefen <module-file.js>`.

<a id="begriffe-verbindlich"></a>
## Terms (binding)

| German | English |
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
| eigenes Rechenzentrum, Depotverwaltung, Onlinedepot | in-house data center, securities custody, online brokerage account |
| Schutzbedarf, Ziel (Sollwert), Aussage (Schritt) | protection level, target, key message |
| Prozentpunkte, Pkt. | percentage points, pp |
| Nebenbei mitnehmen (Quadrant) | fill-ins |
| Monat und Jahr | Mar ’26 or Mar 2026 (never “Mar 26”) |
| z. B. | for example (not e.g.) |

<a id="werkzeuge"></a>
## Tools

```
python3 build.py
node tools/sprache.js vorlage <module-file.js>       # create or complete a dictionary template (forms: forms/<key>.js)
node tools/sprache.js pruefen <module-file.js|key,key|alle> [--bilder]   # check modules in English, images to module-images/en/
node tools/sprache.js ui                              # search the interface in English for German-looking text
node tools/sprache.js vorlage --lang xx               # translator template for a further language (see below)
node tests/teil-m1.js                                 # module checks in both languages (teil-m1 to teil-m5)
```

The tool commands keep their German names (`vorlage` template, `pruefen` check, `alle` all, `--bilder` images).

## Add a language

vizfoo shows German and English today. A third language needs two kinds of work: translating about 15,000 texts, and a few changes in the core that today assume exactly two languages. Translations can start at once and be merged step by step; the language becomes selectable when the core work is done.

### 1 Translate (anyone, no code)

```
cd source
npm ci && python3 build.py
node tools/sprache.js vorlage --lang fr
```

This writes one file per English dictionary: `src/i18n/fr-<area>.js` and, for new forms, `src/forms/<key>.fr.js`. Every line holds the German key, an empty value and the English version as a comment:

```js
GS.I18N.add("fr", {
  "Neue Grafik": "", // en: "New graphic"
```

Write your translation into the empty string, keep the German key unchanged and keep placeholders such as `{n}` or `{name}`. Translate from the English comment if you do not read German. Run the command again whenever you like: your translations stay, new keys are added, and it prints how many texts are done per file. Good places to start are `fr-kern.js` (groups and basic terms), `fr-ui-app.js` (main interface) and the module files you use most.

Files with partial translations can be merged at any time. The build leaves them out until step 2 registers the language in `GS.SPRACHEN`, so the app does not grow before the language can be used. To try your translation locally, add the entry from step 2 in your working copy.

### 2 Make the core ready for a third language (maintainers with a contributor)

These changes belong in one pull request, with the German and English behavior unchanged (the existing tests must pass without new reference images):

1. **Register the language** in `GS.SPRACHEN` (`src/00b-sprache.js`): `['fr', 'Français', 'FR']`. The language menu, the project settings and the MCP tool `vizfoo_einstellen` read this list.
2. **Fall back to English.** `GS.I18N.roh` (`src/00b-sprache.js`) returns the German text when an entry is missing. For a third language, English is the better fallback. After logging the missing entry, add:
   ```js
   if (lang !== 'en' && GS.I18N.gueltig('en')) return GS.I18N.roh('en', s, key, true);
   ```
   and let `GS.I18N.hat(lang, s, key)` look only at the language itself, so that missing entries are still reported.
3. **Number formats.** Today about 40 places decide between English and “everything else = German”, for example `GS.inhalt === 'en'` in `GS.num`, `GS.fmt`, `GS.einheitSuffix` and `GS.einheitTeile` (`src/00-core.js`), `E.lang` and the CSV separator (`src/30-export.js`), `zahlText` (`src/22-inspektor.js`), `GS.I18N.zahlText` (`src/00b-sprache.js`) and some modules. Find them with `grep -n "=== 'en'\|!== 'en'" source/src/*.js`. Replace them with a table per language (decimal mark, thousands separator, space before %, position of currency, date format) instead of adding a third branch everywhere.
4. **Interface details.** Detect the browser language in `GS.sprache` (`src/00b-sprache.js`, today `de*` or English); give the language menu in `src/21b-sprache.js` its descriptions per language; add the message of the loader in `source/build.py` (the object `T` with `de` and `en`).
5. **Writing rules of the check** (`src/23-pruefung.js`): today English rules apply to `en` and German rules to everything else. A third language needs its own rules or a neutral set (overflow, contrast and minimum size apply to all).

### 3 Complete the language

- **p&c** (the AI bridge): the instructions and briefs come from the dictionary `_pc` (`fr-ui-pc.js`) and must stay below 7,900 characters; extend `tests/teil-pc.js` to the new language.
- **User guide:** a chapter folder `manual/chapters-fr/` with the same chapters and image names as `chapters-en/`, and the language in `"sprachen"` of `manual.json`.
- **Tests:** the module checks `tests/teil-m1.js` to `teil-m5.js` build every module in English; add the new language there.
- **Terms:** add a column for the new language to the table of binding terms above, so that all translators use the same words.

### Why the core does not contain the fallback yet

The fallback alone would not make a third language usable: without steps 2.1 and 2.3 to 2.5 a French interface would still format numbers the German way. Keeping all core changes together in one tested pull request leaves today's build unchanged until the new language is ready.
