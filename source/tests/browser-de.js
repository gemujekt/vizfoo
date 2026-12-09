/* Testbrowser mit deutscher Browsersprache: Playwright meldet sonst immer en-US, und die neutrale Edition startet
   ohne gemerkte Wahl in der Sprache des Browsers. Neue Kontexte und Seiten bekommen locale de-DE, wenn nichts anderes angegeben ist. */
'use strict';
module.exports = (b) => {
  const ctx = b.newContext.bind(b), seite = b.newPage.bind(b);
  b.newContext = (o) => ctx(Object.assign({ locale: 'de-DE' }, o || {}));
  b.newPage = (o) => seite(Object.assign({ locale: 'de-DE' }, o || {}));
  return b;
};
