/* Vizfoo · Sprachwechsel der Anwendung
   Oberfläche (GS.sprache, im Browser gemerkt) und Sprache der Grafiken (meta.sprache des Projekts) lassen sich gemeinsam
   oder getrennt umstellen. Beim Wechsel der Grafiksprache werden nur Texte übersetzt, die noch wörtlich aus Beispiel,
   Vorgaben, Beispielprojekt oder für Inhalte freigegebenen Wörterbucheinträgen stammen (GS.I18N.inhaltErlauben);
   eigene Inhalte bleiben unverändert, auch einzelne Wörter, die zufällig im Wörterbuch stehen. Der Wechsel ist ein Rückgängig-Schritt; nimmt
   Rückgängig einen gemeinsamen Wechsel zurück, kehrt auch die Oberfläche in ihre vorige Sprache zurück.
   Die Empfängerfassung zeigt die Oberfläche in der Sprache des Projekts (A.init) und merkt eine Umstellung nicht. */
'use strict';

(() => {
  const A = GS.App, esc = GS.esc;
  /* fn mit fester Inhaltssprache ausführen (etwa beim Anlegen des Beispielprojekts, bevor A.p existiert) */
  A.mitInhalt = (lang, fn) => { const alt = GS._inhaltFest; GS.inhaltFest(lang); try { return fn(); } finally { GS._inhaltFest = alt; } };
  A.spracheName = (l) => (GS.SPRACHEN.find((s) => s[0] === l) || [l, l])[1];
  A.spracheKurz = (l) => (GS.SPRACHEN.find((s) => s[0] === l) || [l, l, String(l).toUpperCase()])[2];

  /* Texte des Projekts von einer Grafiksprache in die andere bringen (innerhalb eines A.commit aufrufen).
     Alternativtexte, die noch genau dem automatisch erzeugten Text entsprechen, werden in der neuen Sprache neu erzeugt. */
  A.inhaltUmstellen = (von, nach) => {
    if (!A.p || von === nach || !GS.I18N.gueltig(nach)) return;
    const auto = (g, l) => A.mitInhalt(l, () => { try { return GS.altText(Object.assign({}, g, { alt: '' })); } catch (e) { return null; } });
    const neuAlt = new Set(A.p.grafiken.filter((g) => g.alt && g.alt === auto(g, von)));
    GS.I18N.projektUebersetzen(A.p, von, nach);
    A.p.meta.sprache = nach;
    neuAlt.forEach((g) => { const t = auto(g, nach); if (t) g.alt = t; });
  };
  /* Grafiksprache des Projekts umstellen; o.still ohne Meldung, o.ohneZeichnen ohne Neuzeichnen, o.ui für Rückgängig (siehe 21-app.js) */
  A.inhaltWechseln = (lang, o) => {
    o = o || {};
    if (!GS.I18N.gueltig(lang) || !A.p || !A.darfBearbeiten()) return false;
    const von = GS.inhalt; if (von === lang) return false;
    A.commit(() => A.inhaltUmstellen(von, lang), { was: o.ohneZeichnen ? 'keine' : 'alles', ui: o.ui });
    if (A.thumbCache) A.thumbCache.clear();
    if (!o.still) A.toast(GS.t('Sprache der Grafiken: {s}', { s: A.spracheName(lang) }), GS.t('Rückgängig'), () => A.undo());
    return true;
  };
  /* Oberfläche umstellen; ohne { inhalt: false } folgt die Sprache der Grafiken mit (nur wenn bearbeitet werden darf) */
  A.spracheWechseln = (lang, o) => {
    o = o || {};
    if (!GS.I18N.gueltig(lang)) return;
    const von = GS.sprache;
    GS.spracheSetzen(lang, A.studio());
    const mit = o.inhalt !== false && A.darfBearbeiten() && GS.inhalt !== lang && A.inhaltWechseln(lang, { still: true, ohneZeichnen: true, ui: { von, nach: lang } });
    A.neuZeichnen();
    if (o.still) return;
    A.toast(mit ? GS.t('Sprache: {s}, auch für die Grafiken', { s: A.spracheName(lang) }) : GS.t('Sprache: {s}', { s: A.spracheName(lang) }), mit ? GS.t('Rückgängig') : null, mit ? () => A.undo() : null);
  };
  /* gesamte Oberfläche neu aufbauen (alle Texte werden beim Zeichnen übersetzt); offene Menüs und Dialoge stammen aus der
     vorigen Sprache und werden vorher geschlossen */
  A.neuZeichnen = () => {
    try { document.documentElement.lang = GS.sprache; } catch (e) { /* ohne Dokument */ }
    if (!A.p || !document.querySelector('#app .tb')) return;
    if (A.allesSchliessen) A.allesSchliessen();
    if (A.shellTexte) A.shellTexte();
    if (A.thumbCache) A.thumbCache.clear();
    A.buehneLeisteRendern();
    A.aktualisieren('alles');
    if (A.auswahlZeigen) A.auswahlZeigen(true);
    if (A.titelSetzen) A.titelSetzen();
  };
  /* Knopf in der Kopfleiste: Kürzel der Oberflächensprache, mit Weltkugel, wenn die Edition ein Symbol dafür hat */
  A.sprachKnopf = () => {
    const name = A.spracheName(GS.sprache);
    return '<button class="btn flach sp-knopf" data-act="sprache" aria-haspopup="menu" aria-expanded="false" title="' + esc(A.darfBearbeiten() ? GS.t('Sprache der Oberfläche und der Grafiken') : GS.t('Sprache der Oberfläche')) + '" aria-label="' + esc(GS.t('Sprache: {s}', { s: name })) + '">' +
      GS.ikon('website') + '<span class="sp-code" lang="' + GS.sprache + '">' + esc(A.spracheKurz(GS.sprache)) + '</span></button>';
  };
  /* Menü am Sprachknopf: Sprachnamen in ihrer eigenen Sprache (it.roh: nicht übersetzen) */
  A.spracheMenu = () => {
    const darf = A.darfBearbeiten(), roh = (it, lang) => { it.roh = true; if (lang) it.lang = lang; return it; };
    const ober = GS.SPRACHEN.map((s) => roh([s[1], darf ? (s[0] === 'de' ? 'Oberfläche und Grafiken auf Deutsch' : 'Interface and graphics in English') : (s[0] === 'de' ? 'Oberfläche auf Deutsch' : 'Interface in English'), () => A.spracheWechseln(s[0]), GS.sprache === s[0]], s[0]));
    if (!darf) return [GS.t('Sprache der Oberfläche')].concat(ober);
    return [GS.t('Sprache der Oberfläche')].concat(ober, ['-', GS.t('Sprache der Grafiken')],
      GS.SPRACHEN.map((s) => roh([s[1], s[0] === 'de' ? GS.t('Zahlen wie 1.234,5; Beschriftungen und Beispiele auf Deutsch') : GS.t('Zahlen wie 1,234.5; Beschriftungen und Beispiele auf Englisch'), () => A.inhaltWechseln(s[0]), GS.inhalt === s[0]])));
  };
})();
