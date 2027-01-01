/* vizfoo · Beispielprojekte: mitgelieferte Projekte mit je zehn Grafiken, auswählbar über „Beispielprojekte …“ im Menü „Mehr“.
   Jedes Projekt liegt in src/examples/<id>.js und meldet sich mit GS.Beispiele.add({ id, rang, titel, kurz, grafiken(H) }) an;
   die englischen Texte stehen in src/i18n/en-beispiel-<id>.js (Titel und Kurztext allgemein, Texte der Grafiken je Modul).
   Das Projekt mit dem kleinsten Rang erscheint beim ersten Start. Alle Werte sind erfundene Beispieldaten. */
'use strict';
GS.Beispiele = (() => {
  const liste = [];
  const add = (b) => { liste.push(b); liste.sort((a, c) => (a.rang || 99) - (c.rang || 99)); };
  /* Helfer für die Projektdateien. neu(k, o): Grafik des Moduls k mit eigenen Texten (über das Modulwörterbuch), Feldern und Daten;
     Texte in o.daten werden übersetzt, Zahlen bleiben. ut(g, [[titel, text], …]): Bildunterschriften je Schritt des Moduls. */
  const helfer = () => {
    const tx = (k) => (s) => GS.tmg(k, s);
    const neu = (k, o) => {
      const g = GS.neueGrafik(k), tk = tx(k);
      g.titel = tk(o.titel); g.untertitel = tk(o.untertitel || ''); g.quelle = tk(o.quelle || ''); g.kennzeichnung = 'beispiel';
      if (o.felder) g.felder = Object.assign({}, g.felder, o.felder);
      if (o.daten) g.daten = { spalten: o.daten.spalten.map((s) => Object.assign({}, s, { label: tk(s.label) })), zeilen: o.daten.zeilen.map((z) => z.map((v) => (typeof v === 'string' ? tk(v) : v))) };
      if (o.perioden) g.perioden = { an: true };
      if (o.szene) g.szene = o.szene;
      if (o.schritte) g.schritte = o.schritte.map((x) => ({ titel: tk(x[0]), text: tk(x[1]) }));
      return g;
    };
    const ut = (g, u) => { g.schritte = u.map((x) => ({ titel: GS.tmg(g.modul, x[0]), text: GS.tmg(g.modul, x[1]) })); return g; };
    return { neu, tx, ut, rng: GS.rng, range: GS.range };
  };
  const finde = (id) => liste.find((b) => b.id === id) || liste[0];
  /* Projekt in einer Inhaltssprache bauen (ohne es zu öffnen) */
  const bauen = (lang, id) => {
    const A = GS.App, b = finde(id); lang = GS.I18N.gueltig(lang) ? lang : GS.sprache;
    const mit = A.mitInhalt || ((l, fn) => fn());
    return mit(lang, () => {
      const gs = b.grafiken(helfer());
      gs.forEach((g) => { g.alt = GS.altText(g); });
      return A.normalize({ meta: { titel: GS.tg(b.titel), klassifizierung: GS.EDITION.vorgaben.klassifizierung || 'intern', vermerk: !!GS.EDITION.vorgaben.klassifizierung, gestaltung: GS.STANDARD, sprache: lang }, grafiken: gs });
    });
  };
  return { liste, add, finde, bauen };
})();

(() => {
  const A = GS.App, tr = (s, p) => GS.t(s, p), esc = GS.esc;
  /* Beispielprojekt öffnen: ersetzt das Projekt in einem Rückgängig-Schritt; Design, eigene Designs, Klassifizierung und Versionen bleiben */
  A.beispielLaden = (id) => {
    const lang = GS.I18N.gueltig(A.p.meta.sprache) ? A.p.meta.sprache : GS.inhalt, pj = GS.Beispiele.bauen(lang, id);
    A.commit(() => { const meta = Object.assign({}, A.p.meta, { titel: pj.meta.titel, sprache: lang }); A.p = A.normalize({ meta, grafiken: pj.grafiken, versionen: A.p.versionen }); A.cur = A.p.grafiken[0].id; A.sel = null; A.auswahl.clear(); }, { was: 'alles', neuesProjekt: true });
    A.toast(tr('„{v}“ geöffnet', { v: pj.meta.titel }), tr('Rückgängig'), () => A.undo());
  };
  A.beispielWahl = () => {
    const box = document.createElement('div'); box.className = 'bp-wahl';
    const lang = GS.I18N.gueltig(A.p.meta.sprache) ? A.p.meta.sprache : GS.inhalt;
    box.innerHTML = '<p class="pv-hilfe">' + esc(tr('Jedes Beispielprojekt zeigt mit zehn Grafiken und erfundenen Daten, was {n} kann. Es ersetzt das aktuelle Projekt; „Rückgängig“ holt es zurück.', { n: GS.NAME })) + '</p>' +
      '<div class="bp-liste">' + GS.Beispiele.liste.map((b) => {
        const titel = A.mitInhalt(lang, () => GS.tg(b.titel)), kurz = A.mitInhalt(lang, () => GS.tg(b.kurz));
        return '<button type="button" class="bp-karte" data-bp="' + esc(b.id) + '"><span class="bp-bild" aria-hidden="true"></span><b>' + esc(titel) + '</b><span>' + esc(kurz) + '</span><small>' + esc((b.module || []).map((k) => A.modulName(k)).join(' · ')) + '</small></button>';
      }).join('') + '</div>';
    box.addEventListener('click', (ev) => { const k = ev.target.closest('[data-bp]'); if (!k) return; d.zu(); A.beispielLaden(k.getAttribute('data-bp')); });
    const d = A.dialog({ titel: tr('Beispielprojekte'), inhalt: box, breit: true, knoepfe: [[tr('Abbrechen'), null]] });
    d.classList.add('bp-dlg');
    /* Vorschau: erste Grafik jedes Projekts im aktuellen Design, nacheinander gezeichnet */
    (async () => {
      for (const b of GS.Beispiele.liste) {
        const ziel = d.querySelector('.bp-karte[data-bp="' + b.id + '"] .bp-bild'); if (!ziel || !document.contains(d)) return;
        try {
          const pj = GS.Beispiele.bauen(lang, b.id), g = pj.grafiken[0];
          const sz = await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: pj });
          ziel.innerHTML = GS.SVG.string(GS.endFrame(sz), A.T(), { w: 320, h: Math.round(320 * sz.H / sz.W) });
        } catch (e) { console.warn(e); }
      }
    })();
    return d;
  };
})();
