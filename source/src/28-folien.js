/* vizfoo · Folien aus mehreren Teilen in der Oberfläche: Teil wählen, Felder füllen, lösen, umwandeln */
'use strict';
(() => {
  const A = GS.App, N = GS.Inspektor, esc = GS.esc, tr = (s, p) => GS.t(s, p), I = (n) => GS.ikon(n);
  const $$ = (q, r) => Array.from((r || document).querySelectorAll(q));
  const mname = (k) => (GS.MODULE[k] ? GS.tm(k, GS.MODULE[k].name) : String(k || ''));
  const kannTeil = (g) => g && g.modul !== 'folie' && g.modul !== 'lagebild';
  A.teil = null; A.zielFeld = null;

  /* ---------------------------------------------------------------- Auswahl */
  const waehle0 = A.waehle;
  /* A.waehle nimmt auch die Kennung eines Teils: gewählt wird seine Folie mit diesem Teil */
  A.waehle = (id, x) => { const f = A.p.grafiken.some((g) => g.id === id) ? null : GS.folieVon(A.p, id); A.teil = f ? id : null; waehle0(f ? f.id : id, x); A.teileMarkieren(); };
  A.waehleTeil = (id) => A.waehle(id);
  A.teileMarkieren = () => { const g = A.g(); $$('.liste .teil-chip').forEach((c) => c.classList.toggle('aktiv', !!g && c.getAttribute('data-teil') === g.id)); };
  /* Felder einer Folie unter ihrer Karte in der Liste */
  A.teileHtml = (g) => {
    if (g.modul !== 'folie') return '';
    const n = GS.aufteilung(g).felder.length, cur = A.g();
    return '<div class="teile">' + GS.range(n).map((i) => {
      const t = GS.teilIn(g, i);
      return t ? '<button type="button" class="teil-chip' + (cur && cur.id === t.id ? ' aktiv' : '') + '" data-act="g-teil" data-teil="' + esc(t.id) + '" title="' + esc(tr('Feld {n} bearbeiten: {m}', { n: i + 1, m: t.titel || mname(t.modul) })) + '"><b>' + (i + 1) + '</b> ' + esc(mname(t.modul)) + '</button>'
        : '<button type="button" class="teil-chip frei" data-act="g-feld" data-feld="' + i + '" title="' + esc(tr('Feld {n} füllen', { n: i + 1 })) + '"><b>' + (i + 1) + '</b> ' + esc(tr('frei')) + '</button>';
    }).join('') + '</div>';
  };

  /* ---------------------------------------------------------------- Teile einfügen, lösen, entfernen */
  const nachAenderung = (waehle) => { A.thumbCache.clear(); A.listeRendern(); if (waehle) waehle(); else { A.ladeGrafik({ morph: false }); A.inspektorRendern(); } };
  A.teilEinfuegen = (folieId, feld, g) => {
    const f = A.p.grafiken.find((x) => x.id === folieId); if (!f || f.modul !== 'folie' || !kannTeil(g)) return false;
    A.commit(() => { const ziel = A.p.grafiken.find((x) => x.id === folieId); ziel.teile = GS.teile(ziel).filter((t) => t.feld !== feld); g.feld = feld; delete g.platz; g.format = '16:9'; ziel.teile.push(g); }, { was: 'alles' });
    nachAenderung(() => A.waehleTeil(g.id));
    return true;
  };
  /* Auswahl für ein freies Feld: Textblock, Darstellung aus der Galerie oder eine Grafik des Projekts */
  A.feldFuellen = (folieId, feld, anker) => {
    const andere = A.p.grafiken.filter((x) => x.id !== folieId && kannTeil(x));
    const items = [
      [tr('Textblock'), tr('Freier Text mit Absätzen und Aufzählung'), () => { const g = GS.neueGrafik('textblock'); g.titel = ''; g.kennzeichnung = ''; A.teilEinfuegen(folieId, feld, g); }],
      [tr('Darstellung wählen …'), tr('Diagramm, Schaubild oder Vorlage aus der Galerie'), () => { A.zielFeld = { folie: folieId, feld }; A.galerie({ feld: true }); }]
    ];
    if (andere.length) {
      items.push('-');
      andere.slice(0, 12).forEach((x) => { const it = [tr('Hierher: {t}', { t: (x.titel || mname(x.modul)).slice(0, 48) }), mname(x.modul), () => A.teilVerschieben(folieId, feld, x.id)]; it.roh = true; items.push(it); });
    }
    A.menu(anker, items);
  };
  /* eine Grafik des Projekts in ein Feld verschieben: ein einziger Rückgängig-Schritt */
  A.teilVerschieben = (folieId, feld, id) => {
    const x = A.p.grafiken.find((q) => q.id === id), f = A.p.grafiken.find((q) => q.id === folieId); if (!x || !f || !kannTeil(x)) return false;
    A.commit(() => {
      const g = A.p.grafiken.find((q) => q.id === id), ziel = A.p.grafiken.find((q) => q.id === folieId);
      A.p.grafiken = A.p.grafiken.filter((q) => q.id !== id);
      ziel.teile = GS.teile(ziel).filter((t) => t.feld !== feld); g.feld = feld; delete g.platz; g.format = '16:9'; ziel.teile.push(g);
    }, { was: 'alles' });
    nachAenderung(() => A.waehleTeil(id));
    return true;
  };
  A.teilLoesen = (id) => {
    const f = GS.folieVon(A.p, id); if (!f) return false;
    A.commit(() => { const ziel = GS.folieVon(A.p, id), t = ziel.teile.find((x) => x.id === id); ziel.teile = ziel.teile.filter((x) => x.id !== id); delete t.feld; delete t.massstab; A.p.grafiken.splice(A.p.grafiken.indexOf(ziel) + 1, 0, t); }, { was: 'alles' });
    nachAenderung(() => A.waehle(id));
    A.toast(tr('Aus der Folie gelöst: jetzt eine eigene Grafik'), tr('Rückgängig'), () => A.undo());
    return true;
  };
  A.teilEntfernen = (id) => {
    const f = GS.folieVon(A.p, id); if (!f) return false;
    A.commit(() => { const ziel = GS.folieVon(A.p, id); ziel.teile = ziel.teile.filter((x) => x.id !== id); }, { was: 'alles' });
    nachAenderung(() => A.waehle(f.id));
    A.toast(tr('Teil entfernt'), tr('Rückgängig'), () => A.undo());
    return true;
  };
  /* Teil in ein anderes Feld setzen; ein dort stehender Teil tauscht den Platz */
  A.teilFeld = (id, feld) => {
    const f = GS.folieVon(A.p, id); if (!f) return;
    A.commit(() => { const ziel = GS.folieVon(A.p, id), t = ziel.teile.find((x) => x.id === id), dort = ziel.teile.find((x) => x.feld === feld); if (dort) dort.feld = t.feld; t.feld = feld; }, { was: 'alles' });
    nachAenderung();
  };
  /* Aufteilung und Feld, die einem Folienanteil entsprechen */
  A.ANTEIL_FELD = { halb: { links: ['1-1', 0], rechts: ['1-1', 1] }, zweidrittel: { links: ['2-1', 0], rechts: ['1-2', 1] }, drittel: { links: ['1-2', 0], mitte: ['1-1-1', 1], rechts: ['2-1', 1] },
    'halb-quer': { oben: ['oben-unten', 0], unten: ['oben-unten', 1] }, viertel: { 'oben-links': ['2x2', 0], 'oben-rechts': ['2x2', 1], 'unten-links': ['2x2', 2], 'unten-rechts': ['2x2', 3] } };
  /* Eine Grafik zur Folie machen: Titel, Untertitel und Kennzeichnung gehen an die Folie, die Grafik wird ihr erster Teil */
  A.zuFolie = (id, aufteilung) => {
    const g0 = A.p.grafiken.find((x) => x.id === id); if (!g0 || !kannTeil(g0)) return null;
    const fp = GS.folienPlatz(g0), lage = fp && A.ANTEIL_FELD[g0.format] ? A.ANTEIL_FELD[g0.format][fp.platz] : null;
    const f = GS.neueGrafik('folie', false);
    A.commit(() => {
      const g = A.p.grafiken.find((x) => x.id === id), i = A.p.grafiken.indexOf(g);
      f.titel = g.titel || ''; f.untertitel = g.untertitel || ''; f.fussnote = g.fussnote || ''; f.kennzeichnung = g.kennzeichnung || ''; f.format = '16:9';
      f.felder.aufteilung = GS.AUFTEILUNG[aufteilung] ? aufteilung : lage ? lage[0] : '1-1';
      g.titel = ''; g.untertitel = ''; g.fussnote = ''; g.feld = lage && !GS.AUFTEILUNG[aufteilung] ? lage[1] : 0; g.format = '16:9'; g.rahmen = 'voll'; delete g.platz;
      f.teile = [g]; A.p.grafiken[i] = f;
    }, { was: 'alles' });
    nachAenderung(() => A.waehle(f.id));
    return f.id;
  };

  /* ---------------------------------------------------------------- Galerie: Auswahl für ein Feld */
  const galerie0 = A.galerie, einfuegen0 = A.grafikenEinfuegen;
  A.galerie = (o) => { if (!(o && o.feld)) A.zielFeld = null; return galerie0(o); };
  A.grafikenEinfuegen = (keys, mitBsp) => {
    const z = A.zielFeld; A.zielFeld = null;
    const k = z && keys.map((x) => String(x)).find((x) => x.startsWith('k:') && kannTeil({ modul: x.slice(2) }));
    if (!z || !k || !A.p.grafiken.some((x) => x.id === z.folie)) return einfuegen0(keys, mitBsp);
    const g = GS.neueGrafik(k.slice(2), mitBsp); g.titel = ''; g.untertitel = '';
    A.teilEinfuegen(z.folie, z.feld, g);
  };

  /* ---------------------------------------------------------------- Bühne: Klick wählt den Teil oder füllt ein freies Feld */
  const klick0 = A.buehneKlick;
  A.buehneKlick = (e, ev) => {
    if (e && A.studio() && A.darfBearbeiten() && A.zuordnen == null) {
      const g = A.g(), liste = A.gListe();
      if (e.role === 'platzhalter' && liste && liste.modul === 'folie') { A.feldFuellen(liste.id, e.feld, (ev && ev.target && ev.target.getBoundingClientRect) ? ev.target : document.querySelector('.buehne')); return true; }
      if (e.teil && g && e.teil !== g.id) { if (liste && e.teil === liste.id) A.waehle(liste.id); else A.waehleTeil(e.teil); return true; }
    }
    return klick0(e, ev);
  };

  /* ---------------------------------------------------------------- Aktionen */
  const aktion0 = A.aktion;
  A.aktion = (act, b, ev) => {
    const g = A.g(), liste = A.gListe();
    switch (act) {
      case 'g-teil': return A.waehleTeil(b.getAttribute('data-teil'));
      case 'g-feld': { const k = b.closest('.karte-g'), id = k && k.getAttribute('data-id'); if (id && A.cur !== id) A.waehle(id); return A.feldFuellen(id, +b.getAttribute('data-feld'), b); }
      case 'feld-fuellen': return liste && A.feldFuellen(liste.id, +b.getAttribute('data-feld'), b);
      case 'teil-waehlen': return A.waehleTeil(b.getAttribute('data-teil'));
      case 'teil-folie': return liste && A.waehle(liste.id);
      case 'teil-loesen': return g && A.teilLoesen(b.getAttribute('data-teil') || g.id);
      case 'teil-entfernen': return g && A.teilEntfernen(b.getAttribute('data-teil') || g.id);
      case 'teil-feld': return g && A.teilFeld(g.id, +b.getAttribute('data-feld'));
      case 'zu-folie': return g && A.zuFolie(g.id);
    }
    return aktion0(act, b, ev);
  };

  /* ---------------------------------------------------------------- Inspektor */
  /* Abschnitt eines Teils: Feld, Größe der Inhalte, Wege zurück zur Folie */
  A.teilAbschnitt = (g) => {
    const f = GS.folieVon(A.p, g.id), n = GS.aufteilung(f).felder.length, s = GS.MASSSTAB.includes(+g.massstab) ? +g.massstab : 1;
    return '<div class="abschnitt"><h3>' + esc(tr('Teil einer Folie')) + '</h3>' +
      '<p class="hilfe" style="margin:0 0 8px">' + esc(tr('Folie: {t}', { t: f.titel || tr('(ohne Titel)') })) + '</p>' +
      '<div class="feld"><label>' + esc(tr('Feld')) + '</label><div class="feld-wahl" role="group">' + GS.range(n).map((i) => '<button type="button" class="btn klein' + (g.feld === i ? ' primaer' : '') + '" data-act="teil-feld" data-feld="' + i + '" aria-pressed="' + (g.feld === i) + '" title="' + esc(GS.teilIn(f, i) && g.feld !== i ? tr('Mit Feld {n} tauschen', { n: i + 1 }) : tr('Feld {n}', { n: i + 1 })) + '">' + (i + 1) + '</button>').join('') + '</div></div>' +
      '<div class="feld"><label for="gf-ms">' + esc(tr('Größe der Inhalte')) + '</label><select id="gf-ms" data-act-change="feld" data-pfad="massstab" data-typ="zahl">' + GS.MASSSTAB.map((k) => '<option value="' + k + '"' + (s === k ? ' selected' : '') + '>' + esc(k === 1 ? tr('100 %') : tr('{p} % (kleinste Schrift {pt} pt)', { p: Math.round(k * 100), pt: GS.fmt(10 * k, 1) })) + '</option>').join('') + '</select><div class="hilfe">' + esc(tr('Kleiner als 100 %: Es passt mehr Inhalt in das Feld, die Schrift wird entsprechend kleiner.')) + '</div></div>' +
      '<div class="liste-fuss"><button type="button" class="btn klein" data-act="teil-folie">' + esc(tr('Zur Folie')) + '</button><button type="button" class="btn klein" data-act="teil-loesen" title="' + esc(tr('Diesen Teil aus der Folie nehmen und als eigene Grafik dahinter anlegen')) + '">' + esc(tr('Aus der Folie lösen')) + '</button><button type="button" class="btn klein" data-act="teil-entfernen">' + esc(tr('Entfernen')) + '</button></div></div>';
  };
  /* Abschnitt einer Folie (ihre Felder) und Angebot an eigenständige Grafiken, zur Folie zu werden */
  A.folieAbschnitt = (g) => {
    if (!A.studio()) return '';
    if (g.modul !== 'folie') return kannTeil(g) ? '<div class="abschnitt"><h3>' + esc(tr('Mehrere Inhalte auf einer Folie')) + '</h3><p class="hilfe" style="margin:0 0 8px">' + esc(tr('Die Grafik wird Teil einer Folie mit gemeinsamem Titel; daneben stehen weitere Darstellungen oder Textblöcke.')) + '</p><button type="button" class="btn klein" data-act="zu-folie">' + esc(tr('Zu einer Folie mit mehreren Teilen machen')) + '</button></div>' : '';
    const n = GS.aufteilung(g).felder.length, ohne = GS.teile(g).filter((t) => t.feld >= n);
    return '<div class="abschnitt"><h3>' + esc(tr('Teile der Folie')) + '</h3>' + GS.range(n).map((i) => {
      const t = GS.teilIn(g, i);
      return '<div class="feld zeile"><span style="flex:1"><b>' + esc(tr('Feld {n}', { n: i + 1 })) + '</b><br><small>' + esc(t ? (t.titel ? t.titel + ' · ' : '') + mname(t.modul) : tr('frei')) + '</small></span>' +
        (t ? '<button type="button" class="btn klein" data-act="teil-waehlen" data-teil="' + esc(t.id) + '">' + esc(tr('Bearbeiten')) + '</button><button type="button" class="btn klein flach nur-ic" data-act="teil-entfernen" data-teil="' + esc(t.id) + '" title="' + esc(tr('Entfernen')) + '" aria-label="' + esc(tr('Entfernen')) + '">' + I('trash') + '</button>'
          : '<button type="button" class="btn klein" data-act="feld-fuellen" data-feld="' + i + '">' + esc(tr('Füllen …')) + '</button>') + '</div>';
    }).join('') +
      (ohne.length ? '<p class="hilfe">' + esc(GS.tn(ohne.length, '1 Teil hat in dieser Aufteilung kein Feld und wird nicht gezeigt.', '{n} Teile haben in dieser Aufteilung kein Feld und werden nicht gezeigt.')) + ' ' + ohne.map((t) => '<button type="button" class="btn klein" data-act="teil-loesen" data-teil="' + esc(t.id) + '">' + esc(tr('„{m}“ lösen', { m: mname(t.modul) })) + '</button>').join(' ') + '</p>' : '') +
      '<p class="hilfe" style="margin-top:8px">' + esc(tr('Ein Klick auf einen Teil in der Bühne wählt ihn zum Bearbeiten; der Titel der Folie gilt für alle Teile.')) + '</p></div>';
  };
  /* Texte eines Teils: Der Titel ist die Zwischenüberschrift über dem Feld */
  const inhalt0 = N.inhalt;
  N.inhalt = (g, m) => {
    const h = inhalt0(g, m);
    if (!GS.folieVon(A.p, g.id)) return h;
    return h.replace(esc(GS.t('Aussage-Titel')), esc(tr('Zwischenüberschrift'))).replace(esc(GS.t('als vollständiger Satz mit der Kernaussage')), esc(tr('kurze Überschrift über diesem Teil; Titel, Untertitel und Kennzeichnung der Folie gelten für alle Teile')));
  };
})();
