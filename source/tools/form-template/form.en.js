/* vizfoo · English texts of the form "__KEY__" (src/forms/__KEY__.js).
   Key: the German text exactly as it appears in the form file. Value: the English text. An empty value "" counts as missing.
   Every visible text needs an entry, including names that stay the same (Hamburg → Hamburg); the test suite checks this.
   After changing texts in the form, add missing keys with: node tools/sprache.js vorlage forms/__KEY__.js
   English style: American spelling, sentence case, titles stay statements; see LANGUAGES.md. */
'use strict';
GS.I18N.module('en', {
  __KEY__: {
    "Rangfolge mit Zielmarke": "Ranking with target marker",
    "Werte je Zeile als Punkte auf einer Linie, mit einer senkrechten Zielmarke. Gefüllte Punkte erreichen das Ziel, Ringe liegen darunter.": "Values per row as dots on a line, with a vertical target marker. Filled dots reach the target, rings fall short.",
    "Zielwert": "Target value",
    "leer = ohne Zielmarke": "empty = no target marker",
    "Einheit": "Unit",
    "zum Beispiel %, Punkte, Tage": "for example %, points, days",
    "Absteigend sortieren": "Sort descending",
    "Ziel, dann Werte, dann Abweichungen": "Target, then values, then shortfalls",
    "Alles auf einmal": "Everything at once",
    "Name": "Name",
    "Wert": "Value",
    "Fünf von sieben Standorten erreichen das Ziel": "Five of seven sites reach the target",
    "Kundenzufriedenheit je Standort, Punkte von 100, 2026": "Customer satisfaction by site, points out of 100, 2026",
    "Kundenbefragung, Beispieldaten": "Customer survey, sample data",
    "Standort": "Site",
    "Punkte": "Points",
    "Hamburg": "Hamburg",
    "Berlin": "Berlin",
    "Köln": "Cologne",
    "München": "Munich",
    "Leipzig": "Leipzig",
    "Bremen": "Bremen",
    "Dresden": "Dresden",
    "Keine Daten.": "No data.",
    "Zielmarke": "Target marker",
    "Werte je Zeile": "Values row by row",
    "Unter dem Ziel": "Below the target",
    "Ziel {v}": "Target {v}",
    "Ziel erreicht": "target reached",
    "unter dem Ziel": "below the target",
    "1 Wert unter dem Ziel": "1 value below the target",
    "{n} Werte unter dem Ziel": "{n} values below the target"
  }
});
