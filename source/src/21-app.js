/* vizfoo · Anwendung: Zustand, Oberfläche, Bühne, Steuerleiste, Dialoge, Speichern
   Texte der Oberfläche werden beim Zeichnen übersetzt (GS.t, GS.tn, GS.tm; siehe LANGUAGES.md), Wörterbuch: i18n/en-ui-app.js. */
'use strict';

(() => {
  const A = GS.App = {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = GS.esc;
  const I = (n, c) => GS.ikon(n, c);
  const tr = (s, p) => GS.t(s, p), tn = (n, eins, mehr, p) => GS.tn(n, eins, mehr, p);
  A.$ = $; A.$$ = $$; A.I = I;
  /* Texte, die andere Bereiche unübersetzt an Menü, Dialog oder Meldung geben: übersetzen, wenn das Wörterbuch sie kennt */
  A.tx = (s) => (typeof s === 'string' && GS.sprache !== 'de' && GS.I18N.hat(GS.sprache, s) ? GS.t(s) : s);
  /* Name und Kurztext eines Moduls in der Sprache der Oberfläche */
  A.modulName = (k) => { const m = GS.MODULE[k]; return m ? GS.tm(k, m.name) : String(k || ''); };
  A.modulKurz = (k) => { const m = GS.MODULE[k]; return m ? GS.tm(k, m.kurz) : ''; };
  /* Zahl im Format der Oberflächensprache (nicht der Grafiksprache) */
  A.zahl = (n, dec) => (A.mitInhalt ? A.mitInhalt(GS.sprache, () => GS.fmt(n, dec)) : GS.fmt(n, dec));
  /* Mac: navigator.platform oder (wo platform leer oder veraltet ist) navigator.userAgentData, wie GS.Inspektor.istMac */
  A.istMac = () => { try { const u = navigator.userAgentData; return /Mac|iPhone|iPad/i.test(navigator.platform || '') || /mac|iphone|ipad/i.test((u && u.platform) || ''); } catch (e) { return false; } };
  /* Tastenkürzel für die Anzeige: auf dem Mac ⌘ statt Strg/Ctrl (A.tasten prüft ohnehin ctrlKey oder metaKey).
     Schreibweise immer mit Pluszeichen: „Strg+S“, „Strg+Klick“, auf dem Mac „⌘+S“, „⌘+Klick“. */
  A.mac = (t) => (A.istMac() ? String(t).replace(/\b(Strg|Ctrl)(?=[+-])/g, '⌘') : t);

  /* ================================================================ Zustand */
  A.studio = () => A.cfg.modus !== 'empfaenger';
  A.darfBearbeiten = () => A.studio() || (A.cfg.stufe && A.cfg.stufe !== 'aus' && A.bearbeiten);
  A.stufeVoll = () => A.studio() || A.cfg.stufe === 'voll';
  A.T = () => GS.theme(A.p.meta.gestaltung);
  /* aktuelle Grafik; in einer Folie der gewählte Teil (A.teil), sonst die Folie selbst */
  A.gListe = () => A.p.grafiken.find((g) => g.id === A.cur) || A.p.grafiken[0] || null;
  A.g = () => { const g = A.gListe(); return (g && A.teil && GS.teile(g).find((t) => t.id === A.teil)) || g; };
  A.normalize = (p) => {
    p = p && typeof p === 'object' ? p : {};
    p.format = GS.FORMAT; p.version = 1;
    p.meta = Object.assign({ titel: 'Grafikprojekt', autor: '', klassifizierung: GS.EDITION.vorgaben.klassifizierung || 'intern', vermerk: !!GS.EDITION.vorgaben.klassifizierung, gestaltung: GS.STANDARD, abkuerzungen: '', bausteine: [] }, p.meta || {});
    /* Projekte ohne Angabe sind deutsch (Stand vor der Zweisprachigkeit) */
    if (!GS.I18N.gueltig(p.meta.sprache)) p.meta.sprache = 'de';
    const norm = (g, alsTeil) => {
      const m = GS.MODULE[g.modul]; if (alsTeil && (g.modul === 'folie' || g.modul === 'lagebild')) return null;
      if (!m) {
        /* Form aus einer neueren Fassung: Die Grafik bleibt mit allen Angaben und erscheint als Platzhalter (20d-zeichenschutz.js).
           Ergänzt wird nur, was Liste, Prüfung und Exporte überall voraussetzen. Ohne Formname ist der Eintrag unbrauchbar und entfällt. */
        if (typeof g.modul !== 'string' || !g.modul.trim()) return null;
        const o = Object.assign({}, g), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
        ['titel', 'untertitel', 'quelle', 'fussnote', 'alt'].forEach((k) => { if (typeof o[k] !== 'string') o[k] = ''; });
        ['felder', 'anpassungen', 'anim', 'interaktion', 'perioden'].forEach((k) => { o[k] = obj(o[k]); }); ['extras', 'schritte'].forEach((k) => { if (!Array.isArray(o[k])) o[k] = []; });
        if (o.daten && !(Array.isArray(o.daten.spalten) && Array.isArray(o.daten.zeilen))) delete o.daten;
        if (!o.id) o.id = GS.uid('g');
        return o;
      }
      const d = GS.neueGrafik(g.modul, false);
      const o = Object.assign(d, g);
      o.felder = o.felder || {}; o.anpassungen = o.anpassungen || {}; o.extras = Array.isArray(o.extras) ? o.extras : []; o.schritte = Array.isArray(o.schritte) ? o.schritte : [];
      o.anim = Object.assign({ tempo: 'normal', halten: 2 }, o.anim || {}); o.interaktion = Object.assign({ hinweise: true, legende: true, hervorheben: true, filter: true }, o.interaktion || {});
      if (m.daten && !o.daten) o.daten = { spalten: GS.clone(m.daten.spalten || []), zeilen: [] };
      if (!o.id) o.id = GS.uid('g');
      /* Folie: Teile sind vollständige Grafiken mit der Nummer ihres Feldes; je Feld höchstens einer */
      if (o.modul === 'folie' && !alsTeil) {
        const n = GS.aufteilung(o).felder.length, belegt = new Set();
        o.teile = (Array.isArray(o.teile) ? o.teile : []).filter((t) => t && typeof t === 'object').map((t) => norm(t, true)).filter(Boolean);
        o.teile.forEach((t) => { let f = Number.isInteger(t.feld) && t.feld >= 0 ? t.feld : 0; while (belegt.has(f)) f++; t.feld = f; belegt.add(f); });
        void n;
      } else delete o.teile;
      return o;
    };
    p.grafiken = (Array.isArray(p.grafiken) ? p.grafiken : []).filter((g) => g && typeof g === 'object').map((g) => norm(g, false)).filter(Boolean);
    p.meta.designs = (Array.isArray(p.meta.designs) ? p.meta.designs : []).filter((d) => d && typeof d.id === 'string' && d.theme && d.theme.c && Array.isArray(d.theme.series));
    /* Farben eigener Designs landen in Stilangaben der Oberfläche: alles außer Farbcodes wird durch Grau ersetzt */
    p.meta.designs.forEach((d) => { const f = (v) => (/^#[0-9a-f]{3,8}$/i.test(String(v)) ? v : '#808080'); ['c', 'series', 'seq', 'seq2', 'div', 'risk', 'status', 'grau'].forEach((k) => { const o = d.theme[k]; if (o && typeof o === 'object') Object.keys(o).forEach((q) => { o[q] = f(o[q]); }); }); });
    p.versionen = Array.isArray(p.versionen) ? p.versionen : [];
    return p;
  };
  /* Grafiken mit neuen Kennungen versehen (beim Ergänzen aus Dateien); Verweise auf Grafiken (Felder vom Typ „grafik“, etwa Kacheln
     im Lagebild) zeigen danach auf die neuen Kennungen */
  A.neueKennungen = (gs) => {
    const map = new Map();
    gs.forEach((g) => { const id = GS.uid('g'); map.set(g.id, id); g.id = id; });
    const walk = (defs, f) => {
      if (!f || typeof f !== 'object') return;
      (defs || []).forEach((d) => {
        const v = f[d.k];
        if (d.typ === 'grafik' && typeof v === 'string' && map.has(v)) f[d.k] = map.get(v);
        else if (d.typ === 'liste' && Array.isArray(v)) v.forEach((it) => walk(d.sub, it));
      });
    };
    gs.forEach((g) => { const m = GS.MODULE[g.modul]; if (m) walk(m.felder, g.felder); });
    return gs;
  };
  /* ergänzte Grafiken aus einem Projekt anderer Sprache: unveränderte Beispiel- und Wörterbuchtexte in die Sprache des Projekts bringen */
  A.inProjektsprache = (gs, von) => { const nach = GS.inhalt; if (GS.I18N.gueltig(von) && von !== nach) gs.forEach((g) => GS.I18N.grafikUebersetzen(g, von, nach)); return gs; };
  /* Beispielprojekt in der Sprache der Oberfläche: Beispiele der Module und die eigenen Texte (GS.tg) in dieser Sprache */
  /* Beispielprojekt (beim ersten Start und als Inhaltsquelle der Übersetzung): Projekte in src/examples, siehe 27-beispiele.js */
  A.beispielProjekt = (lang, id) => GS.Beispiele.bauen(lang, id);
  /* A.commit, A.undo, A.redo: siehe 21d-anschluss.js. Ein Sprachwechsel merkt sich zusätzlich die Oberflächensprache (ui: {von, nach}),
     damit Rückgängig den ganzen Wechsel zurücknimmt. */
  A.nachVerlauf = (lang) => {
    if (lang && lang !== GS.sprache && GS.I18N.gueltig(lang) && A.neuZeichnen) { GS.spracheSetzen(lang, A.studio()); A.neuZeichnen(); return; }
    A.aktualisieren('alles');
  };
  /* A.stand zählt jede Änderung: So erkennt das Speichern, ob während des Schreibens weitergearbeitet wurde */
  A.stand = 0;
  A.setDirty = (d) => { A.dirty = d; document.body.classList.toggle('ist-dirty', !!d); if (d) A.stand++; if (GS.Sicherung) { if (d) GS.Sicherung.planen(); else GS.Sicherung.erledigt(); } };
  A._t = null;
  A.aktualisieren = (was, o) => {
    o = o || {};
    if (was === 'alles') { A.thumbCache.clear(); A.listeRendern(); A.inspektorRendern(); A.ladeGrafik({ morph: false }); A.topRendern(); A.titelSetzen(); return; }
    if (was === 'liste') { A.listeRendern(); return; }
    if (was === 'keine') return;
    clearTimeout(A._t);
    A._t = setTimeout(() => {
      A.ladeGrafik({ morph: true });
      if (!o.keinInspektor) A.inspektorRendern();
      A.thumbAktualisieren(A.cur);
    }, o.sofort ? 0 : 140);
  };
  A.titelSetzen = () => { if (A.p) document.title = (A.p.meta.titel ? A.p.meta.titel + '  ·  ' : '') + (A.studio() ? GS.NAME : tr('Grafiken')); };

  /* ================================================================ Vorschaubilder */
  A.thumbCache = new Map();
  A.thumbSchluessel = (g, w) => [A.p.meta.gestaltung, GS.inhalt, GS.sprache, GS.hash(JSON.stringify(g)), A.p.grafiken.length, w || 320].join('|');
  A.thumb = async (g, w) => {
    const key = A.thumbSchluessel(g, w);
    if (A.thumbCache.has(key)) return A.thumbCache.get(key);
    let svg = ''; const fertig = GS.Zeichenschutz.merken(g);
    try { const sz = await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: A.p }); svg = GS.SVG.string(GS.endFrame(sz), A.T(), { w: w || 320, h: Math.round((w || 320) * sz.H / sz.W) }); } catch (e) { console.warn(e); } finally { fertig(); }
    if (A.thumbCache.size > 600) A.thumbCache.clear();
    A.thumbCache.set(key, svg);
    return svg;
  };
  /* Auswahlausdruck der Karte einer Grafik; Kennungen aus fremden Dateien können beliebige Zeichen enthalten */
  A.karteVon = (id) => '.karte-g[data-id="' + CSS.escape(String(id)) + '"]';
  A.thumbAktualisieren = (id) => {
    clearTimeout(A._tt);
    A._tt = setTimeout(async () => { const g = A.p.grafiken.find((x) => x.id === id); if (!g) return; const svg = await A.thumb(g); const el = $(A.karteVon(id) + ' .vorschau'); if (el) el.innerHTML = svg; }, 500);
  };

  /* ================================================================ Grundgerüst */
  /* Logo der Edition (SVG ohne Abmessungen); ohne Logo ein neutrales Zeichen */
  A.logo = () => String(GS.EDITION.logo || '<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="currentColor"/></svg>').trim().replace(/^<svg\b([^>]*)>/, '<svg class="logo"$1 aria-hidden="true">');
  /* Feste Texte des Grundgerüsts tragen ihren deutschen Text in data-tx (Inhalt), data-tx-aria und data-tx-title; A.shellTexte übersetzt sie */
  A.shell = () => {
    const app = $('#app'); app.removeAttribute('aria-busy');
    if (!A.studio()) document.body.classList.add('empf');
    app.innerHTML =
      '<a class="sprung" href="#gs-buehne" data-tx="Zur Grafik springen"></a>' + (A.studio() ? '<a class="sprung" href="#gs-inspektor" data-tx="Zu den Eigenschaften springen"></a>' : '') +
      '<header class="tb" role="banner"></header>' +
      '<main class="haupt' + (A.studio() ? '' : ' ohne-links ohne-rechts') + '">' +
        '<nav class="links" data-tx-aria="Grafiken"><div class="links-kopf"><span><span data-tx="Grafiken"></span> <span class="anz"></span></span><button class="btn klein flach" data-act="auswahl-modus" aria-pressed="false" data-tx-aria="Mehrere Grafiken auswählen" data-tx-title="Mehrere Grafiken auswählen (auch mit Strg+Klick und Umschalt+Klick)">' + I('checkbox') + '<span class="bt" data-tx="Auswählen"></span></button></div><div class="liste" role="listbox" aria-multiselectable="true" data-tx-aria="Grafiken"></div><div class="links-fuss"></div></nav>' +
        '<section class="mitte" id="gs-buehne" tabindex="-1" data-tx-aria="Bühne">' +
          (A.studio() ? '<select class="sel schmal-wahl" data-act-change="wahl" data-tx-aria="Grafik wählen"></select>' : '') +
          '<div class="buehne-leiste"></div>' +
          '<div class="buehne"></div>' +
          '<div class="leiste" role="toolbar" data-tx-aria="Steuerleiste"></div>' +
        '</section>' +
        '<aside class="rechts" id="gs-inspektor" tabindex="-1" data-tx-aria="Eigenschaften"><div class="reiter" role="tablist"></div><div class="inspektor"></div></aside>' +
      '</main><div class="toast" role="status" aria-live="polite"></div>';
    A.shellTexte();
    A.topRendern();
    A.player = new GS.Player($('.buehne'), {
      projekt: () => A.p, theme: () => A.p.meta.gestaltung, platzhalter: () => A.studio(),
      status: () => A.leisteAktualisieren(), zeit: () => A.leisteZeit(),
      klick: (e, ev) => A.buehneKlick(e, ev), doppelklick: (e, ev) => A.direktBearbeiten(e, ev), drueck: (e, ev) => A.ziehenStart(e, ev),
      bearbeiten: () => A.darfBearbeiten(), wechsle: (id) => { A.waehle(id); }, nachZeichnen: () => A.auswahlZeichnen(),
      freigegeben: () => { A.thumbCache.clear(); A.listeRendern(); A.leisteRendern(); }
    });
    A.buehneLeisteRendern(); A.leisteRendern(); A.listeRendern(); A.inspektorRendern();
    document.addEventListener('click', A.globalKlick);
    document.addEventListener('keydown', A.tasten);
    window.addEventListener('beforeunload', (e) => { if (A.dirty && (A.studio() || A.bearbeiten)) { e.preventDefault(); e.returnValue = ''; } });
  };
  A.shellTexte = () => {
    const app = $('#app'); if (!app) return;
    $$('[data-tx]', app).forEach((n) => { n.textContent = tr(n.getAttribute('data-tx')); });
    $$('[data-tx-aria]', app).forEach((n) => n.setAttribute('aria-label', tr(n.getAttribute('data-tx-aria'))));
    $$('[data-tx-title]', app).forEach((n) => n.setAttribute('title', A.mac(tr(n.getAttribute('data-tx-title')))));
  };
  A.topRendern = () => {
    const tb = $('.tb'); if (!tb) return;
    const pr = A.pruefZahl || { f: 0, w: 0 }, sk = A.sprachKnopf ? A.sprachKnopf() : '';
    if (A.studio()) {
      tb.innerHTML = '<div class="brand">' + A.logo() + '<span>' + esc(GS.NAME) + '</span><small>' + GS.VERSION + '</small></div>' +
        '<span class="dirty" title="' + esc(tr('Ungespeicherte Änderungen')) + '"></span><input class="titel-ein" aria-label="' + esc(tr('Projekttitel')) + '" value="' + esc(A.p.meta.titel) + '" data-pfad-meta="titel">' +
        '<div class="tb-gruppe"><button class="btn flach" data-act="neu" title="' + esc(tr('Neue Grafik aus der Modulbibliothek')) + '">' + I('plus') + esc(tr('Neu')) + '</button><button class="btn flach" data-act="copilot" title="' + esc(tr('Inhalte mit {a} erzeugen: Auftrag für Copilot oder eine andere Chat-KI kopieren, Antwort einfügen', { a: GS.ASSISTENT })) + '">' + I('chatbot') + esc(tr('KI-Assistent')) + '</button></div>' +
        '<div class="tb-gruppe"><button class="btn flach nur-ic" data-act="undo" title="' + esc(A.mac(tr('Rückgängig (Strg+Z)'))) + '" aria-label="' + esc(tr('Rückgängig')) + '">' + I('undo') + '</button><button class="btn flach nur-ic" data-act="redo" title="' + esc(A.mac(tr('Wiederholen (Strg+Y)'))) + '" aria-label="' + esc(tr('Wiederholen')) + '"><span style="display:inline-flex;transform:scaleX(-1)">' + I('undo') + '</span></button></div>' +
        '<div class="tb-gruppe"><button class="btn flach" data-act="ansicht" title="' + esc(tr('Bereiche ein- oder ausblenden')) + '" aria-haspopup="menu">' + I('layers') + esc(tr('Ansicht')) + '</button>' + GS.Design.knopf() + '</div>' +
        '<div class="tb-luecke"></div>' +
        '<button class="btn flach" data-act="pruefung" title="' + esc(A.pruefTitel()) + '">' + I('confirm-circle') + esc(tr('Prüfung')) + ' <span class="zahl-badge ' + (pr.f ? 'f' : pr.w ? 'w' : '') + '">' + (pr.f + pr.w) + '</span></button>' +
        '<button class="btn" data-act="export">' + I('download') + esc(tr('Exportieren')) + '</button>' +
        '<button class="btn" data-act="praes" title="' + esc(tr('Präsentieren (F5)')) + '">' + I('play') + esc(tr('Präsentieren')) + '</button>' +
        '<button class="btn primaer" data-act="speichern" title="' + esc(A.mac(tr('Datei mit aktuellem Stand speichern (Strg+S)'))) + '">' + I('save') + esc(tr('Speichern')) + '</button>' +
        sk +
        '<button class="btn flach nur-ic" data-act="mehr" title="' + esc(tr('Weitere Funktionen')) + '" aria-label="' + esc(tr('Weitere Funktionen')) + '" aria-haspopup="menu">' + I('more-functions') + '</button>';
    } else {
      const gs = A.empfGrafiken();
      tb.innerHTML = '<div class="brand">' + A.logo() + '<span>' + esc(A.p.meta.titel || tr('Grafiken')) + '</span></div>' + (A.bearbeiten ? '<span class="dirty" title="' + esc(tr('Ungespeicherte Änderungen')) + '"></span>' : '') +
        (gs.length > 1 ? '<select class="sel empf-wahl" aria-label="' + esc(tr('Grafik wählen')) + '" data-act-change="wahl">' + gs.map((g, i) => '<option value="' + esc(g.id) + '"' + (g.id === A.cur ? ' selected' : '') + '>' + (i + 1) + '  ' + esc(g.titel || A.modulName(g.modul)) + '</option>').join('') + '</select>' : '') +
        '<div class="tb-luecke"></div>' +
        '<button class="btn flach" data-act="datentabelle">' + I('table') + esc(tr('Datentabelle')) + '</button>' +
        '<button class="btn flach" data-act="export">' + I('download') + esc(tr('Exportieren')) + '</button>' +
        (A.cfg.stufe && A.cfg.stufe !== 'aus' ? '<button class="btn' + (A.bearbeiten ? ' an' : '') + '" data-act="bearbeiten" aria-pressed="' + !!A.bearbeiten + '">' + I('pen') + esc(tr('Bearbeiten')) + '</button>' : '') +
        '<button class="btn" data-act="praes">' + I('play') + esc(tr('Präsentieren')) + '</button>' +
        (A.bearbeiten ? '<button class="btn primaer" data-act="speichern">' + I('save') + esc(tr('Speichern')) + '</button>' : '') + sk;
    }
    A.beschriften(tb);
  };
  /* Beschriftungen in Knöpfen in span.bt fassen, damit schmale Fenster nur Symbole zeigen; der Name bleibt als aria-label erhalten */
  A.beschriften = (root) => {
    root.querySelectorAll('.btn').forEach((b) => {
      [...b.childNodes].forEach((n) => { if (n.nodeType === 3 && n.textContent.trim()) { const sp = document.createElement('span'); sp.className = 'bt'; sp.textContent = n.textContent; b.replaceChild(sp, n); } });
      const t = b.querySelector('.bt'); if (t && !b.getAttribute('aria-label')) b.setAttribute('aria-label', (t.textContent + ' ' + ((b.querySelector('.zahl-badge') || {}).textContent || '')).trim());
      if (t && !b.getAttribute('title')) b.setAttribute('title', t.textContent.trim());
    });
  };
  /* Bereiche der Oberfläche, einzeln ein- und ausblendbar (Menü „Ansicht“); der Zustand wird mit der Datei gespeichert (cfg.paneele).
     Bezeichnungen bleiben deutsch und werden im Menü übersetzt. */
  A.PANEELE = [['links', 'Grafikliste', 'Liste aller Grafiken links'], ['rechts', 'Eigenschaften', 'Reiter Inhalt, Daten, Schritte, Element, Grafik und Prüfung rechts'], ['einfuegen', 'Einfügen-Leiste', 'Elemente, Lesefassung über der Bühne'],
    ['steuerung', 'Steuerleiste', 'Abspielen und Schritte unter der Bühne'], ['zeit', 'Zeitleiste', 'Schieberegler in der Steuerleiste'], ['unterschrift', 'Bildunterschrift', 'Text des aktuellen Schritts']];
  A.paneele = { links: true, rechts: true, einfuegen: true, steuerung: true, zeit: true, unterschrift: true };
  A.paneeleSetzen = () => {
    const h = $('.haupt'), m = $('.mitte'); if (!h || !A.studio()) return;
    h.classList.toggle('ohne-links', !A.paneele.links); h.classList.toggle('ohne-rechts', !A.paneele.rechts);
    if (m) ['einfuegen', 'steuerung', 'zeit', 'unterschrift'].forEach((k) => m.classList.toggle('ohne-' + k, !A.paneele[k]));
    setTimeout(() => A.player && A.player.einpassen(), 30);
  };
  A.paneelUmschalten = (k, an) => { A.paneele[k] = an == null ? !A.paneele[k] : !!an; A.cfg.paneele = Object.assign({}, A.paneele); A.paneeleSetzen(); A.buehneLeisteRendern(); };
  A.ansichtMenu = () => [tr('Bereiche einblenden')].concat(A.PANEELE.map((p) => [tr(p[1]), tr(p[2]), () => A.paneelUmschalten(p[0]), !!A.paneele[p[0]]]),
    ['-', [tr('Alle einblenden'), '', () => { A.PANEELE.forEach((p) => (A.paneele[p[0]] = true)); A.paneelUmschalten('links', true); }], [tr('Nur die Bühne'), tr('alle Bereiche ausblenden'), () => { A.PANEELE.forEach((p) => (A.paneele[p[0]] = false)); A.paneelUmschalten('links', false); }]]);
  A.empfGrafiken = () => (A.cfg.grafiken ? A.cfg.grafiken.map((id) => A.p.grafiken.find((g) => g.id === id)).filter(Boolean) : A.p.grafiken);

  /* ================================================================ Liste */
  A._lseq = 0;
  /* Auswahl der Grafik in schmalen Fenstern, dort ist die Liste ausgeblendet */
  A.schmalWahl = () => { const s = $('.schmal-wahl'); if (s) s.innerHTML = A.p.grafiken.map((g, i) => '<option value="' + esc(g.id) + '"' + (g.id === A.cur ? ' selected' : '') + '>' + (i + 1) + '  ' + esc(g.titel || A.modulName(g.modul)) + '</option>').join(''); };
  A.listeRendern = async () => {
    const l = $('.liste'); if (!l || !A.studio()) return;
    const seq = ++A._lseq;
    $('.links-kopf .anz').textContent = A.p.grafiken.length; A.schmalWahl();
    [...A.auswahl].forEach((id) => { if (!A.p.grafiken.some((g) => g.id === id)) A.auswahl.delete(id); });
    A.auswahlZeigen(true);
    l.innerHTML = A.p.grafiken.map((g, i) => {
      const an = A.auswahl.has(g.id);
      return '<div class="karte-g' + (g.id === A.cur ? ' aktiv' : '') + (an ? ' markiert' : '') + '" data-id="' + esc(g.id) + '" tabindex="' + (g.id === A.cur || (i === 0 && !A.p.grafiken.some((x) => x.id === A.cur)) ? 0 : -1) + '" role="option" aria-selected="' + an + '" aria-label="' + esc(tr('Grafik {n}: {t}', { n: i + 1, t: g.titel || A.modulName(g.modul) })) + '">' +
        '<div class="vorschau"></div><span class="nr">' + (i + 1) + '</span><input type="checkbox" class="wahl" tabindex="-1" aria-hidden="true"' + (an ? ' checked' : '') + '>' +
        '<div class="akt"><button data-act="g-hoch" title="' + esc(tr('Nach oben')) + '" aria-label="' + esc(tr('Nach oben')) + '">' + I('chevron-small-top') + '</button><button data-act="g-runter" title="' + esc(tr('Nach unten')) + '" aria-label="' + esc(tr('Nach unten')) + '">' + I('chevron-small-bottom') + '</button><button data-act="g-dupl" title="' + esc(tr('Duplizieren')) + '" aria-label="' + esc(tr('Duplizieren')) + '">' + I('duplicate') + '</button><button data-act="g-loeschen" title="' + esc(tr('Löschen')) + '" aria-label="' + esc(tr('Löschen')) + '">' + I('trash') + '</button></div>' +
        '<div class="t">' + esc(g.titel || tr('(ohne Titel)')) + '</div><div class="m">' + esc(A.modulName(g.modul)) + '</div>' + (A.teileHtml ? A.teileHtml(g) : '') + '</div>';
    }).join('');
    /* Vorschaubilder nacheinander; ein neueres Zeichnen der Liste gewinnt (sonst landen alte Bilder in neuen Karten) */
    for (const g of A.p.grafiken.slice()) {
      if (seq !== A._lseq) return;
      if (!$(A.karteVon(g.id) + ' .vorschau', l)) continue;
      const svg = await A.thumb(g);
      if (seq !== A._lseq) return;
      const el = $(A.karteVon(g.id) + ' .vorschau', l); if (el) el.innerHTML = svg;
    }
  };
  /* ================================================================ Mehrfachauswahl in der Liste */
  A.auswahl = new Set(); A.auswahlModus = false; A.auswahlAnker = null;
  A.auswahlIds = () => A.p.grafiken.filter((g) => A.auswahl.has(g.id)).map((g) => g.id);
  A.auswahlZeigen = (neuZeichnen) => {
    const links = $('.links'), fuss = $('.links-fuss'), mk = $('[data-act="auswahl-modus"]'); if (!links || !fuss) return;
    links.classList.toggle('waehlen', A.auswahlModus || A.auswahl.size > 0);
    if (mk) { mk.setAttribute('aria-pressed', String(A.auswahlModus)); mk.classList.toggle('an', A.auswahlModus); }
    $$('.karte-g').forEach((k) => { const an = A.auswahl.has(k.getAttribute('data-id')); k.classList.toggle('markiert', an); k.setAttribute('aria-selected', String(an)); const c = $('.wahl', k); if (c) c.checked = an; });
    const n = A.auswahl.size, art = n ? 'leiste' : (A.auswahlModus ? 'hilfe' : 'neu');
    if (!neuZeichnen && fuss.getAttribute('data-art') === art && art !== 'leiste') return;
    fuss.setAttribute('data-art', art);
    fuss.innerHTML = n ? '<div class="wahl-leiste" role="region" aria-label="' + esc(tr('Auswahl')) + '"><div class="wahl-zahl"><span>' + tr('{n} ausgewählt', { n: '<b>' + esc(tn(n, '1 Grafik', '{n} Grafiken')) + '</b>' }) + '</span><button class="btn klein flach" data-act="auswahl-alle">' + esc(tr('Alle')) + '</button><button class="btn klein flach" data-act="auswahl-leeren">' + esc(tr('Aufheben')) + '</button></div>' +
        '<button class="btn primaer" data-act="sammel">' + I('pen') + esc(tr('Gemeinsam ändern')) + '</button><div class="wahl-zeile"><button class="btn klein" data-act="auswahl-export">' + I('download') + esc(tr('Exportieren')) + '</button><button class="btn klein gefahr" data-act="auswahl-loeschen">' + I('trash') + esc(tr('Löschen')) + '</button></div></div>'
      : (A.auswahlModus ? '<p class="wahl-hilfe">' + esc(tr('Klicken Sie Grafiken an, um sie auszuwählen. Umschalt+Klick wählt einen Bereich.')) + '</p>' : '<button class="btn primaer" data-act="neu">' + I('plus') + esc(tr('Neue Grafik')) + '</button>');
  };
  A.auswahlUmschalten = (id) => { if (A.auswahl.has(id)) A.auswahl.delete(id); else A.auswahl.add(id); A.auswahlAnker = id; A.auswahlZeigen(); };
  A.auswahlBereich = (id) => {
    const ids = A.p.grafiken.map((g) => g.id), a = ids.indexOf(A.auswahlAnker || A.cur), b = ids.indexOf(id); if (b < 0) return;
    const v = a < 0 ? b : Math.min(a, b), z = a < 0 ? b : Math.max(a, b); for (let i = v; i <= z; i++) A.auswahl.add(ids[i]);
    A.auswahlAnker = id; A.auswahlZeigen();
  };
  A.auswahlAlle = () => { A.p.grafiken.forEach((g) => A.auswahl.add(g.id)); A.auswahlZeigen(); };
  A.auswahlLeeren = () => { A.auswahl.clear(); A.auswahlAnker = null; A.auswahlZeigen(); };
  A.auswahlLoeschen = () => {
    const ids = A.auswahlIds(); if (!ids.length) return;
    if (ids.length >= A.p.grafiken.length) return A.toast(tr('Mindestens eine Grafik muss bleiben'));
    const kachel = A.verweiseAuf(ids, ids).length;
    A.dialog({ titel: tn(ids.length, '1 Grafik löschen?', '{n} Grafiken löschen?'), schmal: true, inhalt: '<p>' + esc(tr('Die ausgewählten Grafiken werden aus dem Projekt entfernt. Sie können das mit „Rückgängig“ zurücknehmen.')) + '</p>' +
      (kachel ? '<p>' + esc(tr('Kacheln im Lagebild, die auf diese Grafiken zeigen, werden ebenfalls entfernt.')) + '</p>' : ''),
      knoepfe: [[tr('Abbrechen'), null], [tr('Löschen'), () => {
        let k = 0;
        A.commit(() => { A.p.grafiken = A.p.grafiken.filter((g) => !ids.includes(g.id)); k = A.verweiseEntfernen(ids); if (ids.includes(A.cur)) A.cur = A.p.grafiken[0].id; }, { was: 'alles' });
        A.auswahlModus = false; A.auswahlLeeren();
        A.toast(k ? tr('{g} gelöscht, {k} im Lagebild entfernt', { g: tn(ids.length, '1 Grafik', '{n} Grafiken'), k: tn(k, '1 Kachel', '{n} Kacheln') }) : tn(ids.length, '1 Grafik gelöscht', '{n} Grafiken gelöscht'), tr('Rückgängig'), () => A.undo());
      }, true]] });
  };
  /* Verweise auf Grafiken (Felder vom Typ „grafik“, auch in Listen wie den Kacheln im Lagebild): verweiseAuf(ids, ohne) nennt die
     Grafiken mit Verweisen auf ids (ohne die Grafiken in ohne), verweiseEntfernen(ids) entfernt sie (innerhalb eines A.commit) und liefert
     die Zahl der entfernten Einträge. Im Lagebild fallen danach leere Zeilen und Spalten weg, wenn alle Kacheln feste Positionen haben. */
  A.verweiseAuf = (ids, ohne) => {
    const weg = new Set(ids), aus = new Set(ohne || []);
    return A.p.grafiken.filter((g) => !aus.has(g.id) && ((GS.MODULE[g.modul] || {}).felder || []).some((d) => {
      const v = (g.felder || {})[d.k];
      if (d.typ === 'grafik') return weg.has(v);
      return d.typ === 'liste' && Array.isArray(v) && v.some((it) => it && (d.sub || []).some((s) => s.typ === 'grafik' && weg.has(it[s.k])));
    }));
  };
  A.verweiseEntfernen = (ids) => {
    const weg = new Set(ids); let n = 0;
    A.p.grafiken.forEach((g) => {
      const m = GS.MODULE[g.modul]; if (!m || !g.felder) return;
      (m.felder || []).forEach((d) => {
        const v = g.felder[d.k];
        if (d.typ === 'grafik' && weg.has(v)) { g.felder[d.k] = ''; n++; return; }
        if (d.typ !== 'liste' || !Array.isArray(v)) return;
        const gk = (d.sub || []).filter((s) => s.typ === 'grafik').map((s) => s.k); if (!gk.length) return;
        const rest = v.filter((it) => !(it && gk.some((k) => weg.has(it[k]))));
        if (rest.length === v.length) return;
        n += v.length - rest.length; g.felder[d.k] = rest;
        if (g.modul === 'lagebild' && d.k === 'kacheln') {
          A.rasterVerdichten(g.felder, v);
          /* Schritt je Kachel (Schritt 0 ist der Überblick): Bildunterschrift und Zuordnungen der entfernten Kachel fallen mit weg */
          if ((g.schrittplan || 'kachel') === 'kachel') v.map((it, i) => (rest.includes(it) ? -1 : i + 1)).filter((k) => k > 0).reverse().forEach((k) => A.schrittWeg(g, k));
        }
      });
    });
    return n;
  };
  /* Schritt k einer Grafik streichen: spätere Schritte rücken vor, Elemente und Zusatzelemente des Schritts gehören dann zum vorigen */
  A.schrittWeg = (g, k) => {
    if (Array.isArray(g.schritte) && k < g.schritte.length) g.schritte.splice(k, 1);
    const vor = (s) => (typeof s === 'number' && s >= k ? Math.max(0, s - 1) : s);
    Object.keys(g.anpassungen || {}).forEach((id) => { const x = g.anpassungen[id]; if (x && typeof x.schritt === 'number' && x.schritt >= k) g.anpassungen[id] = Object.assign({}, x, { schritt: vor(x.schritt) }); });
    (g.extras || []).forEach((x) => { if (x) x.schritt = vor(x.schritt); });
  };
  /* Zeilen und Spalten, die erst durch das Entfernen von Kacheln leer wurden, fallen weg (nur bei festen Positionen aller Kacheln) */
  A.rasterVerdichten = (f, vorher) => {
    const kl = f.kacheln || [], z = (v) => Math.round(GS.num(v)), fest = (l) => l.every((k) => k && z(k.spalte) >= 1 && z(k.zeile) >= 1);
    if (!kl.length || !fest(kl) || !fest(vorher || [])) return;
    [['zeile', 'hoehe', 'zeilen'], ['spalte', 'breite', 'spalten']].forEach(([pos, groesse, anzahl]) => {
      const belegt = (l) => { const s = new Set(); l.forEach((k) => { const a = z(k[pos]), b = Math.max(1, z(k[groesse]) || 1); for (let i = a; i < a + b; i++) s.add(i); }); return s; };
      const jetzt = belegt(kl), leer = [...belegt(vorher)].filter((i) => !jetzt.has(i)).sort((x, y) => x - y);
      if (!leer.length) return;
      kl.forEach((k) => { const a = z(k[pos]); k[pos] = a - leer.filter((i) => i < a).length; });
      f[anzahl] = Math.max(1, (z(f[anzahl]) || 1) - leer.length);
    });
  };
  A.waehle = (id, ohneMorph) => {
    if (!A.p.grafiken.find((g) => g.id === id)) return;
    A.cur = id; A.sel = null; A.zuordnen = null;
    $$('.karte-g').forEach((k) => k.classList.toggle('aktiv', k.getAttribute('data-id') === id));
    A.aktivZeigen();
    A.ladeGrafik({ morph: false, neu: true });
    A.inspektorRendern();
    const w = $('.empf-wahl'); if (w) w.value = id;
    void ohneMorph;
  };
  /* aktuelle Karte in der Liste sichtbar machen (etwa nach dem Einfügen mehrerer Grafiken) */
  A.aktivZeigen = () => { const k = $('.liste .karte-g.aktiv'); if (k && k.scrollIntoView) k.scrollIntoView({ block: 'nearest' }); };
  A.ladeGrafik = async (o) => {
    o = o || {};
    const g = A.g(); if (!g) { await A.player.laden(null); A.leisteRendern(); return; }
    await A.player.laden(g, { morph: o.morph, schritt: o.neu ? (A.studio() ? 999 : 0) : undefined });
    A.leisteRendern();
    A.pruefenLeicht();
  };

  /* ================================================================ Bühnenleiste (Einfügen) */
  /* Titel der Knöpfe als ganze Sätze im Wörterbuch; neue Arten ohne Eintrag fallen auf „{t} einfügen“ zurück */
  A.EXTRA_TITEL = { text: 'Text einfügen', hinweisfeld: 'Hinweisfeld einfügen', rechteck: 'Rechteck einfügen', markierung: 'Markierung (Rahmen) einfügen', kreis: 'Kreis einfügen', linie: 'Linie einfügen', pfeil: 'Pfeil einfügen', symbol: 'Symbol einfügen' };
  A.buehneLeisteRendern = () => {
    const b = $('.buehne-leiste'); if (!b) return;
    if (!A.darfBearbeiten() || !A.stufeVoll()) { b.innerHTML = ''; b.hidden = !A.studio(); if (!A.studio()) return; }
    b.hidden = false;
    b.innerHTML = '<span class="lbl">' + esc(tr('Einfügen')) + '</span>' + GS.EXTRA_TYPEN.map((t) => '<button class="btn klein flach" data-act="extra" data-typ="' + t[0] + '" title="' + esc(A.EXTRA_TITEL[t[0]] ? tr(A.EXTRA_TITEL[t[0]]) : tr('{t} einfügen', { t: tr(t[1]) })) + '">' + I({ text: 'pen', hinweisfeld: 'speech-bubble', rechteck: 'artboard', markierung: 'center', kreis: 'circle-chart', linie: 'minus', pfeil: 'arrow-right', symbol: 'image' }[t[0]]) + esc(tr(t[1].replace(' (Rahmen)', ''))) + '</button>').join('') +
      '<span class="tb-luecke"></span><button class="btn klein flach" data-act="lesefassung" title="' + esc(tr('Scroll-Lesefassung ansehen')) + '">' + I('scroll') + esc(tr('Lesefassung')) + '</button>' +
      '<button class="btn klein flach nur-ic" data-act="paneel" data-p="links" aria-pressed="' + !A.paneele.links + '" title="' + esc(tr('Grafikliste ein- oder ausblenden')) + '" aria-label="' + esc(tr('Grafikliste ein- oder ausblenden')) + '">' + I('collapse-left') + '</button>' +
      '<button class="btn klein flach nur-ic" data-act="paneel" data-p="rechts" aria-pressed="' + !A.paneele.rechts + '" title="' + esc(tr('Eigenschaften ein- oder ausblenden')) + '" aria-label="' + esc(tr('Eigenschaften ein- oder ausblenden')) + '">' + I('collapse-right') + '</button>';
    A.beschriften(b);
  };

  /* ================================================================ Steuerleiste */
  A.TEMPI = [['ruhig', 'Tempo ruhig'], ['normal', 'Tempo normal'], ['zuegig', 'Tempo zügig']];
  A.leisteRendern = () => {
    const l = $('.leiste'); if (!l || !A.player) return;
    const g = A.g(), pl = A.player, inf = pl.info(), hatPer = g && GS.MODULE[g.modul] && (GS.MODULE[g.modul].perioden || g.modul === 'lagebild') && GS.perioden(g).length > 1;
    l.innerHTML = '<div class="knoepfe">' +
      '<button class="btn klein nur-ic" data-act="p-anfang" title="' + esc(tr('Zum Anfang (Pos1)')) + '" aria-label="' + esc(tr('Zum Anfang')) + '">' + I('to-the-start') + '</button>' +
      '<button class="btn klein nur-ic" data-act="p-zurueck" title="' + esc(tr('Schritt zurück (Pfeil links)')) + '" aria-label="' + esc(tr('Schritt zurück')) + '">' + I('chevron-small-left') + '</button>' +
      '<button class="btn klein primaer" data-act="p-play" style="min-width:110px;justify-content:center">' + (inf.playing ? I('pause') + esc(tr('Pause')) : I('play') + esc(tr('Abspielen'))) + '</button>' +
      '<button class="btn klein nur-ic" data-act="p-weiter" title="' + esc(tr('Nächster Schritt (Pfeil rechts)')) + '" aria-label="' + esc(tr('Nächster Schritt')) + '">' + I('chevron-small-right') + '</button>' +
      '<button class="btn klein nur-ic" data-act="p-ende" title="' + esc(tr('Zum Ende (Ende)')) + '" aria-label="' + esc(tr('Zum Ende')) + '">' + I('to-the-end') + '</button></div>' +
      '<div class="schritte' + (((pl.pp ? inf.perioden : inf.steps) || []).length > 3 ? ' viele' : '') + '" role="tablist" aria-label="' + esc(pl.pp ? tr('Perioden') : tr('Schritte')) + '">' + (pl.pp ? inf.perioden.map((p, i) => '<button class="schritt-chip periode' + (i === inf.pi ? ' aktiv' : '') + '" data-act="p-periode" data-i="' + i + '" title="' + esc(p) + '"><span class="n">' + esc(p) + '</span></button>').join('') : (inf.steps || []).map((s, i) => '<button class="schritt-chip' + (i === inf.k ? ' aktiv' : '') + '" role="tab" aria-selected="' + (i === inf.k) + '" data-act="p-schritt" data-k="' + i + '" title="' + esc(s.titel) + '"><span class="n">' + (i + 1) + '</span><span class="t">' + esc(s.titel) + '</span></button>').join('')) + '</div>' +
      '<div class="rechts-k">' +
        (hatPer ? '<select class="sel klein" data-act-change="modus" aria-label="' + esc(tr('Abspielart')) + '"><option value="schritte"' + (pl.modus === 'schritte' ? ' selected' : '') + '>' + esc(tr('Schritte')) + '</option><option value="perioden"' + (pl.modus === 'perioden' ? ' selected' : '') + '>' + esc(tr('Zeitregler')) + '</option></select>' : '') +
        '<select class="sel klein" data-act-change="tempo" aria-label="' + esc(tr('Tempo')) + '"' + (g ? '' : ' disabled') + '>' + A.TEMPI.map((t) => '<option value="' + t[0] + '"' + ((g && g.anim && g.anim.tempo) === t[0] ? ' selected' : '') + '>' + esc(tr(t[1])) + '</option>').join('') + '</select>' +
        '<label class="btn klein flach" title="' + esc(tr('Schleife')) + '"><input type="checkbox" data-act-change="schleife"' + (A.schleife ? ' checked' : '') + '> ' + esc(tr('Schleife')) + '</label>' +
      '</div>' +
      '<div class="zeit"><input type="range" min="0" max="1000" value="0" aria-label="' + esc(tr('Zeitleiste')) + '" data-act-input="zeit"><span class="t"></span></div>' +
      '<div class="untertitel-vorschau"></div>';
    A.leisteZeit(); A.leisteText();
  };
  A.leisteAktualisieren = () => {
    const l = $('.leiste'); if (!l) return;
    const inf = A.player.info();
    const pb = $('[data-act="p-play"]', l); if (pb) pb.innerHTML = inf.playing ? I('pause') + esc(tr('Pause')) : I('play') + esc(tr('Abspielen'));
    const chips = $$('.schritt-chip', l);
    if (A.player.pp) chips.forEach((c, i) => c.classList.toggle('aktiv', i === inf.pi));
    else { if (chips.length !== (inf.steps || []).length) return A.leisteRendern(); chips.forEach((c, i) => { c.classList.toggle('aktiv', i === inf.k); c.setAttribute('aria-selected', i === inf.k); }); const a = chips[inf.k]; if (a && a.scrollIntoView && !inf.playing) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    A.leisteZeit(); A.leisteText();
    if (A.tab === 'schritte') $$('.schritt-ed').forEach((n) => n.classList.toggle('aktiv', +n.getAttribute('data-k') === inf.k));
  };
  A.leisteZeit = () => {
    const r = $('.leiste input[type=range]'), t = $('.leiste .zeit .t'); if (!r) return;
    const inf = A.player.info(); r.value = inf.dauer ? Math.round(inf.t / inf.dauer * 1000) : 0;
    t.textContent = tr('{t} von {d} s', { t: A.zahl(inf.t, 1), d: A.zahl(inf.dauer, 1) });
  };
  A.leisteText = () => { const u = $('.untertitel-vorschau'); if (!u) return; const inf = A.player.info(); const s = (inf.steps || [])[inf.k]; u.textContent = A.player.pp ? tr('Periode: {p}', { p: inf.periode || '' }) : (s && s.text ? tr('Bildunterschrift: {t}', { t: s.text }) : ''); };

  /* ================================================================ Bühne: Auswahl, Ziehen, Direktbearbeitung */
  A.wurzel = (id) => {
    const ids = A.player.byId; if (!ids) return id;
    const parts = String(id).split(/(?=[:\/])/); let cur = '';
    for (let i = 0; i < parts.length; i++) { cur += parts[i]; if (ids.has(cur) && cur !== id) return cur; }
    return id;
  };
  A.buehneKlick = (e, ev) => {
    if (!A.darfBearbeiten()) return false;
    if (A.zuordnen != null && e) {
      /* Meldung mit dem lesbaren Namen des Elements (wie im Reiter „Element“), nicht mit der internen Kennung */
      const id = A.wurzel(e.id), k = A.zuordnen, g0 = A.g(), el = (A.player.byId && A.player.byId.get(id)) || e;
      const name = (GS.Inspektor && GS.Inspektor.elementName ? GS.Inspektor.elementName(g0, el, id) : '') || '';
      A.commit(() => { const g = A.g(); g.anpassungen[id] = Object.assign({}, g.anpassungen[id], { schritt: k }); });
      A.toast(name ? tr('Element „{e}“ dem Schritt {n} zugeordnet', { e: name, n: k + 1 }) : tr('Element dem Schritt {n} zugeordnet', { n: k + 1 }));
      return true;
    }
    if (e && (e.legende != null || e.schieber) && !ev.altKey) return false;
    A.sel = e ? (ev.altKey ? e.id : A.wurzel(e.id)) : null;
    A.auswahlZeichnen();
    if (A.tab === 'element' || A.sel) { if (A.tab !== 'element' && A.sel && A.autoElement !== false) A.tab = 'element'; A.inspektorRendern(); }
    return !!e;
  };
  A.selEl = () => (A.sel && A.player.fr ? (A.player.fr.items.find((x) => x.e.id === A.sel) || {}).e || A.player.byId.get(A.sel) : null);
  A.auswahlZeichnen = () => {
    const over = A.player && A.player.ansicht.over; if (!over) return;
    over.innerHTML = '';
    if (!A.sel || !A.darfBearbeiten()) return;
    const els = A.player.fr ? A.player.fr.items.map((x) => x.e).filter((e) => e.id === A.sel || e.id.indexOf(A.sel + ':') === 0 || e.id.indexOf(A.sel + '/') === 0) : [];
    if (!els.length) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    els.forEach((e) => { const b = GS.bboxEl(e); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
    const ns = 'http://www.w3.org/2000/svg', r = document.createElementNS(ns, 'rect');
    Object.entries({ x: x0 - 6, y: y0 - 6, width: x1 - x0 + 12, height: y1 - y0 + 12, fill: 'none', style: 'stroke:var(--fokus)', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke', 'stroke-dasharray': '6 4', 'pointer-events': 'none' }).forEach(([k, v]) => r.setAttribute(k, v));
    over.appendChild(r);
    const sel = els.find((e) => e.id === A.sel);
    if (sel && sel.extra) {
      const h = document.createElementNS(ns, 'rect'), s = 14 / (A.player.scale || 1);
      Object.entries({ x: x1 + 6 - s / 2, y: y1 + 6 - s / 2, width: s, height: s, 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke', class: 'griff-gross', style: 'fill:var(--weiss);stroke:var(--fokus);cursor:nwse-resize' }).forEach(([k, v]) => h.setAttribute(k, v));
      h.addEventListener('pointerdown', (ev) => A.groesseStart(sel, ev));
      over.appendChild(h);
    }
  };
  /* Maßstab eines Teils einer Folie (1 bei allen anderen Grafiken) */
  A.teilMass = (g) => (g && GS.folieVon && GS.folieVon(A.p, g.id) && GS.MASSSTAB && GS.MASSSTAB.includes(+g.massstab) ? +g.massstab : 1);
  A.ziehenStart = (e, ev) => {
    if (!A.darfBearbeiten() || !A.stufeVoll() || !e || ev.button !== 0 || A.zuordnen != null) return false;
    const id = ev.altKey ? e.id : A.wurzel(e.id);
    if (A.sel !== id) return false;
    const p0 = A.player.svgPunkt(ev.clientX, ev.clientY), nodes = $$('[data-id]', A.player.ansicht.layer).filter((n) => { const i = n.getAttribute('data-id'); return i === id || i.indexOf(id + ':') === 0 || i.indexOf(id + '/') === 0; });
    const tr0 = nodes.map((n) => n.getAttribute('transform') || '');
    let d = [0, 0], moved = false;
    const mv = (m) => { const p = A.player.svgPunkt(m.clientX, m.clientY); d = [p[0] - p0[0], p[1] - p0[1]]; if (Math.abs(d[0]) + Math.abs(d[1]) > 3) moved = true; nodes.forEach((n, i) => n.setAttribute('transform', 'translate(' + d[0] + ' ' + d[1] + ') ' + tr0[i])); };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      if (!moved) return;
      const g = A.g(), ex = e.extra && g.extras.find((x) => 'x:' + x.id === id);
      /* verkleinerter Teil einer Folie: der Weg der Maus gilt in der Größe vor dem Verkleinern */
      const ms = A.teilMass(g); if (ms !== 1) d = [d[0] / ms, d[1] / ms];
      const zg = e.ziehen && e.ziehen.art === 'risiko';
      A.commit(() => {
        if (ex) { ex.x = Math.round(ex.x + d[0]); ex.y = Math.round(ex.y + d[1]); }
        else if (zg) A.risikoZiehen(e, d);
        else { const a = Object.assign({}, g.anpassungen[id]); a.dx = Math.round((a.dx || 0) + d[0]); a.dy = Math.round((a.dy || 0) + d[1]); g.anpassungen[id] = a; }
      }, { sofort: true });
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    ev.preventDefault();
    return true;
  };
  A.risikoZiehen = (e, d) => {
    const g = A.g(), i = e.ziehen.i, r = g.felder.risiken && g.felder.risiken[i]; if (!r) return;
    const cell = A.player.fr.items.map((x) => x.e).filter((x) => /^c:\d:\d$/.test(x.id));
    if (!cell.length) return;
    const pt = [e.cx + d[0], e.cy + d[1]];
    const hit = cell.find((c) => pt[0] >= c.x - 2 && pt[0] <= c.x + c.w + 2 && pt[1] >= c.y - 2 && pt[1] <= c.y + c.h + 2);
    if (!hit) return;
    const m = /^c:(\d):(\d)$/.exec(hit.id), w = +m[1], s = +m[2];
    const netto = A.player.k >= 1 && g.schrittplan !== 'alles';
    if (netto || g.schrittplan === 'alles') { r.w2 = w; r.s2 = s; } else { r.w = w; r.s = s; }
    const werte = { r: r.nr || tr('Risiko'), w, s };
    A.toast(netto ? tr('{r}: Wahrscheinlichkeit {w}, Auswirkung {s} (nach Maßnahmen)', werte) : tr('{r}: Wahrscheinlichkeit {w}, Auswirkung {s}', werte));
  };
  A.groesseStart = (e, ev) => {
    ev.stopPropagation(); ev.preventDefault();
    const g = A.g(), ex = g.extras.find((x) => 'x:' + x.id === e.id); if (!ex) return;
    const p0 = A.player.svgPunkt(ev.clientX, ev.clientY), w0 = ex.w, h0 = ex.h, ms = A.teilMass(g);
    const mv = (m) => { const p = A.player.svgPunkt(m.clientX, m.clientY); ex.w = Math.max(20, Math.round(w0 + (p[0] - p0[0]) / ms)); ex.h = Math.max(ex.typ === 'linie' || ex.typ === 'pfeil' ? -2000 : 20, Math.round(h0 + (p[1] - p0[1]) / ms)); A.ladeGrafik({ morph: false }); };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      const w = ex.w, h = ex.h; if (w === w0 && h === h0) return;
      /* die Zwischenstände beim Ziehen sind nur Vorschau; geschrieben wird einmal am Ende */
      ex.w = w0; ex.h = h0;
      A.commit(() => { ex.w = w; ex.h = h; }, { sofort: true });
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  A.bindLesen = (g, bind) => {
    if (!bind) return undefined;
    if (/^(titel|untertitel|quelle|fussnote|alt)$/.test(bind)) return g[bind];
    let m;
    if ((m = /^daten\.(\d+)\.(\d+)$/.exec(bind))) return (g.daten.zeilen[+m[1]] || [])[+m[2]];
    if ((m = /^extras\.([^.]+)\.(\w+)$/.exec(bind))) { const x = g.extras.find((q) => q.id === m[1]); return x ? x[m[2]] : undefined; }
    if (bind.indexOf('felder.') === 0) return GS.get(g, bind);
    return undefined;
  };
  A.bindSchreiben = (g, bind, v) => {
    let m;
    if (/^(titel|untertitel|quelle|fussnote|alt)$/.test(bind)) { g[bind] = v; return; }
    if ((m = /^daten\.(\d+)\.(\d+)$/.exec(bind))) { const sp = g.daten.spalten[+m[2]]; g.daten.zeilen[+m[1]][+m[2]] = sp && sp.typ === 'zahl' ? (String(v).trim() === '' ? '' : GS.num(v)) : v; return; }
    if ((m = /^extras\.([^.]+)\.(\w+)$/.exec(bind))) { const x = g.extras.find((q) => q.id === m[1]); if (x) x[m[2]] = v; return; }
    if (bind.indexOf('felder.') === 0) { const old = GS.get(g, bind); GS.set(g, bind, typeof old === 'number' ? GS.num(v) : v); }
  };
  A.direktBearbeiten = (e, ev) => {
    if (!A.darfBearbeiten() || !e) return;
    const g = A.g();
    let tgt = e;
    if (!tgt.bind) { const kids = A.player.fr.items.map((x) => x.e).filter((x) => x.bind && (x.id.indexOf(e.id + ':') === 0)); if (kids.length) tgt = kids.find((x) => x.t === 'text') || kids[0]; }
    if (!tgt.bind) return A.toast(tr('Dieses Element hat keinen direkt bearbeitbaren Text. Inhalte stehen im Reiter „Inhalt“.'));
    const node = $('[data-id="' + CSS.escape(tgt.id) + '"]', A.player.ansicht.layer); if (!node) return;
    const fr = A.player.flaeche.getBoundingClientRect(), r = node.getBoundingClientRect();
    const val = A.bindLesen(g, tgt.bind);
    const zahl = typeof val === 'number' || (/^daten\./.test(tgt.bind) && (g.daten.spalten[+tgt.bind.split('.')[2]] || {}).typ === 'zahl');
    const ed = document.createElement(zahl ? 'input' : 'textarea'); ed.className = 'direkt';
    /* Zahlen im Format der Grafiksprache (0,125 oder 0.125); GS.num liest sie in derselben Sprache zurück */
    const zt = (v) => (GS.Inspektor && GS.Inspektor.zahlText ? GS.Inspektor.zahlText(v) : (typeof v === 'number' ? (GS.inhalt === 'en' ? String(v) : String(v).replace('.', ',')) : String(v)));
    const alt = zahl ? (val === '' || val == null ? '' : GS.num(val)) : String(val == null ? '' : val);
    ed.value = zahl ? (alt === '' ? '' : zt(alt)) : alt;
    if (zahl) ed.inputMode = 'decimal';
    const s = A.player.scale || 1, fs = tgt.t === 'text' ? Math.max(12, tgt.size * s) : 14;
    /* Feld in Größe des Textrahmens (nicht nur der Zeilen), mehrzeilig, Original währenddessen ausgeblendet */
    const bw = tgt.t === 'text' && tgt.w ? tgt.w * s : r.width, links = tgt.t === 'text' && tgt.w && tgt.align === 'center' ? r.left + r.width / 2 - bw / 2 : (tgt.t === 'text' && tgt.w && tgt.align === 'right' ? r.right - bw : r.left);
    const T = A.T(), farbe = tgt.t === 'text' ? GS.farbe(T, tgt.color, T.c.text) : T.c.text;
    Object.assign(ed.style, { left: (links - fr.left - 6) + 'px', top: (r.top - fr.top - 6) + 'px', width: Math.max(zahl ? 120 : 200, bw + 16) + 'px', minHeight: Math.max(fs * 1.6, r.height + 12) + 'px', fontSize: fs + 'px', fontWeight: tgt.weight >= 600 ? 700 : 400, lineHeight: String(tgt.lh || 1.2), color: farbe, background: T.c.bg, textAlign: tgt.align === 'center' ? 'center' : (tgt.align === 'right' ? 'right' : 'left'), fontFamily: T.font.css });
    ed.setAttribute('aria-label', tr('Text bearbeiten'));
    const wachse = () => { if (zahl) return; ed.style.height = 'auto'; ed.style.height = (ed.scrollHeight + 4) + 'px'; };
    ed.addEventListener('input', wachse);
    node.style.opacity = '0';
    A.player.flaeche.appendChild(ed); wachse(); ed.focus(); ed.select && ed.select();
    let fertig = false;
    /* ungültige Zahl nicht als 0 schreiben: Enter und Tab lassen das Feld markiert offen, Wegklicken verwirft die Eingabe */
    const ungueltig = () => zahl && ed.value.trim() !== '' && !GS.isNum(ed.value);
    const markiere = () => { const f = ungueltig(); if (f) { ed.setAttribute('aria-invalid', 'true'); ed.title = tr('Keine gültige Zahl'); } else { ed.removeAttribute('aria-invalid'); ed.removeAttribute('title'); } return f; };
    const ende = (ok) => {
      if (fertig) return;
      if (ok && ungueltig()) { if (ok === 'halten') { markiere(); return; } ok = false; A.toast(tr('Keine gültige Zahl')); }
      fertig = true; const v = ed.value; ed.remove(); node.style.opacity = '';
      if (!ok) return;
      /* nur bei echter Änderung schreiben; Zahlen numerisch vergleichen (sonst entsteht ohne Änderung ein Rückgängig-Schritt) */
      const neu = zahl ? (v.trim() === '' ? '' : GS.num(v)) : v;
      if (neu !== alt) A.commit(() => A.bindSchreiben(g, tgt.bind, neu), { sofort: true });
    };
    ed.addEventListener('input', () => { if (zahl && ed.hasAttribute('aria-invalid')) markiere(); });
    ed.addEventListener('keydown', (k) => { if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); ende(false); } else if (k.key === 'Enter' && !k.shiftKey) { k.preventDefault(); ende('halten'); } else if (k.key === 'Tab') { k.preventDefault(); ende('halten'); } });
    ed.addEventListener('blur', () => ende(true));
    void ev;
  };

  /* ================================================================ Aktionen */
  const imFeld = (t) => { const tag = ((t && t.tagName) || '').toLowerCase(); return tag === 'input' || tag === 'textarea' || tag === 'select' || !!(t && t.isContentEditable); };
  A.globalKlick = (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const act = b.getAttribute('data-act');
    const karte = ev.target.closest('.karte-g');
    if (karte && !act.startsWith('g-')) return;
    A.aktion(act, b, ev);
  };
  document.addEventListener('click', (ev) => {
    const k = ev.target.closest('.karte-g'); if (!k || ev.target.closest('[data-act]')) return;
    const id = k.getAttribute('data-id');
    if (ev.shiftKey) { ev.preventDefault(); return A.auswahlBereich(id); }
    if (ev.metaKey || ev.ctrlKey || A.auswahlModus || ev.target.classList.contains('wahl')) return A.auswahlUmschalten(id);
    if (A.auswahl.size) A.auswahlLeeren();
    A.waehle(id);
  });
  /* ================================================================ Grafikliste: Reihenfolge durch Ziehen ändern
     Zeigerereignisse (Maus, Stift, Touch). Das Ziehen beginnt erst nach 6 px Bewegung, ein Klick wählt also weiter aus.
     Eine Linie zeigt die Einfügestelle, am Rand rollt die Liste mit, Esc bricht ab. Gehört die gezogene Karte zu einer
     Mehrfachauswahl, wandert die ganze Auswahl in ihrer Reihenfolge mit. Ein Rückgängig-Schritt. */
  A.grafikenVerschieben = (ids, ziel) => {
    const alle = A.p.grafiken, set = new Set(ids), bewegt = alle.filter((g) => set.has(g.id)); if (!bewegt.length) return false;
    const rest = alle.filter((g) => !set.has(g.id)), vor = alle.slice(0, GS.clamp(ziel, 0, alle.length)).filter((g) => !set.has(g.id)).length;
    const neu = rest.slice(0, vor).concat(bewegt, rest.slice(vor));
    if (neu.every((g, i) => g === alle[i])) return false;
    A.commit(() => { A.p.grafiken = neu; }, { was: 'liste' });
    A.toast(GS.tn(bewegt.length, 'Grafik verschoben', '{n} Grafiken verschoben'), tr('Rückgängig'), () => A.undo());
    return true;
  };
  A.listeZiehen = null;
  document.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || !A.studio() || !A.darfBearbeiten()) return;
    const k = ev.target.closest && ev.target.closest('.liste .karte-g'); if (!k || ev.target.closest('[data-act], input, button, a')) return;
    const l = k.parentElement, id = k.getAttribute('data-id');
    const scroller = l.scrollHeight > l.clientHeight ? l : (l.closest('.links') || l);
    const Z = A.listeZiehen = { id, x0: ev.clientX, y0: ev.clientY, aktiv: false, ziel: null, rand: 0, timer: null, marke: null, geist: null };
    const ids = () => (A.auswahl.has(id) && A.auswahl.size > 1 ? A.auswahlIds() : [id]);
    const stelle = (y) => {
      const karten = [...l.querySelectorAll('.karte-g')]; let i = karten.length;
      for (let n = 0; n < karten.length; n++) { const r = karten[n].getBoundingClientRect(); if (y < r.top + r.height / 2) { i = n; break; } }
      Z.ziel = i; l.insertBefore(Z.marke, karten[i] || null);
    };
    const start = () => {
      Z.aktiv = true; const n = ids().length, g = A.p.grafiken.find((x) => x.id === id);
      document.body.classList.add('zieht-liste');
      ids().forEach((x) => { const c = l.querySelector(A.karteVon(x)); if (c) c.classList.add('wird-gezogen'); });
      Z.marke = document.createElement('div'); Z.marke.className = 'zieh-marke'; Z.marke.setAttribute('aria-hidden', 'true');
      Z.geist = document.createElement('div'); Z.geist.className = 'zieh-geist'; Z.geist.setAttribute('aria-hidden', 'true');
      Z.geist.textContent = n > 1 ? GS.tn(n, '1 Grafik', '{n} Grafiken') : String((g && g.titel) || (g ? A.modulName(g.modul) : '')).slice(0, 48);
      document.body.appendChild(Z.geist);
      Z.timer = setInterval(() => { if (Z.rand) scroller.scrollTop += Z.rand; }, 16);
    };
    const bewegen = (e) => {
      if (!Z.aktiv) { if (Math.hypot(e.clientX - Z.x0, e.clientY - Z.y0) < 6) return; start(); }
      e.preventDefault();
      Z.geist.style.transform = 'translate(' + (e.clientX + 14) + 'px,' + (e.clientY + 10) + 'px)';
      const r = scroller.getBoundingClientRect(), z = 48;
      Z.rand = e.clientY < r.top + z ? -Math.ceil((r.top + z - e.clientY) / 4) : e.clientY > r.bottom - z ? Math.ceil((e.clientY - r.bottom + z) / 4) : 0;
      stelle(e.clientY);
    };
    const ende = (abbrechen) => {
      document.removeEventListener('pointermove', bewegen); document.removeEventListener('pointerup', hoch); document.removeEventListener('pointercancel', weg); document.removeEventListener('keydown', taste, true);
      A.listeZiehen = null;
      if (!Z.aktiv) return;
      clearInterval(Z.timer); document.body.classList.remove('zieht-liste');
      if (Z.marke && Z.marke.parentNode) Z.marke.parentNode.removeChild(Z.marke);
      if (Z.geist && Z.geist.parentNode) Z.geist.parentNode.removeChild(Z.geist);
      $$('.karte-g.wird-gezogen', l).forEach((c) => c.classList.remove('wird-gezogen'));
      A._nachZiehen = Date.now();
      if (!abbrechen && Z.ziel != null) A.grafikenVerschieben(ids(), Z.ziel);
    };
    const hoch = () => ende(false), weg = () => ende(true);
    const taste = (e) => { if (e.key === 'Escape' && Z.aktiv) { e.preventDefault(); e.stopPropagation(); ende(true); } };
    document.addEventListener('pointermove', bewegen); document.addEventListener('pointerup', hoch); document.addEventListener('pointercancel', weg); document.addEventListener('keydown', taste, true);
  });
  /* der Klick, der ein Ziehen beendet, wählt keine Karte aus */
  document.addEventListener('click', (ev) => { if (A._nachZiehen && Date.now() - A._nachZiehen < 350 && ev.target.closest && ev.target.closest('.karte-g')) { ev.stopImmediatePropagation(); ev.preventDefault(); A._nachZiehen = 0; } }, true);
  document.addEventListener('keydown', (ev) => {
    const k = ev.target.closest && ev.target.closest('.karte-g');
    if (k && ev.target === k && ev.altKey && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') && A.darfBearbeiten()) {
      ev.preventDefault(); const id = k.getAttribute('data-id'), ids = A.auswahl.has(id) && A.auswahl.size > 1 ? A.auswahlIds() : [id];
      const pos = A.p.grafiken.map((g, i) => (ids.includes(g.id) ? i : -1)).filter((i) => i >= 0), ziel = ev.key === 'ArrowUp' ? pos[0] - 1 : pos[pos.length - 1] + 2;
      if (ziel < 0 || ziel > A.p.grafiken.length) return;
      if (A.grafikenVerschieben(ids, ziel)) setTimeout(() => { const c = document.querySelector(A.karteVon(id)); if (c) c.focus(); }, 60);
      return;
    }
    /* Pfeiltasten, Pos1 und Ende bewegen den Fokus in der Liste, Enter wählt */
    if (k && ev.target === k && !ev.altKey && !ev.ctrlKey && !ev.metaKey && ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(ev.key)) {
      ev.preventDefault(); ev.stopPropagation(); const l = $$('.liste .karte-g'), i = l.indexOf(k), z = l[ev.key === 'Home' ? 0 : ev.key === 'End' ? l.length - 1 : GS.clamp(i + (ev.key === 'ArrowDown' ? 1 : -1), 0, l.length - 1)];
      if (z) { l.forEach((x) => { x.tabIndex = x === z ? 0 : -1; }); z.focus(); z.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    if (k && ev.target === k && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); if (ev.key === ' ' && (A.auswahlModus || A.auswahl.size || ev.ctrlKey || ev.metaKey)) A.auswahlUmschalten(k.getAttribute('data-id')); else A.waehle(k.getAttribute('data-id')); return; }
    if (ev.target.closest && ev.target.closest('.liste') && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'a') { ev.preventDefault(); A.auswahlAlle(); return; }
    if (ev.key === 'Escape' && A.auswahl.size && !imFeld(ev.target) && !document.querySelector('.dlg-hg, .menu, .praes')) A.auswahlLeeren();
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target.closest('[data-act-change]'); if (t) A.aenderung(t.getAttribute('data-act-change'), t, ev);
    if (ev.target.matches && ev.target.matches('.titel-ein')) A.titelSetzen();
  });
  document.addEventListener('input', (ev) => { const t = ev.target.closest('[data-act-input]'); if (t) A.eingabe(t.getAttribute('data-act-input'), t, ev); if (ev.target.matches('.titel-ein')) A.commit(() => { A.p.meta.titel = ev.target.value; }, { gruppe: 'meta-titel', was: 'keine' }); });
  /* Projekttitel: Enter übernimmt (verlässt das Feld), Esc ebenso */
  document.addEventListener('keydown', (ev) => { if (ev.target.matches && ev.target.matches('.titel-ein') && (ev.key === 'Enter' || ev.key === 'Escape')) { ev.preventDefault(); ev.target.blur(); } });
  A.aktion = (act, b, ev) => {
    const pl = A.player, g = A.g();
    switch (act) {
      case 'neu': return A.galerie();
      case 'copilot': return GS.Copilot ? GS.Copilot.oeffnen() : A.toast(tr('{a} ist nicht geladen', { a: GS.ASSISTENT }));
      case 'undo': return A.undo();
      case 'redo': return A.redo();
      case 'pruefung': A.tab = 'pruefung'; return A.inspektorRendern();
      case 'export': return GS.Export.dialog();
      case 'praes': return A.praesentieren();
      case 'speichern': return A.speichern(false);
      case 'mehr': return A.menu(b, A.mehrMenu());
      case 'sprache': return A.spracheMenu ? A.menu(b, A.spracheMenu()) : undefined;
      case 'datentabelle': return A.datentabelle();
      case 'paneel': return A.paneelUmschalten(b.getAttribute('data-p'));
      case 'ansicht': return A.menu(b, A.ansichtMenu());
      case 'design-menu': return GS.Design.menu(b);
      case 'auswahl-modus': A.auswahlModus = !A.auswahlModus; if (!A.auswahlModus) A.auswahl.clear(); return A.auswahlZeigen(true);
      case 'auswahl-alle': return A.auswahlAlle();
      case 'auswahl-leeren': A.auswahlModus = false; return A.auswahlLeeren();
      case 'sammel': return GS.Sammel && GS.Sammel.oeffnen(A.auswahlIds());
      case 'auswahl-export': return GS.Export.dialog({ welche: 'auswahl' });
      case 'auswahl-loeschen': return A.auswahlLoeschen();
      case 'bearbeiten': A.bearbeiten = !A.bearbeiten; $('.haupt').classList.toggle('ohne-rechts', !A.bearbeiten); A.topRendern(); A.inspektorRendern(); A.buehneLeisteRendern(); setTimeout(() => A.player.einpassen(), 50); return;
      case 'lesefassung': return A.lesefassung();
      case 'p-anfang': pl.pp ? pl.setzeZeit(0) : pl.zuSchritt(0, false); return;
      case 'p-ende': pl.pp ? pl.setzeZeit(pl.pp.dauer) : pl.zp && pl.zuSchritt(pl.zp.N - 1, false); return;
      case 'p-zurueck': return pl.zurueck();
      case 'p-weiter': return pl.weiter();
      case 'p-play': if (pl.playing) return pl.pause(); return pl.abspielen({ schleife: !!A.schleife });
      case 'p-schritt': return pl.zuSchritt(+b.getAttribute('data-k'), true);
      case 'p-periode': return pl.zuSchritt(+b.getAttribute('data-i'));
      case 'extra': return A.extraEinfuegen(b.getAttribute('data-typ'));
      case 'g-hoch': case 'g-runter': { const id = b.closest('.karte-g').getAttribute('data-id'), i = A.p.grafiken.findIndex((x) => x.id === id), j = i + (act === 'g-hoch' ? -1 : 1); if (i < 0 || j < 0 || j >= A.p.grafiken.length) return; A.commit(() => { const a = A.p.grafiken; [a[i], a[j]] = [a[j], a[i]]; }, { was: 'liste' }); return; }
      case 'g-dupl': { const id = b.closest('.karte-g').getAttribute('data-id'), i = A.p.grafiken.findIndex((x) => x.id === id); if (i < 0) return; const c = GS.clone(A.p.grafiken[i]); c.id = GS.uid('g'); c.titel = c.titel ? GS.tg('{t} (Kopie)', { t: c.titel }) : ''; A.commit(() => A.p.grafiken.splice(i + 1, 0, c), { was: 'liste' }); A.waehle(c.id); return; }
      case 'g-loeschen': { const id = b.closest('.karte-g').getAttribute('data-id'); if (A.p.grafiken.length <= 1) return A.toast(tr('Die letzte Grafik kann nicht gelöscht werden')); const i = A.p.grafiken.findIndex((x) => x.id === id); if (i < 0) return;
        /* Kacheln im Lagebild, die auf die Grafik zeigen, im selben Schritt entfernen (sonst bleibt eine Lücke ohne Befund) */
        let k = 0; const lb = A.verweiseAuf([id], [id]).map((x) => x.id);
        A.commit(() => { A.p.grafiken.splice(i, 1); k = A.verweiseEntfernen([id]); }, { was: lb.length ? 'alles' : 'liste' });
        if (A.cur === id) A.waehle(A.p.grafiken[Math.max(0, i - 1)].id);
        A.toast(k ? tn(k, 'Grafik gelöscht, 1 Kachel im Lagebild entfernt', 'Grafik gelöscht, {n} Kacheln in Lagebildern entfernt') : tr('Grafik gelöscht'), tr('Rückgängig'), () => A.undo()); return; }
    }
    if (GS.Inspektor && GS.Inspektor.aktion(act, b, ev, g)) return;
  };
  A.aenderung = (act, t) => {
    const pl = A.player;
    switch (act) {
      case 'gestaltung': A.commit(() => { A.p.meta.gestaltung = t.value; }, { was: 'alles' }); return;
      case 'wahl': A.waehle(t.value); return;
      case 'modus': { const g = A.g(); if (g) A.commit(() => { g.perioden = Object.assign({}, g.perioden, { an: t.value === 'perioden' }); }, { was: 'keine' }); pl.setzeModus(t.value).then(() => A.leisteRendern()); return; }
      case 'tempo': { const g = A.g(); if (g) A.commit(() => { g.anim.tempo = t.value; }, { sofort: true }); return; }
      case 'schleife': A.schleife = t.checked; return;
    }
    if (GS.Inspektor) GS.Inspektor.aenderung(act, t);
  };
  A.eingabe = (act, t) => {
    if (act === 'zeit') { const inf = A.player.info(); A.player.setzeZeit(t.value / 1000 * inf.dauer); return; }
    if (GS.Inspektor) GS.Inspektor.eingabe(act, t);
  };
  /* Tastenkürzel der Hauptansicht. Nie beim Tippen (Eingabefelder, Auswahllisten, bearbeitbare Bereiche) und nie hinter Dialogen,
     Präsentation oder Befehlszeile; Strg+S speichert immer. */
  A.tasten = (ev) => {
    const ziel = ev.target, inFeld = imFeld(ziel), mod = ev.ctrlKey || ev.metaKey, taste = (ev.key || '').toLowerCase();
    if (mod && taste === 's') { ev.preventDefault(); if (A.studio() || A.bearbeiten) A.speichern(ev.shiftKey); return; }
    const dlgs = $$('.dlg-hg'), ueber = dlgs.length || $('.praes') || $('.bz-pal-hg');
    /* Esc schließt den obersten Dialog auch dann, wenn der Fokus außerhalb liegt (etwa nach einem Klick auf den Hintergrund) */
    if (ev.key === 'Escape' && dlgs.length && !$('.menu')) { const top = dlgs[dlgs.length - 1], d = $('.dlg', top); if (d && !d.contains(ziel) && (d.esc || d.zu)) { ev.preventDefault(); (d.esc || d.zu)(); } return; }
    if (ueber) return;
    if (ev.key === 'F5') { ev.preventDefault(); A.praesentieren(); return; }
    if (inFeld) return;
    if (mod && taste === 'z') { ev.preventDefault(); return ev.shiftKey ? A.redo() : A.undo(); }
    if (mod && taste === 'y') { ev.preventDefault(); return A.redo(); }
    if (mod || $('.menu')) return;
    const pl = A.player;
    if (ev.key === 'ArrowRight' && !ev.altKey) { ev.preventDefault(); pl.weiter(); }
    else if (ev.key === 'ArrowLeft' && !ev.altKey) { ev.preventDefault(); pl.zurueck(); }
    else if (ev.key === 'Home') { pl.zuSchritt(0, false); }
    else if (ev.key === 'End') { pl.zp && pl.zuSchritt(pl.zp.N - 1, false); }
    else if (ev.key === ' ' && ziel === document.body) { ev.preventDefault(); pl.playing ? pl.pause() : pl.abspielen({ schleife: !!A.schleife }); }
    else if ((ev.key === 'Delete' || ev.key === 'Backspace') && A.sel && A.darfBearbeiten()) {
      const g = A.g(); if (!g) return;
      const ex = g.extras.find((x) => 'x:' + x.id === A.sel);
      ev.preventDefault();
      if (ex) A.commit(() => { g.extras = g.extras.filter((x) => x !== ex); A.sel = null; });
      else if (A.stufeVoll()) A.commit(() => { g.anpassungen[A.sel] = Object.assign({}, g.anpassungen[A.sel], { aus: true }); A.sel = null; });
    } else if (ev.key === 'Escape') { A.sel = null; A.zuordnen = null; const bu = $('.buehne'); if (bu) bu.classList.remove('zuordnen'); A.auswahlZeichnen(); A.inspektorRendern(); }
    else if (A.sel && /^Arrow/.test(ev.key) && ev.altKey && A.stufeVoll()) {
      const g = A.g(); if (!g) return;
      const d = ev.shiftKey ? 20 : 4, dx = ev.key === 'ArrowLeft' ? -d : ev.key === 'ArrowRight' ? d : 0, dy = ev.key === 'ArrowUp' ? -d : ev.key === 'ArrowDown' ? d : 0;
      ev.preventDefault();
      const ex = g.extras.find((x) => 'x:' + x.id === A.sel);
      A.commit(() => { if (ex) { ex.x += dx; ex.y += dy; } else { const a = Object.assign({}, g.anpassungen[A.sel]); a.dx = (a.dx || 0) + dx; a.dy = (a.dy || 0) + dy; g.anpassungen[A.sel] = a; } }, { gruppe: 'pfeil-' + A.sel, sofort: true });
    }
  };
  A.extraEinfuegen = (typ) => {
    const g = A.g(); if (!g) return;
    const sz = A.player.sz, box = sz ? sz.inhalt : { x: 200, y: 200, w: 1400, h: 700 };
    const x = { id: GS.uid('x'), typ, x: Math.round(box.x + box.w / 2 - 160), y: Math.round(box.y + box.h / 2 - 50), w: 320, h: 100, text: typ === 'hinweisfeld' ? GS.tg('Hinweis') : GS.tg('Text'), schritt: A.player.k || 0 };
    if (typ === 'linie' || typ === 'pfeil') { x.w = 300; x.h = 0; }
    if (typ === 'kreis' || typ === 'symbol') { x.w = 120; x.h = 120; }
    if (typ === 'symbol') x.symbol = 'ziel';
    if (typ === 'markierung') { x.w = 360; x.h = 200; }
    A.commit(() => g.extras.push(x), { sofort: true });
    A.sel = 'x:' + x.id; A.tab = 'element';
  };
  /* Neues Projekt aus fertigen Grafiken: ersetzt alle bisherigen Grafiken in einem Rückgängig-Schritt. Wie bei den Projektvorlagen
     bleiben Design, eigene Designs, Bausteine, Abkürzungen, Klassifizierung, Sprache und Versionen; der Titel beginnt neu. */
  A.projektNeu = (gs, titel) => {
    gs = (gs || []).filter(Boolean); if (!gs.length) return [];
    const t = titel || GS.tl(GS.inhalt, 'Neues Grafikprojekt');
    A.commit(() => { const meta = Object.assign({}, A.p.meta, { titel: t }); A.p = A.normalize({ meta, grafiken: gs, versionen: A.p.versionen }); A.cur = A.p.grafiken[0].id; A.sel = null; A.auswahl.clear(); }, { was: 'alles', neuesProjekt: true });
    A.auswahlModus = false; A.aktualisieren('alles');
    A.toast(tn(gs.length, 'Neues Projekt mit 1 Grafik angelegt', 'Neues Projekt mit {n} Grafiken angelegt'), tr('Rückgängig'), () => A.undo());
    return gs;
  };
  /* Dialog „Neues Projekt“: drei Wege zum Anfang, ohne zuerst das bisherige Projekt leeren zu müssen */
  A.neuesProjekt = () => {
    const d = A.dialog({ titel: tr('Neues Projekt'), schmal: true,
      inhalt: '<p>' + esc(tr('Das neue Projekt ersetzt alle Grafiken des aktuellen Projekts. Design, Bausteine, Abkürzungen, Klassifizierung und Versionen bleiben; „Rückgängig“ holt das bisherige Projekt zurück.')) + '</p>' +
        '<p>' + esc(tr('Mit {a} entstehen die Grafiken aus einer Antwort: dort „Als neues Projekt übernehmen“ wählen.', { a: GS.ASSISTENT })) + '</p>',
      knoepfe: [[tr('Abbrechen'), null], [tr('Mit {a} beginnen', { a: GS.ASSISTENT }), () => { if (GS.Copilot) GS.Copilot.oeffnen(); }], [tr('Projektvorlagen …'), () => A.projektVorlagen()], [tr('Darstellung wählen'), () => A.galerie({ projekt: true }), true]] });
    return d;
  };
  A.mehrMenu = () => [
    [tr('Neues Projekt …'), tr('Mit einer Darstellung, mit {a} oder aus Vorlagen beginnen', { a: GS.ASSISTENT }), () => A.neuesProjekt()],
    [tr('Beispielprojekte …'), tr('Fünf fertige Projekte mit je zehn Grafiken ansehen'), () => A.beispielWahl()],
    [tr('Projektvorlagen …'), tr('Zusammengehörige Grafiken anlegen: als neues Projekt oder zusätzlich'), () => A.projektVorlagen()],
    '-',
    [tr('Mehrere Grafiken ändern …'), tr('Quelle, Format, Animation, Suchen und Ersetzen in einem Schritt'), () => GS.Sammel && GS.Sammel.oeffnen(A.auswahlIds())],
    [tr('Projekt-Einstellungen'), tr('Titel, Klassifizierung, Sprache der Grafiken, Abkürzungen'), () => A.einstellungen()],
    [tr('Versionen'), tr('Stände sichern, vergleichen, wiederherstellen'), () => A.versionen()],
    '-',
    ...GS.Datei.menu(),
    [tr('Projekt als JSON exportieren'), tr('zum Weitergeben oder für {a}', { a: GS.ASSISTENT }), () => GS.Export.json(true)],
    [tr('Projekt oder Grafik aus JSON laden'), tr('ersetzt oder ergänzt Grafiken'), () => A.jsonLaden()],
    [tr('Aus anderer Studio-Datei übernehmen'), tr('Projekt einer älteren oder anderen {n}-Datei', { n: GS.NAME }), () => A.dateiUebernehmen()],
    [GS.Sicherung.an() ? tr('Automatische Sicherung ausschalten') : tr('Automatische Sicherung einschalten'), tr('Ungespeicherte Änderungen in diesem Browser aufheben'), () => { const an = !GS.Sicherung.an(); GS.Sicherung.schalten(an); A.toast(an ? tr('Automatische Sicherung eingeschaltet') : tr('Automatische Sicherung ausgeschaltet, vorhandene Sicherungen gelöscht')); }],
    '-',
    [tr('Musterkatalog anlegen'), tr('alle Module mit Beispiel in diesem Projekt'), () => A.musterkatalog()],
    [tr('Kurzanleitung'), tr('Bedienung und Tastenkürzel'), () => A.hilfe()]
  ];

  /* ================================================================ Menüs, Dialoge, Meldungen */
  /* Menü an einem Knopf: Einträge [Text, Zusatz, Aktion, angehakt?], '-' trennt, ein Text allein ist eine Zwischenüberschrift.
     Ein zweiter Klick auf denselben Knopf schließt; Pfeiltasten, Pos1 und Ende bewegen, Esc und Tab schließen. */
  A._menu = null;
  A.menuZu = (fokus) => {
    const m = A._menu; A._menu = null;
    $$('.menu').forEach((x) => x.remove());
    if (!m) return;
    document.removeEventListener('pointerdown', m.zu, true); window.removeEventListener('resize', m.weg);
    if (m.anker && m.anker.setAttribute) m.anker.setAttribute('aria-expanded', 'false');
    if (fokus && m.anker && document.contains(m.anker)) m.anker.focus();
  };
  A.menu = (anker, items) => {
    const offen = A._menu && A._menu.anker === anker;
    A.menuZu();
    if (offen) return;
    const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
    const txt = (it, s) => (it.roh ? s : A.tx(s));
    items.forEach((it) => {
      if (it === '-') { m.appendChild(document.createElement('hr')); return; }
      if (typeof it === 'string') { const d = document.createElement('div'); d.className = 'mk'; d.setAttribute('role', 'presentation'); d.textContent = A.tx(it); m.appendChild(d); return; }
      const b = document.createElement('button'); b.type = 'button'; const kb = typeof it[3] === 'boolean';
      b.setAttribute('role', kb ? 'menuitemcheckbox' : 'menuitem'); if (kb) b.setAttribute('aria-checked', String(it[3]));
      b.innerHTML = (kb ? '<span class="haken">' + (it[3] ? I('confirm') : '') + '</span>' : '') + '<span><span>' + esc(txt(it, it[0])) + '</span>' + (it[1] ? '<small>' + esc(txt(it, it[1])) + '</small>' : '') + '</span>';
      if (it.lang) { b.lang = it.lang; if (it.lang !== GS.sprache) b.setAttribute('data-kein-scan', ''); }
      b.onclick = () => { A.menuZu(true); it[2](); }; m.appendChild(b);
    });
    document.body.appendChild(m);
    /* unter dem Knopf, rechtsbündig; ohne Platz darunter darüber; nie über den Fensterrand */
    const r = anker.getBoundingClientRect(), mr = m.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth;
    let top = r.bottom + 6; if (top + mr.height > vh - 8) top = r.top - mr.height - 6 >= 8 ? r.top - mr.height - 6 : Math.max(8, vh - mr.height - 8);
    m.style.top = top + 'px'; m.style.left = Math.max(8, Math.min(vw - mr.width - 8, r.right - mr.width)) + 'px';
    const zu = (ev) => { if (!m.contains(ev.target) && !(anker.contains && anker.contains(ev.target))) A.menuZu(); };
    const weg = () => A.menuZu();
    A._menu = { el: m, anker, zu, weg };
    if (anker.setAttribute) anker.setAttribute('aria-expanded', 'true');
    setTimeout(() => { if (A._menu && A._menu.el === m) { document.addEventListener('pointerdown', zu, true); window.addEventListener('resize', weg); } }, 0);
    const knoepfe = () => $$('button', m);
    const f = m.querySelector('[aria-checked="true"]') || knoepfe()[0]; if (f) f.focus();
    m.addEventListener('keydown', (ev) => {
      const ks = knoepfe(), i = ks.indexOf(document.activeElement);
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); A.menuZu(true); }
      else if (ev.key === 'Tab') { ev.preventDefault(); A.menuZu(true); }
      else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); ev.stopPropagation(); const n = ks.length, ab = ev.key === 'ArrowDown'; if (n) ks[i < 0 ? (ab ? 0 : n - 1) : (i + (ab ? 1 : n - 1)) % n].focus(); }
      else if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); ev.stopPropagation(); if (ks.length) ks[ev.key === 'Home' ? 0 : ks.length - 1].focus(); }
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.stopPropagation(); }
    });
  };
  /* Dialog: titel, inhalt (HTML oder Element), knoepfe [[Text, Aktion (false = offen lassen), primär?]], breit/schmal, fussText,
     kopf (Element oder HTML neben dem Schließen-Knopf), escape() → true behält den Dialog offen (etwa: erst Auswahl aufheben),
     schuetzen() → true verhindert das Schließen per Klick auf den Hintergrund, zu() nach dem Schließen.
     Der Fokus bleibt im Dialog (Tab läuft im Kreis) und kehrt beim Schließen an seinen Ausgangspunkt zurück. */
  const FOKUSSIERBAR = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  A.dialog = (o) => {
    const titel = A.tx(o.titel || '');
    const hg = document.createElement('div'); hg.className = 'dlg-hg';
    const d = document.createElement('div'); d.className = 'dlg' + (o.breit ? ' breit' : '') + (o.schmal ? ' schmal' : ''); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', titel); d.tabIndex = -1;
    d.innerHTML = '<div class="dlg-kopf"><h2>' + esc(titel) + '</h2><button type="button" class="btn flach nur-ic" data-zu aria-label="' + esc(tr('Schließen')) + '" title="' + esc(tr('Schließen')) + '">' + I('close') + '</button></div><div class="dlg-inhalt"></div><div class="dlg-fuss"><span class="links-t"></span></div>';
    const inh = d.querySelector('.dlg-inhalt'); if (typeof o.inhalt === 'string') inh.innerHTML = o.inhalt; else if (o.inhalt) inh.appendChild(o.inhalt);
    if (o.kopf) { const zuK = d.querySelector('[data-zu]'); if (typeof o.kopf === 'string') zuK.insertAdjacentHTML('beforebegin', o.kopf); else zuK.parentNode.insertBefore(o.kopf, zuK); }
    const fuss = d.querySelector('.dlg-fuss');
    if (o.fussText) fuss.querySelector('.links-t').innerHTML = o.fussText;
    (o.knoepfe || [[tr('Schließen'), null, true]]).forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (k[2] ? ' primaer' : ''); b.textContent = A.tx(k[0]); b.onclick = () => { if (!k[1] || k[1](d) !== false) zu(); }; fuss.appendChild(b); });
    hg.appendChild(d); document.body.appendChild(hg);
    A.menuZu();
    const vorher = document.activeElement;
    let offen = true;
    const zu = () => {
      if (!offen) return; offen = false;
      hg.remove(); if (o.zu) o.zu();
      /* Fokus zurück; ist der Ausgangspunkt verschwunden, an den nächsten offenen Dialog oder die Bühne */
      const naechster = $$('.dlg-hg .dlg').pop();
      if (vorher && vorher.focus && document.contains(vorher) && (!naechster || naechster.contains(vorher))) vorher.focus();
      else if (naechster) naechster.focus();
      else { const m = $('.mitte'); if (m) m.focus({ preventScroll: true }); }
    };
    d.querySelector('[data-zu]').onclick = zu;
    hg.addEventListener('pointerdown', (ev) => { if (ev.target === hg && !(o.schuetzen && o.schuetzen())) zu(); });
    const escTaste = () => { if (o.escape && o.escape() === true) return; zu(); };
    d.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { ev.stopPropagation(); ev.preventDefault(); escTaste(); return; }
      /* Strg+Z (⌘+Z) außerhalb von Eingabefeldern: nimmt den Schritt der sichtbaren Meldung mit „Rückgängig“ zurück, etwa einen im
         Dialog entfernten Baustein oder gelöschten Stand; ohne solche Meldung bleibt die Taste im Dialog ohne Wirkung */
      if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && !ev.altKey && (ev.key || '').toLowerCase() === 'z' && !imFeld(ev.target)) { ev.preventDefault(); ev.stopPropagation(); A.toastAusloesen(); return; }
      if (ev.key === 'Tab') {
        const f = $$(FOKUSSIERBAR, d).filter((x) => x.getClientRects().length && !x.closest('[hidden]')); if (!f.length) return;
        const a = f[0], z = f[f.length - 1], akt = document.activeElement;
        if (ev.shiftKey && (akt === a || akt === d)) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && akt === z) { ev.preventDefault(); a.focus(); }
      }
    });
    setTimeout(() => { if (!offen) return; const f = d.querySelector('[data-fokus]') || d.querySelector('input:not([type=hidden]),textarea,select,.dlg-inhalt button') || d.querySelector('button'); if (f) f.focus(); else d.focus(); }, 30);
    d.zu = zu; d.esc = escTaste;
    return d;
  };
  /* alle Menüs und Dialoge schließen (vor dem Neuzeichnen in anderer Sprache) */
  A.allesSchliessen = () => { A.menuZu(); $$('.dlg-hg').reverse().forEach((hg) => { const d = $('.dlg', hg); if (d && d.zu) d.zu(); else hg.remove(); }); };
  /* Meldung, optional mit Knopf (meist „Rückgängig“ für den eben ausgeführten Schritt). Der Knopf gilt nur für den Stand, zu dem die
     Meldung gehört: Hat sich der oberste Rückgängig-Eintrag seither geändert, wirkt er nicht mehr; Rückgängig, Wiederholen und eine
     neue Änderung blenden die Meldung aus (A.toastWeg). */
  A.toast = (msg, btn, fn) => {
    const t = $('.toast'); if (!t) return;
    t.innerHTML = '<span>' + esc(A.tx(msg)) + '</span>' + (btn ? '<button type="button">' + esc(A.tx(btn)) + '</button>' : '');
    t.classList.add('zeigen');
    const dauer = btn ? 6000 : 3200, weg = () => { t.classList.remove('zeigen'); A._toastZiel = null; }, ziel = A.undoS[A.undoS.length - 1];
    const los = () => { const gilt = A.undoS[A.undoS.length - 1] === ziel; weg(); clearTimeout(A._toast); if (fn && gilt) fn(); };
    A._toastZiel = btn ? { ziel, los } : null;
    if (btn) t.querySelector('button').onclick = los;
    /* solange der Zeiger darauf ruht, bleibt die Meldung stehen */
    t.onpointerenter = () => clearTimeout(A._toast);
    t.onpointerleave = () => { clearTimeout(A._toast); A._toast = setTimeout(weg, 1600); };
    clearTimeout(A._toast); A._toast = setTimeout(weg, dauer);
  };
  /* Meldung mit Rückgängig-Knopf ausblenden (der Schritt, zu dem sie gehört, ist zurückgenommen oder überholt); andere Meldungen bleiben */
  A.toastWeg = () => {
    if (!A._toastZiel) return;
    A._toastZiel = null; clearTimeout(A._toast);
    const t = $('.toast'); if (t) { t.classList.remove('zeigen'); const b = t.querySelector('button'); if (b) b.onclick = null; }
  };
  /* Knopf der sichtbaren Meldung auslösen (Strg+Z in einem offenen Dialog, siehe A.dialog); false, wenn keine Meldung mit Knopf gilt */
  A.toastAusloesen = () => { const z = A._toastZiel; if (!z || !z.los) return false; z.los(); return true; };
  A.download = (blob, name) => {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
  };
  /* Tooltip der Prüfung: die Zahl am Knopf zählt Fehler und Warnungen, das Panel zeigt zusätzlich Hinweise */
  A.pruefTitel = () => { const pr = A.pruefZahl || { f: 0, w: 0, h: 0 }; return tr('Schreib- und Gestaltungsregeln prüfen') + ' · ' + tr('Zahl am Knopf: {f} Fehler und {w} Warnungen; dazu {h} Hinweise im Panel', { f: pr.f, w: pr.w, h: pr.h || 0 }); };
  A.dateiname = (zusatz, ext) => GS.dateiname((A.p.meta.titel || GS.NAME) + (zusatz ? '  ·  ' + zusatz : ''), ext).replace(/\s*·\s*/g, ' - ');

  /* ================================================================ Galerie (neue Grafik)
     Ein Klick fügt eine Vorlage sofort ein. Mehrere Vorlagen auf einmal: „Mehrere auswählen“ im Kopf, Strg+Klick (⌘+Klick),
     Umschalt+Klick (Bereich in der sichtbaren Reihenfolge) oder Leertaste. Sobald etwas ausgewählt ist, schaltet ein Klick die Auswahl um;
     die Auswahl bleibt beim Wechsel der Gruppe und beim Suchen erhalten. „{n} Grafiken hinzufügen“ legt alle in der Reihenfolge der Auswahl
     hinter der aktuellen Grafik an (ein Rückgängig-Schritt). „Darstellung wechseln“ (ersetzen) bleibt Einzelwahl. */
  A.galerie = (o) => {
    o = o || {};
    const ersetzen = !!o.ersetzen;
    const box = document.createElement('div'); box.className = 'gal' + (ersetzen ? ' ersetzen' : '');
    /* „Darstellung wechseln“ ohne Beispielinhalt: Titel, Texte und passende Daten der Grafik bleiben (A.neueGrafik) */
    let gruppe = o.gruppe || 'alle', such = '', suchRoh = '', mitBsp = !ersetzen, modus = false, anker = null, io = null, vorSuche = null;
    const wahl = new Map();
    const bs = () => (!ersetzen && A.p.meta.bausteine) || [];
    const kennung = (el) => (el.hasAttribute('data-k') ? 'k:' + el.getAttribute('data-k') : 'b:' + el.getAttribute('data-b'));
    const waehlt = () => !ersetzen && (modus || wahl.size > 0);
    /* Suche nach einzelnen Wörtern (alle müssen vorkommen, Wörter bis drei Zeichen nur am Wortanfang); Füllwörter wie „chart“ oder „Diagramm“ zählen nicht */
    const findet = (s) => { if (!such) return true; const t = String(s).toLowerCase(), w = such.split(/\s+/).filter((x) => x && !A.SUCH_FUELL.has(x)); return (w.length ? w : [such]).every((x) => (x.length > 3 ? t.indexOf(x) >= 0 : new RegExp('(^|[^a-z0-9äöüß])' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(t))); };   /* kurze Wörter nur am Wortanfang (pie, bar) */
    const karten = () => $$('.gkarte', box);
    const gruppeVon = (id) => (id.indexOf('b:') === 0 ? 'eigene' : (GS.MODULE[id.slice(2)] || {}).gruppe);
    const suchtext = (k) => { const m = GS.MODULE[k]; return m.name + ' ' + m.kurz + ' ' + A.modulName(k) + ' ' + A.modulKurz(k) + ' ' + k + ' ' + (A.SUCH_SYN[k] || ''); };
    let kopf = null;
    if (!ersetzen) {
      kopf = document.createElement('button'); kopf.type = 'button'; kopf.className = 'btn klein gal-mehr'; kopf.setAttribute('aria-pressed', 'false');
      kopf.innerHTML = I('checkbox') + '<span>' + esc(tr('Mehrere auswählen')) + '</span>';
      kopf.title = A.mac(tr('Mehrere Vorlagen auswählen und gemeinsam hinzufügen (auch mit Strg+Klick oder Umschalt+Klick)'));
      kopf.onclick = () => { modus = !modus; if (!modus) { wahl.clear(); anker = null; } zeigeWahl(); };
    }
    const zeigeWahl = () => {
      const an = waehlt(), reihe = [...wahl.keys()], n = reihe.length;
      box.classList.toggle('waehlen', an);
      karten().forEach((el) => {
        const i = reihe.indexOf(kennung(el));
        el.classList.toggle('gewaehlt', i >= 0);
        if (an) el.setAttribute('aria-pressed', String(i >= 0)); else el.removeAttribute('aria-pressed');
        const h = $('.gk-wahl', el); if (h) h.textContent = i >= 0 ? String(i + 1) : '';
      });
      $$('[data-g]', box).forEach((c) => {
        const g = c.getAttribute('data-g'), z = g === 'alle' ? n : reihe.filter((id) => gruppeVon(id) === g).length;
        const b = $('.gz-n', c), s = $('.gz-sr', c); if (b) { b.textContent = z ? A.zahl(z) : ''; b.hidden = !z; } if (s) s.textContent = z ? ', ' + tr('{n} ausgewählt', { n: A.zahl(z) }) : '';
      });
      if (kopf) { kopf.setAttribute('aria-pressed', String(modus)); kopf.classList.toggle('an', modus); }
      if (ersetzen) return;
      lt.innerHTML = n ? '<b>' + esc(tr('{n} ausgewählt', { n: A.zahl(n) })) + '</b><button type="button" class="btn klein flach" data-gal="leeren">' + esc(tr('Auswahl aufheben')) + '</button>'
        : '<span>' + esc(modus ? tr('Klicken Sie Vorlagen an, um sie auszuwählen. Umschalt+Klick wählt einen Bereich.') : A.mac(tr('Mit Strg+Klick wählen Sie mehrere Vorlagen aus.'))) + '</span>';
      los.hidden = !an; los.disabled = !n;
      los.textContent = n ? tn(n, '1 Grafik hinzufügen', '{n} Grafiken hinzufügen') : tr('Grafiken hinzufügen');
    };
    const umschalten = (id) => { if (wahl.has(id)) wahl.delete(id); else wahl.set(id, true); anker = id; zeigeWahl(); };
    const bereich = (id) => {
      const ids = karten().map(kennung), a = anker ? ids.indexOf(anker) : -1, b = ids.indexOf(id); if (b < 0) return;
      if (a < 0) wahl.set(id, true);
      else for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (!wahl.has(ids[i])) wahl.set(ids[i], true);
      anker = id; zeigeWahl();
    };
    const leeren = () => { wahl.clear(); anker = null; zeigeWahl(); };
    const hinzufuegen = () => { const ids = [...wahl.keys()]; if (!ids.length) return; d.zu(); A.grafikenEinfuegen(ids, mitBsp, !!o.projekt); };
    const klick = (el, ev) => {
      const id = kennung(el);
      /* das Kästchen auf der Karte schaltet die Auswahl immer um */
      if (!ersetzen && ev.target.closest && ev.target.closest('.gk-wahl')) return umschalten(id);
      if (!ersetzen && ev.shiftKey) return bereich(id);
      if (!ersetzen && (ev.ctrlKey || ev.metaKey || waehlt())) return umschalten(id);
      d.zu();
      if (ersetzen) A.neueGrafik(id.slice(2), mitBsp, true); else A.grafikenEinfuegen([id], mitBsp, !!o.projekt);
    };
    const nav = (el, key) => {
      const ks = karten(), i = ks.indexOf(el); let z = null;
      if (key === 'ArrowRight') z = ks[i + 1]; else if (key === 'ArrowLeft') z = ks[i - 1];
      else { const r = el.getBoundingClientRect(), runter = key === 'ArrowDown'; let bd = Infinity; ks.forEach((k) => { const q = k.getBoundingClientRect(); if (runter ? q.top > r.top + 4 : q.top < r.top - 4) { const dd = Math.abs(q.top - r.top) * 4 + Math.abs(q.left - r.left); if (dd < bd) { bd = dd; z = k; } } }); }
      if (z) { z.focus(); z.scrollIntoView({ block: 'nearest' }); }
    };
    box.addEventListener('keydown', (ev) => {
      const el = ev.target.closest && ev.target.closest('.gkarte');
      if (el && ev.target === el) {
        if (ev.key === ' ' && !ersetzen) { ev.preventDefault(); return ev.shiftKey ? bereich(kennung(el)) : umschalten(kennung(el)); }
        if (ev.key === 'Enter' && el.hasAttribute('data-b')) { ev.preventDefault(); return klick(el, ev); }
        if (/^Arrow(Up|Down|Left|Right)$/.test(ev.key)) { ev.preventDefault(); return nav(el, ev.key); }
        if (!ersetzen && (ev.ctrlKey || ev.metaKey) && (ev.key || '').toLowerCase() === 'a') { ev.preventDefault(); karten().forEach((k) => { const id = kennung(k); if (!wahl.has(id)) wahl.set(id, true); }); zeigeWahl(); }
      }
    });
    box.addEventListener('keyup', (ev) => { if (ev.key === ' ' && !ersetzen && ev.target.closest && ev.target.closest('.gkarte')) ev.preventDefault(); });
    /* Suche: Mit dem ersten Zeichen gilt sie für alle Gruppen (Chip „Alle“ aktiv); die Chips zeigen dann die Zahl der Treffer je Gruppe,
       ein Klick auf einen Chip grenzt die Treffer auf diese Gruppe ein. Ist der Suchtext wieder leer, gilt die Gruppe von vorher. */
    const render = () => {
      if (io) io.disconnect();
      const B = bs(), haken = ersetzen ? '' : '<span class="gk-wahl" aria-hidden="true"></span>';
      const modTreffer = GS.MODUL_ORDER.filter((k) => findet(suchtext(k))), eigTreffer = B.filter((b) => findet(b.name + ' ' + (b.grafik.titel || '')));
      const keys = gruppe === 'eigene' ? [] : modTreffer.filter((k) => gruppe === 'alle' || GS.MODULE[k].gruppe === gruppe);
      const eig = gruppe === 'eigene' || (gruppe === 'alle' && such) ? eigTreffer : [];
      const zahlIn = (g) => (g === 'eigene' ? eigTreffer.length : modTreffer.filter((k) => GS.MODULE[k].gruppe === g).length);
      const chips = [['alle', tr('Alle'), modTreffer.length + (such ? eigTreffer.length : 0)]].concat(GS.GRUPPEN.map((gg) => [gg[0], tr(gg[1]), zahlIn(gg[0])])).concat(B.length ? [['eigene', tr('Eigene Bausteine'), zahlIn('eigene')]] : []);
      const gname = (chips.find((c) => c[0] === gruppe) || [])[1] || '', woanders = such && gruppe !== 'alle' ? modTreffer.length + eigTreffer.length : 0;
      const leer = keys.length || eig.length ? '' : '<p class="leer">' + esc(gruppe === 'eigene' && !B.length ? tr('Keine eigenen Bausteine. Speichern Sie eine Grafik im Reiter „Grafik“ als Baustein.')
        : woanders ? tn(woanders, 'In „{g}“ passt keine Vorlage zu „{s}“; unter „Alle“ gibt es 1 Treffer.', 'In „{g}“ passt keine Vorlage zu „{s}“; unter „Alle“ gibt es {n} Treffer.', { g: gname, s: suchRoh.trim() })
        : tr('Keine Vorlage passt zu „{s}“.', { s: suchRoh.trim() })) + '</p>';
      const treffer = (c) => (such ? ' title="' + esc(tn(c[2], '1 Treffer', '{n} Treffer')) + '"' : '');
      box.innerHTML = '<div class="galerie-reiter">' + chips.map((c) => '<button type="button" class="btn klein' + (gruppe === c[0] ? ' an' : '') + (such && !c[2] ? ' ohne-treffer' : '') + '" data-g="' + c[0] + '" aria-pressed="' + (gruppe === c[0]) + '"' + treffer(c) + '>' + esc(c[1] + ' (' + A.zahl(c[2]) + ')') + '<span class="gz-n" aria-hidden="true" hidden></span><span class="sr gz-sr"></span></button>').join('') +
        '<input class="ein gal-such" type="search" placeholder="' + esc(tr('In allen Gruppen suchen')) + '" aria-label="' + esc(tr('Module suchen')) + '" value="' + esc(suchRoh) + '"><label class="feld zeile" style="margin:0"><input type="checkbox" class="schalter"' + (mitBsp ? ' checked' : '') + '><span>' + esc(ersetzen ? tr('Beispielinhalt übernehmen (ersetzt Titel und Inhalte)') : tr('mit Beispielinhalt')) + '</span></label></div>' +
        '<div class="galerie">' + eig.map((b) => '<div class="gkarte eigen" data-b="' + esc(b.id) + '" role="button" tabindex="0">' + haken + '<div class="vorschau" data-vb="' + esc(b.id) + '"></div><b>' + esc(b.name) + '</b><span>' + esc(tr('Eigener Baustein  ·  {m}', { m: A.modulName(b.grafik.modul) })) + '</span><button type="button" class="btn klein flach" data-bweg="' + esc(b.id) + '" title="' + esc(tr('Baustein entfernen')) + '" aria-label="' + esc(tr('Baustein entfernen')) + '">' + I('trash') + '</button></div>').join('') +
        keys.map((k) => '<button type="button" class="gkarte" data-k="' + k + '">' + haken + '<div class="vorschau" data-v="' + k + '"></div><b>' + esc(A.modulName(k)) + '</b><span>' + esc(A.modulKurz(k)) + '</span></button>').join('') + leer + '</div>';
      $$('[data-g]', box).forEach((b) => (b.onclick = () => { gruppe = b.getAttribute('data-g'); render(); const n = $('[data-g="' + gruppe + '"]', box); if (n) n.focus(); }));
      const inp = $('input.ein', box); inp.oninput = () => {
        const vorher = such; suchRoh = inp.value; such = inp.value.trim().toLowerCase();
        if (!vorher && such) { vorSuche = gruppe; gruppe = 'alle'; } else if (vorher && !such && vorSuche != null) { if (gruppe === 'alle') gruppe = vorSuche; vorSuche = null; }
        const pos = inp.selectionStart; render(); const n = $('input.ein', box); n.focus(); n.setSelectionRange(pos, pos);
      };
      $('input.schalter', box).onchange = (e) => { mitBsp = e.target.checked; };
      karten().forEach((el) => { el.onclick = (ev) => { if (ev.target.closest('[data-bweg]')) return; klick(el, ev); }; });
      /* eigenen Baustein entfernen: ein Rückgängig-Schritt mit Meldung; „Rückgängig“ (auch Strg+Z im Dialog) zeichnet die Galerie neu */
      $$('[data-bweg]', box).forEach((x) => (x.onclick = (ev) => {
        ev.stopPropagation(); const id = x.getAttribute('data-bweg'), b = B.find((q) => q.id === id); if (!b) return;
        wahl.delete('b:' + id);
        A.commit(() => { A.p.meta.bausteine = (A.p.meta.bausteine || []).filter((q) => q.id !== id); }, { was: 'keine' });
        if (gruppe === 'eigene' && !bs().length) gruppe = 'alle';
        render();
        const f = $('[data-g="' + gruppe + '"]', box); if (f) f.focus();
        A.toast(tr('Baustein „{b}“ entfernt', { b: b.name }), tr('Rückgängig'), () => { A.undo(); if (document.contains(box)) render(); });
      }));
      $$('[data-vb]', box).forEach(async (v) => { const bb = B.find((x) => x.id === v.getAttribute('data-vb')); if (!bb) return; try { const sz = await GS.resolve(bb.grafik, { theme: A.p.meta.gestaltung, projekt: A.p }); v.innerHTML = GS.SVG.string(GS.endFrame(sz), A.T(), { w: '100%', h: '100%' }); } catch (e) { /* ohne Vorschau */ } });
      io = new IntersectionObserver((ents) => ents.forEach(async (en) => { if (!en.isIntersecting) return; io.unobserve(en.target); const k = en.target.getAttribute('data-v'); const g = GS.neueGrafik(k); if (k === 'lagebild') g.felder.kacheln = A.p.grafiken.slice(0, 3).map((x) => ({ grafik: x.id })); en.target.innerHTML = await A.thumb(g, 300); }), { root: box.parentElement || null });
      $$('[data-v]', box).forEach((v) => io.observe(v));
      zeigeWahl();
    };
    const d = A.dialog({ titel: ersetzen ? tr('Darstellung wechseln') : o.projekt ? tr('Neues Projekt: erste Grafiken wählen') : tr('Neue Grafik'), inhalt: box, breit: true, kopf, knoepfe: [[tr('Abbrechen'), null]],
      escape: () => { if (wahl.size) { leeren(); return true; } return false; }, schuetzen: () => wahl.size > 0, zu: () => { if (io) io.disconnect(); } });
    d.classList.add('gal-dlg');
    const fuss = $('.dlg-fuss', d), lt = $('.links-t', fuss);
    lt.setAttribute('aria-live', 'polite');
    lt.addEventListener('click', (ev) => { if (ev.target.closest('[data-gal="leeren"]')) leeren(); });
    const los = document.createElement('button'); los.type = 'button'; los.className = 'btn primaer'; los.hidden = true; los.onclick = hinzufuegen; fuss.appendChild(los);
    render();
    return d;
  };
  /* Grafiken aus der Galerie anlegen: Schlüssel 'k:<modul>' oder 'b:<baustein>', in dieser Reihenfolge hinter der aktuellen Grafik,
     ein Rückgängig-Schritt; die erste neue Grafik wird aktuell. Ein Lagebild zeigt die neuen Grafiken, dann die übrigen des Projekts. */
  /* projekt: die neuen Grafiken ersetzen alle bisherigen (A.projektNeu), statt hinter der aktuellen Grafik zu stehen */
  A.grafikenEinfuegen = (keys, mitBsp, projekt) => {
    const bs = A.p.meta.bausteine || [], ausModul = new Set();
    const neu = (keys || []).map((x) => {
      if (String(x).indexOf('b:') === 0) { const bb = bs.find((q) => q.id === x.slice(2)); if (!bb) return null; const g = A.normalize({ grafiken: [GS.clone(bb.grafik)] }).grafiken[0]; if (g) g.id = GS.uid('g'); return g || null; }
      const k = String(x).replace(/^k:/, ''); if (!GS.MODULE[k]) return null;
      const g = GS.neueGrafik(k, mitBsp); ausModul.add(g); return g;
    }).filter(Boolean);
    if (!neu.length) return [];
    /* Lagebild aus der Bibliothek: Kacheln aus den neuen Grafiken, dann aus den übrigen (Bausteine behalten ihre Kacheln) */
    const quellen = neu.filter((g) => g.modul !== 'lagebild').concat(projekt ? [] : A.p.grafiken.filter((g) => g.modul !== 'lagebild'));
    neu.forEach((g) => { if (g.modul === 'lagebild' && ausModul.has(g)) g.felder.kacheln = quellen.slice(0, 4).map((x) => ({ grafik: x.id })); });
    if (projekt) { A.projektNeu(neu); return neu; }
    const i = A.p.grafiken.findIndex((x) => x.id === A.cur);
    A.commit(() => A.p.grafiken.splice(i + 1, 0, ...neu), { was: 'liste' });
    A.waehle(neu[0].id);
    if (neu.length > 1) A.toast(tn(neu.length, '1 Grafik hinzugefügt', '{n} Grafiken hinzugefügt'), tr('Rückgängig'), () => A.undo());
    return neu;
  };
  /* „Darstellung wechseln“ ohne Beispielinhalt: Was beide Darstellungen gemeinsam haben, bleibt. Passt die Datentabelle in das Schema der
     neuen Darstellung, wandern Titel, Texte und Werte mit (wie bei „Dieselben Inhalte in anderer Form“, GS.Buehne.alsModul). Sonst bleiben
     Titel, Untertitel, Quelle, Fußnote, Kennzeichnung, Format, Rahmen, Zusatzelemente, Einheit und Nachkommastellen sowie die Daten, wenn
     beide Darstellungen dieselben Spalten haben; die übrigen Inhalte der neuen Darstellung bleiben leer. */
  A.inhalteBehalten = (g, alt) => {
    if (g.modul === alt.modul) return GS.clone(alt);
    const Z = GS.Buehne, tab = Z && Z.tabelleAus ? Z.tabelleAus(alt) : null, ng = tab && Z.alsModul ? Z.alsModul(g.modul, tab, alt) : null;
    if (ng) return ng;
    ['titel', 'untertitel', 'quelle', 'fussnote', 'kennzeichnung', 'format', 'platz', 'massstab', 'rahmen', 'sperre'].forEach((f) => { if (alt[f] != null) g[f] = GS.clone(alt[f]); });
    g.extras = GS.clone(alt.extras || []);
    const hat = (m, f) => ((GS.MODULE[m] || {}).felder || []).some((x) => x.k === f), af = alt.felder || {};
    ['einheit', 'dec'].forEach((f) => { if (hat(g.modul, f) && hat(alt.modul, f) && af[f] != null && af[f] !== '') g.felder[f] = af[f]; });
    const sp = (x) => ((x.daten && x.daten.spalten) || []).map((s) => s.k + ':' + s.typ).join('|');
    if (g.daten && alt.daten && (alt.daten.zeilen || []).length && sp(g) === sp(alt)) g.daten = GS.clone(alt.daten);
    return g;
  };
  /* Die aktuelle Grafik durch eine andere ersetzen: in der Liste oder, bei einem Teil einer Folie, in ihrem Feld. Die Kennung bleibt. */
  A.ersetzeAktuelle = (neu) => {
    const alt = A.g(); if (!alt) return false;
    neu.id = alt.id;
    const i = A.p.grafiken.indexOf(alt);
    if (i >= 0) { if (neu.modul !== 'folie') delete neu.teile; else if (alt.modul === 'folie' && !neu.teile) neu.teile = alt.teile; A.p.grafiken[i] = neu; return true; }
    const f = GS.folieVon(A.p, alt.id); if (!f || neu.modul === 'folie' || neu.modul === 'lagebild') return false;
    neu.feld = alt.feld; if (alt.massstab != null) neu.massstab = alt.massstab; delete neu.teile;
    f.teile[f.teile.indexOf(alt)] = neu; return true;
  };
  A.neueGrafik = (k, mitBsp, ersetzen) => {
    const g = GS.neueGrafik(k, mitBsp);
    if (k === 'lagebild') g.felder.kacheln = A.p.grafiken.filter((x) => x.modul !== 'lagebild').slice(0, 4).map((x) => ({ grafik: x.id }));
    if (ersetzen) {
      const alt = A.g(); if (!alt) return A.grafikenEinfuegen(['k:' + k], mitBsp);
      const neu = mitBsp ? g : A.inhalteBehalten(g, alt);
      A.commit(() => { A.ersetzeAktuelle(neu); A.sel = null; }, { was: 'alles' });
      A.toast(tr('Jetzt als „{m}“', { m: A.modulName(k) }), tr('Rückgängig'), () => A.undo());
      return;
    }
    const i = A.p.grafiken.findIndex((x) => x.id === A.cur);
    A.commit(() => A.p.grafiken.splice(i + 1, 0, g), { was: 'liste' });
    A.waehle(g.id);
  };
  /* Projektvorlagen: zusammengehörige Grafiken mit Beispielinhalt als Ausgangspunkt. Namen und Kurztexte bleiben deutsch und
     werden beim Zeichnen übersetzt; lagebild: Kacheln [Index in module, Spalte, Zeile, Breite, Höhe]. */
  A.VORLAGEN = [
    { id: 'lagebild', name: 'Monatliches Lagebild', kurz: 'Kennzahlen, Status der Handlungsfelder, Zielerreichung, Risiken, Verlauf und ein Lagebild aus drei Kacheln', module: ['kpi', 'status', 'ziele', 'risikomatrix', 'linie'], lagebild: [[0, 1, 1, 2, 1], [1, 1, 2], [2, 2, 2]] },
    { id: 'architektur', name: 'Architektur-Review', kurz: 'Container-Sicht, Datenfluss mit Vertrauensgrenzen, Netzzonen, Angriffspfade und Schutzschichten', module: ['c4', 'datenfluss', 'netzzonen', 'angriffspfad', 'schichten'] },
    { id: 'vorfall', name: 'Vorfallbericht', kurz: 'Zeitstrahl, Angriffsablauf, Barrieren im Ereignisbaum, Kennzahlen und offene Punkte', module: ['zeitstrahl', 'angriffsablauf', 'ereignisbaum', 'kpi', 'status'] },
    { id: 'entscheidung', name: 'Entscheidungsvorlage', kurz: 'Überleitung, Priorisierung, Entscheidungsbaum, Verlustverteilung und Auswahltrichter', module: ['wasserfall', 'matrix', 'entscheidungsbaum', 'verlust', 'trichter'] },
    { id: 'vorstand', name: 'Vorstandsvorlage', kurz: 'Management Summary, Kernbotschaft mit Argumenten, Optionsbewertung, Business Case, Umsetzungsplan und Beschlussvorschlag', module: ['zusammenfassung', 'kernbotschaft', 'optionen', 'businesscase', 'roadmap', 'beschluss'] },
    { id: 'architekturboard', name: 'Architekturboard', kurz: 'Problembaum, Fähigkeitslandkarte, Anwendungsportfolio nach TIME, Zielarchitektur, Migrationswellen und Technologiestandards', module: ['issuetree', 'capabilitymap', 'time', 'zielarchitektur', 'migrationswellen', 'technologiestandards'] },
    { id: 'strategieprojekt', name: 'Strategieprojekt', kurz: 'Strategiekaskade, Drei Horizonte, Profit Pool, Wachstumsmatrix, Priorisierung, Wertrampe, Führungsspannen und Zielbetriebsmodell', module: ['strategiekaskade', 'horizonte', 'profitpool', 'wachstumsmatrix', 'priorisierung', 'hebelrampe', 'spannen', 'betriebsmodell'] },
    { id: 'lenkungskreis', name: 'Lenkungskreis', kurz: 'Programmstatus, Earned Value, Meilensteintrend, Netzplan, Risikoappetit und Bowtie', module: ['programmstatus', 'earnedvalue', 'mta', 'netzplan', 'risikoappetit', 'bowtie'] },
    { id: 'analyse', name: 'Datenanalyse', kurz: 'Pareto, Regelkarte, Kohorten, Korrelation, Konfidenzintervalle und Effizienzgrenze', module: ['pareto', 'kontrollkarte', 'kohorte', 'korrelation', 'konfidenz', 'effizienz'] },
    { id: 'strategie', name: 'Strategieklausur', kurz: 'Strategiehaus, Wettbewerbskräfte, Portfoliomatrix, Wertkurve, Reifegrad und Stakeholderlandkarte', module: ['strategiehaus', 'fuenfkraefte', 'portfolio', 'wertkurve', 'reifegrad', 'stakeholder'] },
    { id: 'schulung', name: 'Erklärung und Schulung', kurz: 'Prinzipbild, Vorher und Nachher, Eisberg, Rechenweg und eine freie Szene', module: ['prinzip', 'vorhernachher', 'eisberg', 'rechenweg', 'szene'] },
    { id: 'datenlandschaft', name: 'Datenlandschaft', kurz: 'Topo mit Höhenlinien, Wabenraster, Violine, Bienenschwarm, Lorenzkurve, Streumatrix, Ternärdiagramm und Regression', module: ['topo', 'hexbin', 'violine', 'schwarm', 'lorenz', 'streumatrix', 'dreieck', 'regression'] },
    { id: 'verlaeufe', name: 'Verläufe im Detail', kurz: 'Horizontgraph, Radialverlauf, Differenzfläche, Index, Stufen, Spanne, Tages- und Wochenprofil, Tacho, parallele Koordinaten und Punktmatrix', module: ['horizont', 'zyklus', 'differenz', 'index', 'stufen', 'spanne', 'zeitprofil', 'tacho', 'parallel', 'punktmatrix'] },
    { id: 'netz', name: 'Netz und Beziehungen', kurz: 'Netztopologie, Chord, Radialbaum, Bogen-Diagramm, Alluvial, Kreispackung, Icicle und Donut', module: ['topologie', 'chord', 'radialbaum', 'bogen', 'alluvial', 'kreispackung', 'icicle', 'donut'] },
    { id: 'steuerung', name: 'Steuerung und Bewertung', kurz: 'Ampelband, Alterung, Burn-down, kumulierter Fluss, Nutzwertanalyse, Balanced Scorecard, Waage, Kreislauf und Radialbalken', module: ['ampelband', 'alterung', 'burndown', 'kumuliert', 'nutzwert', 'scorecard', 'waage', 'kreislauf', 'radialbalken'] },
    { id: 'einblicke', name: 'Einblicke mit Finesse', kurz: 'Themenfluss, Renditedreieck, Schnittmengen, Konversionstrichter, Unsicherheit als Punkte, Verweildauer, Kachelkarte, Fischgräte, Wertstrom, Fehlerbaum und Wardley-Karte', module: ['themenfluss', 'renditedreieck', 'upset', 'konversion', 'bilanz', 'quantilpunkte', 'verweildauer', 'pfadstreuung', 'clustermatrix', 'kachelkarte', 'fischgraete', 'wertstrom', 'durchlaufzeit', 'fehlerbaum', 'wardley'] },
    { id: 'evidenz', name: 'Evidenz und Unsicherheit', kurz: 'Mögliche Ausgänge, Schätzintervall, Metaanalyse, Monte-Carlo-Pfade, Kalibrierung, ROC, A/B-Test und natürliche Häufigkeiten', module: ['hops', 'schaetzplot', 'forest', 'pfadbuendel', 'kalibrierung', 'roc', 'abtest', 'haeufigkeiten'] },
    { id: 'produkt', name: 'Produkt und Wachstum', kurz: 'Formwandel, Leistungskurve, S-Kurve, Kano, Gewinnschwelle, Kohortenschichtung, Wachstumsbilanz und bewegte Blasen', module: ['formwandel', 'leistungskurve', 'skurve', 'kano', 'gewinnschwelle', 'kohortenschicht', 'wachstumsbilanz', 'blasenzeit'] },
    { id: 'erklaerung', name: 'Erklären und Entscheiden', kurz: 'Größenordnungen, Zerlegung, Preis-Mengen-Mix, Skalierungsgesetz, Ähnlichkeitskarte, Sensitivität, Paarvergleich, Prozessvarianten, Risikowanderung, Sitzverteilung, Zinskurve und Ereignisstudie', module: ['massstab', 'zerlegung', 'pvm', 'skalierung', 'aehnlichkeit', 'randverteilung', 'sensitivitaet', 'paarvergleich', 'prozessvarianten', 'risikowanderung', 'halbkreis', 'zinskurve', 'unterwasser', 'eventstudie'] },
    { id: 'beschlussvorlage', name: 'Beschlussvorlage mit Herleitung', kurz: 'Herleitung, Muss-Kriterien, Optionen im Steckbrief, Kriterien und Gewichte, Kosten und Nutzen, Risiken je Option, Szenarien, Annahmen, Kipppunkte, Kosten des Abwartens, Empfehlung, Abhängigkeiten, Mitzeichnung, Beschlussantrag und nächste Schritte', module: ['herleitung', 'kokriterien', 'optionssteckbrief', 'kriteriengewichte', 'kostennutzen', 'optionsrisiken', 'robustheit', 'annahmen', 'kipppunkt', 'verzug', 'empfehlung', 'vorbedingungen', 'mitzeichnung', 'beschlusspunkte', 'folgeplan'] },
    { id: 'formen', name: 'Besondere Darstellungsformen', kurz: 'Kerzen mit gleitenden Durchschnitten, Q-Q-Diagramm, Rangfolge im Zeitraffer, Marey-Diagramm, Nightingale-Rose, Einflussmatrix nach Vester, Netzwerkanalyse, Kreiskartogramm, Fieberkurve und morphologischer Kasten', module: ['kerzen', 'qqplot', 'rangrennen', 'marey', 'rose', 'einflussmatrix', 'netzwerk', 'kreiskarte', 'fieberkurve', 'morphkasten'] },
    { id: 'kartenzeit', name: 'Karten, Größen und Zeit', kurz: 'Ströme zwischen Orten, Entfernungsringe, zwei Merkmale je Region, Höhenvergleich, Füllform, Prognosen gegen das Ist, Takt, Geschichte als ein Tag, 24-Stunden-Uhr und Blasenleiste', module: ['stroeme', 'entfernung', 'bivariat', 'hoehenvergleich', 'fuellform', 'prognosen', 'takt', 'eintag', 'tagesuhr', 'blasenleiste'] },
    { id: 'laender', name: 'Länder und Kontinente', kurz: 'Werte je Land als Flächenkarte, Mengen als Kreise, Anteile als Ringe, Verläufe je Land, Umrisse im Größenvergleich und Länderprofil mit Regionen', module: ['flaechenkarte', 'mengenkarte', 'anteilkarte', 'verlaufkarte', 'umrisse', 'landprofil'] },
    { id: 'produktion', name: 'Produktion und Qualität', kurz: 'Anlageneffektivität, Taktabstimmung, Maschinenbelegung, Prozessfähigkeit, Fehlerorte und Fehlermöglichkeiten', module: ['anlageneffektivitaet', 'taktabstimmung', 'belegungsplan', 'prozessfaehigkeit', 'fehlerorte', 'fehlermoeglichkeiten'] },
    { id: 'lieferkette', name: 'Bestand und Lieferkette', kurz: 'Bestandsverlauf, Artikel nach Wert und Schwankung, Reichweite, Termintreue, Bestellmenge und aufschaukelnde Bestellungen', module: ['bestandsverlauf', 'bestandsklassen', 'reichweite', 'termintreue', 'losgroesse', 'peitsche'] },
    { id: 'nachhaltigkeit', name: 'Nachhaltigkeitsbericht', kurz: 'Doppelte Wesentlichkeit, Treibhausgase, Minderungspfad, Emissionsbudget, Taxonomie-Quoten und Klimarisiken', module: ['wesentlichkeit', 'emissionsquellen', 'minderungspfad', 'restbudget', 'taxonomie', 'klimarisiken'] },
    { id: 'energie', name: 'Energie und Gebäude', kurz: 'Jahresdauerlinie, Residuallast, Eigenverbrauch mit Speicher, Verbrauch nach Außentemperatur, Energieklassen und Dekarbonisierungspfad', module: ['dauerlinie', 'residuallast', 'eigenverbrauch', 'energiesignatur', 'energieklassen', 'gebaeudepfad'] },
    { id: 'leer', name: 'Leeres Projekt', kurz: 'Eine leere Säulengrafik zum Start', module: ['saeulen'], leer: true }
  ];
  /* Dialog: mehrere Vorlagen wählen, einzelne Grafiken darin abwählen, dann zum Projekt hinzufügen oder als neues Projekt anlegen */
  A.projektVorlagen = () => {
    const vs = A.VORLAGEN.filter((v) => !v.leer && v.module.some((k) => GS.MODULE[k])), leer = A.VORLAGEN.find((v) => v.leer);
    const teile = (v) => v.module.map((k, i) => [String(i), k]).filter((t) => GS.MODULE[t[1]]).concat(v.lagebild ? [['lb', 'lagebild']] : []);
    const wahl = new Map(vs.map((v) => [v.id, new Set()]));
    let ersetzen = false;
    const box = document.createElement('div'); box.className = 'pv';
    const ziel = (wert, titel, zusatz) => '<label class="pv-r"><input type="radio" name="pv-ziel" value="' + wert + '"' + ((wert === 'neu') === ersetzen ? ' checked' : '') + '><span><b>' + esc(tr(titel)) + '</b><small>' + esc(tr(zusatz)) + '</small></span></label>';
    const zeile = (v) => {
      const id = 'pv-' + v.id;
      return '<div class="pv-v" data-v="' + v.id + '"><div class="pv-kopf">' +
        '<input type="checkbox" id="' + id + '" data-pv="' + v.id + '">' +
        '<label for="' + id + '" class="pv-name"><b>' + esc(tr(v.name)) + '</b><span>' + esc(tr(v.kurz)) + '</span></label>' +
        '<span class="pv-n" data-pvn="' + v.id + '"></span>' +
        '<button type="button" class="btn klein flach pv-auf" data-auf="' + v.id + '" aria-expanded="false" aria-controls="' + id + '-m" aria-label="' + esc(tr('Grafiken von „{v}“ wählen', { v: tr(v.name) })) + '">' + esc(tr('Grafiken wählen')) + I('chevron-small-bottom') + '</button></div>' +
        '<div class="pv-module" id="' + id + '-m" hidden>' + teile(v).map((t) => '<label class="pv-m"><span class="pv-bild" data-pvb="' + t[1] + '" aria-hidden="true"></span><span class="pv-mz"><input type="checkbox" data-pm="' + v.id + '" data-t="' + t[0] + '"><span>' + esc(t[0] === 'lb' ? tr('Lagebild aus den gewählten Grafiken') : A.modulName(t[1])) + '</span></span></label>').join('') + '</div></div>';
    };
    box.innerHTML = '<fieldset class="pv-ziel"><legend class="sr">' + esc(GS.tm('#vorlagen', 'Ziel')) + '</legend>' +
        ziel('dazu', 'Zum aktuellen Projekt hinzufügen', 'hinter der aktuellen Grafik; vorhandene Grafiken bleiben') +
        ziel('neu', 'Neues Projekt (ersetzt das aktuelle)', 'Design, eigene Designs, Bausteine, Abkürzungen, Klassifizierung und Versionen bleiben; mit „Rückgängig“ zurückzunehmen') + '</fieldset>' +
      '<p class="pv-hilfe">' + esc(tr('Wählen Sie eine oder mehrere Vorlagen. Unter „Grafiken wählen“ lassen sich einzelne Grafiken abwählen.')) + '</p>' +
      '<div class="pv-liste">' + vs.map(zeile).join('') + '</div>' +
      (leer ? '<button type="button" class="option pv-leer" data-leer>' + I('file') + '<span><b>' + esc(tr(leer.name)) + '</b><span>' + esc(tr(leer.kurz)) + '. ' + esc(tr('Ersetzt das aktuelle Projekt sofort.')) + '</span></span></button>' : '');
    /* Vorschaubilder der Grafiken einer Vorlage: beim ersten Aufklappen, mit den Beispielinhalten im aktuellen Design */
    const bilder = async (m) => {
      for (const el of $$('.pv-bild:not([data-da])', m)) {
        el.setAttribute('data-da', '1');
        const k = el.getAttribute('data-pvb'), g = GS.neueGrafik(k);
        if (k === 'lagebild') g.felder.kacheln = A.p.grafiken.slice(0, 3).map((x) => ({ grafik: x.id }));
        const svg = await A.thumb(g, 240);
        if (!box.isConnected) return;
        el.innerHTML = svg;
      }
    };
    const anzahl = () => { let g = 0, n = 0; vs.forEach((v) => { const s = wahl.get(v.id).size; if (s) { g += s; n++; } }); return { g, n }; };
    const zeigen = () => {
      vs.forEach((v) => {
        const s = wahl.get(v.id), n = teile(v).length, c = $('[data-pv="' + v.id + '"]', box);
        c.checked = s.size === n; c.indeterminate = s.size > 0 && s.size < n;
        $$('[data-pm="' + v.id + '"]', box).forEach((x) => { x.checked = s.has(x.getAttribute('data-t')); });
        $('[data-pvn="' + v.id + '"]', box).textContent = s.size && s.size < n ? tr('{a} von {n}', { a: A.zahl(s.size), n: A.zahl(n) }) : tn(n, '1 Grafik', '{n} Grafiken');
        $('.pv-v[data-v="' + v.id + '"]', box).classList.toggle('an', s.size > 0);
      });
      const z = anzahl();
      /* nur Lagebilder gewählt und keine Grafik, die eine Kachel füllen könnte: Hinweis statt eines leeren Lagebilds ohne Erklärung */
      const nurLb = z.g > 0 && vs.every((v) => [...wahl.get(v.id)].every((t) => t === 'lb')), leerLb = nurLb && (ersetzen || !A.p.grafiken.some((g) => g.modul !== 'lagebild'));
      lt.textContent = leerLb ? tr('Das Lagebild bleibt leer: Wählen Sie mindestens eine weitere Grafik.') : z.g ? tr('{g} aus {v}', { g: tn(z.g, '1 Grafik', '{n} Grafiken'), v: tn(z.n, '1 Vorlage', '{n} Vorlagen') }) : '';
      los.disabled = !z.g;
      los.textContent = ersetzen ? (z.g ? tn(z.g, 'Neues Projekt mit 1 Grafik', 'Neues Projekt mit {n} Grafiken') : tr('Neues Projekt anlegen')) : (z.g ? tn(z.g, '1 Grafik hinzufügen', '{n} Grafiken hinzufügen') : tr('Grafiken hinzufügen'));
    };
    box.addEventListener('change', (ev) => {
      const t = ev.target;
      if (t.name === 'pv-ziel') { ersetzen = t.value === 'neu'; return zeigen(); }
      if (t.hasAttribute('data-pv')) { const v = vs.find((x) => x.id === t.getAttribute('data-pv')), s = wahl.get(v.id); s.clear(); if (t.checked) teile(v).forEach((x) => s.add(x[0])); return zeigen(); }
      if (t.hasAttribute('data-pm')) { const s = wahl.get(t.getAttribute('data-pm')), k = t.getAttribute('data-t'); if (t.checked) s.add(k); else s.delete(k); return zeigen(); }
    });
    box.addEventListener('click', (ev) => {
      const a = ev.target.closest('[data-auf]');
      if (a) { const m = $('#pv-' + a.getAttribute('data-auf') + '-m', box), auf = m.hidden; m.hidden = !auf; a.setAttribute('aria-expanded', String(auf)); a.classList.toggle('an', auf); if (auf) bilder(m); return; }
      if (ev.target.closest('[data-leer]')) { d.zu(); A.vorlagenAnlegen([{ v: leer }], { ersetzen: true }); }
    });
    const d = A.dialog({ titel: tr('Projektvorlagen'), inhalt: box, breit: true, knoepfe: [[tr('Abbrechen'), null]], schuetzen: () => anzahl().g > 0 });
    d.classList.add('pv-dlg');
    const fuss = $('.dlg-fuss', d), lt = $('.links-t', fuss); lt.setAttribute('aria-live', 'polite');
    const los = document.createElement('button'); los.type = 'button'; los.className = 'btn primaer'; fuss.appendChild(los);
    los.onclick = () => { const aw = vs.filter((v) => wahl.get(v.id).size).map((v) => ({ v, teile: [...wahl.get(v.id)] })); if (!aw.length) return; d.zu(); A.vorlagenAnlegen(aw, { ersetzen }); };
    zeigen();
    return d;
  };
  /* Grafiken aus Vorlagen anlegen. auswahl: [{ v, teile }] mit teile = Indizes in v.module als Text und 'lb' für das Lagebild (fehlt = alle).
     o.ersetzen: neues Projekt in der Sprache der Oberfläche (alle Projekt-Einstellungen außer Titel und Sprache bleiben, also Design,
     eigene Designs, Bausteine, Abkürzungen, Klassifizierung, Vermerk und Autor, dazu die Versionen),
     sonst hinter der aktuellen Grafik in der Sprache des Projekts. Ein Rückgängig-Schritt. Kacheln im Lagebild zeigen nur auf angelegte Grafiken:
     zuerst die vorgesehenen Kachelgrafiken; ist keine davon gewählt, die übrigen gewählten Grafiken der Vorlage, dann die der anderen
     gewählten Vorlagen (höchstens vier); ist gar keine Grafik gewählt, beim Hinzufügen die Grafiken des Projekts. */
  /* Platzhalter des Lagebilds aus Projektvorlagen: beim Sprachwechsel übersetzbar wie Beispieltexte */
  if (GS.I18N && GS.I18N.inhaltErlauben) GS.I18N.inhaltErlauben(['Lagebild: [Kernaussage des Monats als Satz]', 'Kennzahlen, Status und Ziele auf einen Blick'], 'lagebild');
  A.vorlagenAnlegen = (auswahl, o) => {
    o = o || {};
    const lang = o.ersetzen ? GS.sprache : GS.inhalt, mit = A.mitInhalt || ((l, fn) => fn());
    const lbs = [];
    const gs = mit(lang, () => {
      const out = [];
      (auswahl || []).forEach((a) => {
        const v = a.v; if (!v) return;
        const nimm = a.teile ? new Set(a.teile.map(String)) : null, idx = {};
        v.module.forEach((k, i) => { if ((nimm && !nimm.has(String(i))) || !GS.MODULE[k]) return; const g = GS.neueGrafik(k, !v.leer); g.alt = ''; idx[i] = g; out.push(g); });
        if (v.lagebild && (!nimm || nimm.has('lb'))) {
          const lb = GS.neueGrafik('lagebild'); lb.titel = GS.tmg('lagebild', 'Lagebild: [Kernaussage des Monats als Satz]'); lb.untertitel = GS.tmg('lagebild', 'Kennzahlen, Status und Ziele auf einen Blick'); lb.alt = '';
          const da = v.lagebild.filter((t) => idx[t[0]]);
          lb.felder = da.length === v.lagebild.length ? { spalten: 2, zeilen: 2, kacheln: v.lagebild.map((t) => ({ grafik: idx[t[0]].id, spalte: t[1], zeile: t[2], breite: t[3] || 1, hoehe: t[4] || 1, titel: '' })) }
            : A.kachelRaster(da.map((t) => idx[t[0]]));
          if (!da.length) lbs.push({ lb, eigene: Object.values(idx) });
          out.push(lb);
        }
      });
      return out;
    });
    /* Lagebild ohne gewählte Kachelgrafik: erst jetzt, wenn alle gewählten Grafiken feststehen */
    lbs.forEach((x) => {
      const frei = (l) => l.filter((g) => g.modul !== 'lagebild');
      let quellen = frei(x.eigene).concat(frei(gs).filter((g) => !x.eigene.includes(g)));
      if (!quellen.length && !o.ersetzen) quellen = frei(A.p.grafiken);
      x.lb.felder = A.kachelRaster(quellen.slice(0, 4));
    });
    if (!gs.length) return [];
    if (o.ersetzen) {
      const eine = (auswahl || []).length === 1 && auswahl[0].v;
      const titel = GS.tl(lang, eine && !eine.leer ? eine.name : 'Neues Grafikprojekt');
      A.commit(() => { const meta = Object.assign({}, A.p.meta, { titel, sprache: lang }); A.p = A.normalize({ meta, grafiken: gs, versionen: A.p.versionen }); A.cur = A.p.grafiken[0].id; A.sel = null; A.auswahl.clear(); }, { was: 'alles', neuesProjekt: true });
      A.toast(tr('Projekt „{v}“ angelegt', { v: titel }), tr('Rückgängig'), () => A.undo());
    } else {
      const i = A.p.grafiken.findIndex((x) => x.id === A.cur);
      A.commit(() => { A.p.grafiken.splice(i + 1, 0, ...gs); A.cur = gs[0].id; A.sel = null; }, { was: 'alles' });
      A.aktivZeigen();
      A.toast(tn(gs.length, '1 Grafik hinzugefügt', '{n} Grafiken hinzugefügt'), tr('Rückgängig'), () => A.undo());
    }
    return gs;
  };
  /* Kacheln im einfachen Raster (zwei Spalten, Positionen automatisch) */
  A.kachelRaster = (gs) => ({ spalten: Math.min(2, Math.max(1, gs.length)), zeilen: Math.max(1, Math.ceil(gs.length / 2)), kacheln: gs.map((g) => ({ grafik: g.id, titel: '' })) });
  /* frühere Form: eine Vorlage vollständig als neues Projekt */
  A.vorlageAnlegen = (v) => A.vorlagenAnlegen([{ v }], { ersetzen: true });
  /* Projekt aus einer anderen Studio-Datei übernehmen (zum Beispiel nach einem Update der Anwendung) */
  A.dateiUebernehmen = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.html,.htm,text/html';
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const doc = new DOMParser().parseFromString(String(r.result), 'text/html');
          const st = doc.getElementById('app-state'), gen = doc.querySelector('meta[name="generator"]');
          const vers = gen ? gen.getAttribute('content').replace(/^\D*/, '') : tr('unbekannt');
          const roh = st && st.textContent.trim() ? JSON.parse(st.textContent) : null;
          if (!roh || !roh.projekt) return A.toast(tr('In der Datei steht kein gespeichertes {n}-Projekt', { n: GS.NAME }));
          const n = A.normalize(GS.clone(roh.projekt)), ng = n.grafiken.length, von = n.meta.sprache;
          const box = document.createElement('div');
          const gt = tn(ng, '1 Grafik', '{n} Grafiken');
          box.innerHTML = '<p>' + tr('Datei „{f}“, erstellt mit Version {v} (diese Anwendung: {a}).', { f: esc(f.name), v: esc(vers), a: esc(GS.VERSION) }) + '</p><p>' + (n.versionen.length ? tr('Projekt „{t}“ mit {g} und {v}.', { t: esc(n.meta.titel || ''), g: esc(gt), v: esc(tn(n.versionen.length, '1 gesichertem Stand', '{n} gesicherten Ständen')) }) : tr('Projekt „{t}“ mit {g}.', { t: esc(n.meta.titel || ''), g: esc(gt) })) + '</p>' +
            (roh.cfg && roh.cfg.modus === 'empfaenger' ? '<div class="hinweis-box">' + esc(tr('Die Datei ist ein Empfänger-Export; übernommen werden die darin enthaltenen Grafiken.')) + '</div>' : '') +
            (ng ? '' : '<div class="hinweis-box warn">' + esc(tr('Die Datei enthält keine Grafiken, die diese Fassung lesen kann.')) + '</div>');
          A.dialog({ titel: tr('Aus anderer Studio-Datei übernehmen'), inhalt: box, schmal: true, knoepfe: ng ? [[tr('Abbrechen'), null],
            [tr('Grafiken ergänzen'), () => { A.commit(() => { A.inProjektsprache(A.neueKennungen(n.grafiken), von).forEach((g) => A.p.grafiken.push(g)); }, { was: 'alles' }); A.toast(tn(ng, '1 Grafik ergänzt', '{n} Grafiken ergänzt'), tr('Rückgängig'), () => A.undo()); }],
            [tr('Projekt ersetzen'), () => { A.commit(() => { A.p = n; A.cur = A.p.grafiken[0].id; A.sel = null; A.auswahl.clear(); }, { was: 'alles', neuesProjekt: true }); A.toast(tr('Projekt übernommen'), tr('Rückgängig'), () => A.undo()); }, true]] : [[tr('Schließen'), null, true]] });
        } catch (e) { A.toast(tr('Datei nicht lesbar: {f}', { f: e.message })); }
      };
      r.readAsText(f, 'utf-8');
    };
    inp.click();
  };
  /* Galerie-Suche: gängige Namen, unter denen man eine Form sucht (Deutsch und Englisch), und Füllwörter ohne Aussage */
  A.SUCH_SYN = {
    donut: 'pie torte tortendiagramm kreisdiagramm kuchendiagramm kuchen', linie: 'line liniendiagramm zeitreihe time series trend kurve verlauf',
    roadmap: 'gantt zeitplan projektplan timeline meilensteine', liniennetz: 'gantt zeitplan timeline', saeulen: 'column säulendiagramm stacked bar',
    balken: 'bar balkendiagramm ranking', streuung: 'scatter punktwolke bubble', treemap: 'kacheln', tabelle: 'table', trichter: 'funnel',
    konversion: 'funnel', wasserfall: 'waterfall bridge', kpi: 'kennzahl dashboard', heatmap: 'matrix', halbkreis: 'parliament parlament sitze',
    sankey: 'flow fluss', chord: 'circle kreis verbindungen', netzwerk: 'network graph', ringe: 'progress fortschritt',
    tacho: 'speedometer gauge tachometer', hierarchie: 'org chart orgchart organigram organization chart',
    bahnen: 'swimlane swimlanes lane process flow', themenbaum: 'mind map mindmap topic tree',
    status: 'ampel traffic light rag', zeitstrahl: 'timeline time line chronology'
  };
  A.SUCH_FUELL = new Set(['chart', 'charts', 'diagram', 'diagramm', 'graph', 'grafik', 'plot', 'a', 'the', 'ein', 'eine']);
  A.musterkatalog = () => {
    let n = 0;
    A.commit(() => { GS.MODUL_ORDER.forEach((k) => { if (k === 'lagebild') return; A.p.grafiken.push(GS.neueGrafik(k)); n++; }); }, { was: 'alles' });
    A.toast(tn(n, '1 Grafik angelegt', '{n} Grafiken angelegt'), tr('Rückgängig'), () => A.undo());
  };

  /* ================================================================ Einstellungen, Versionen, JSON */
  A.KLASSEN = ['öffentlich', 'intern', 'vertraulich', 'streng vertraulich'];
  A.einstellungen = () => {
    const m = A.p.meta, klassen = A.KLASSEN.indexOf(m.klassifizierung) < 0 && m.klassifizierung ? A.KLASSEN.concat([m.klassifizierung]) : A.KLASSEN;
    const d = A.dialog({ titel: tr('Projekt-Einstellungen'), schmal: true, inhalt:
      '<div class="feld"><label for="pe-t">' + esc(tr('Titel')) + '</label><input type="text" id="pe-t" value="' + esc(m.titel) + '"></div>' +
      '<div class="feld"><label for="pe-a">' + esc(tr('Autorin oder Autor')) + '</label><input type="text" id="pe-a" value="' + esc(m.autor) + '"></div>' +
      '<div class="zwei"><div class="feld"><label for="pe-k">' + esc(tr('Klassifizierung')) + '</label><select id="pe-k">' + klassen.map((k) => '<option value="' + esc(k) + '"' + (m.klassifizierung === k ? ' selected' : '') + '>' + esc(tr(k)) + '</option>').join('') + '</select></div>' +
      '<div class="feld"><label for="pe-g">' + esc(tr('Design')) + '</label><select id="pe-g">' + GS.Design.optionen(m.gestaltung) + '</select></div></div>' +
      '<div class="feld"><label for="pe-s">' + esc(tr('Sprache der Grafiken')) + '</label><select id="pe-s">' + GS.SPRACHEN.map((s) => '<option value="' + s[0] + '"' + (GS.inhalt === s[0] ? ' selected' : '') + ' lang="' + s[0] + '">' + esc(s[1]) + '</option>').join('') + '</select><div class="hilfe">' + esc(tr('Zahlenformat, Beschriftungen und unveränderte Beispieltexte; eigene Texte bleiben, wie sie sind')) + '</div></div>' +
      '<div class="feld zeile"><input type="checkbox" class="schalter" id="pe-v"' + (m.vermerk ? ' checked' : '') + '><label for="pe-v">' + esc(tr('Klassifizierung in der Fußzeile jeder Grafik zeigen')) + '</label></div>' +
      '<div class="feld"><label for="pe-ab">' + esc(tr('Zusätzliche Abkürzungen für die Prüfung')) + '</label><input type="text" id="pe-ab" value="' + esc(m.abkuerzungen) + '"><div class="hilfe">' + esc(tr('Die Prüfung meldet Wörter ab vier Großbuchstaben als Versalschreibung. Abkürzungen hier eintragen, getrennt durch Leerzeichen oder Komma, z. B. MINT UNESCO')) + '</div></div>',
      knoepfe: [[tr('Abbrechen'), null], [tr('Übernehmen'), (dd) => {
        const lang = $('#pe-s', dd).value, von = GS.inhalt, titel = $('#pe-t', dd).value;
        A.commit(() => {
          const mm = A.p.meta;
          if (titel !== mm.titel) mm.titel = titel;
          mm.autor = $('#pe-a', dd).value; mm.klassifizierung = $('#pe-k', dd).value; GS.Design.insProjekt($('#pe-g', dd).value); mm.vermerk = $('#pe-v', dd).checked; mm.abkuerzungen = $('#pe-ab', dd).value;
          if (lang !== von && GS.I18N.gueltig(lang) && A.inhaltUmstellen) A.inhaltUmstellen(von, lang);
        }, { was: 'alles' });
      }, true]] });
    void d;
  };
  /* Zeitpunkte (Speichern, gesicherte Stände) werden sprachneutral als ISO 8601 abgelegt und in der Sprache der Oberfläche angezeigt;
     ältere Dateien mit bereits formatiertem Text zeigen diesen unverändert */
  A.zeitpunkt = () => new Date().toISOString();
  A.zeitText = (z) => {
    if (typeof z !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(z)) return z == null ? '' : String(z);
    const d = new Date(z); if (isNaN(d.getTime())) return z;
    try { return d.toLocaleString(GS.sprache === 'en' ? 'en-US' : 'de-DE', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return d.toLocaleString(); }
  };
  A.versionen = () => {
    const box = document.createElement('div');
    const render = () => {
      box.innerHTML = '<div class="feld zeile"><input type="text" class="ein" id="v-name" placeholder="' + esc(tr('Bezeichnung des Stands, z. B. Abstimmung Fachbereich')) + '" aria-label="' + esc(tr('Bezeichnung des Stands')) + '"><button type="button" class="btn primaer" id="v-neu">' + esc(tr('Stand sichern')) + '</button></div>' +
        (A.p.versionen.length ? A.p.versionen.slice().reverse().map((v, ri) => { const i = A.p.versionen.length - 1 - ri; return '<div class="bericht-zeile"><div style="flex:1"><b>' + esc(v.name) + '</b><br><small>' + esc(A.zeitText(v.zeit)) + '  ·  ' + esc(tn(+v.anzahl || 0, '1 Grafik', '{n} Grafiken')) + '</small></div><button type="button" class="btn klein" data-v="vergleich" data-i="' + i + '">' + esc(tr('Vergleichen')) + '</button><button type="button" class="btn klein" data-v="wieder" data-i="' + i + '">' + esc(tr('Wiederherstellen')) + '</button><button type="button" class="btn klein gefahr" data-v="weg" data-i="' + i + '">' + esc(tr('Löschen')) + '</button></div>'; }).join('') : '<p class="leer">' + esc(tr('Noch keine gesicherten Stände. Ein Stand wird in der Datei mitgespeichert.')) + '</p>') + '<div id="v-diff"></div>';
      const neu = () => { const n = $('#v-name', box).value.trim() || tr('Stand {n}', { n: A.p.versionen.length + 1 }); const snap = JSON.stringify({ meta: A.p.meta, grafiken: A.p.grafiken }); A.commit(() => A.p.versionen.push({ name: n, zeit: A.zeitpunkt(), anzahl: A.p.grafiken.length, daten: snap }), { was: 'keine' }); render(); A.toast(tr('Stand gesichert')); };
      $('#v-neu', box).onclick = neu;
      $('#v-name', box).onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); neu(); } };
      $$('[data-v]', box).forEach((b) => (b.onclick = () => {
        const i = +b.getAttribute('data-i'), v = A.p.versionen[i]; if (!v) return;
        /* Löschen ohne Rückfrage, aber mit Meldung und „Rückgängig“ (auch Strg+Z im Dialog); danach zeigt der Dialog den alten Stand wieder */
        if (b.getAttribute('data-v') === 'weg') {
          A.commit(() => A.p.versionen.splice(i, 1), { was: 'keine' }); render();
          const f = $('#v-neu', box); if (f) f.focus();
          A.toast(tr('Stand „{v}“ gelöscht', { v: v.name }), tr('Rückgängig'), () => { A.undo(); if (document.contains(box)) render(); });
        }
        else if (b.getAttribute('data-v') === 'wieder') {
          let alt; try { alt = JSON.parse(v.daten); } catch (e) { return A.toast(tr('Datei nicht lesbar: {f}', { f: e.message })); }
          /* wie eine geladene Datei behandeln: Auch Angaben und Designs des Stands werden geprüft */
          const n = A.normalize({ meta: Object.assign({}, alt.meta), grafiken: alt.grafiken }), gs = n.grafiken; if (!gs.length) return A.toast(tr('Dieser Stand enthält keine lesbaren Grafiken'));
          A.commit(() => { A.p.meta = n.meta; A.p.grafiken = gs; A.cur = gs[0].id; A.sel = null; }, { was: 'alles' });
          d.zu(); A.toast(tr('Stand „{v}“ wiederhergestellt', { v: v.name }), tr('Rückgängig'), () => A.undo());
        }
        else { try { $('#v-diff', box).innerHTML = A.vergleich(JSON.parse(v.daten), v.name); } catch (e) { A.toast(tr('Datei nicht lesbar: {f}', { f: e.message })); } }
      }));
    };
    const d = A.dialog({ titel: tr('Versionen'), inhalt: box });
    render();
  };
  A.VERGLEICH = { neu: ['Neu', 'hinweis'], entfernt: ['Entfernt', 'fehler'], 'geändert': ['Geändert', 'warnung'] };
  /* Ort einer Änderung in der Sprache der Oberfläche, wie in der Prüfung (GS.Pruefung.ort: Aussage-Titel, „Knoten, Eintrag 3: Text“,
     „Daten, Zeile 2, Spalte 1“); Pfade außerhalb von Texten und Feldern nach ihrem Bereich. Der Vergleich läuft über das ganze Objekt der
     Grafik, die Pfade der Daten heißen dort daten.zeilen.R.C. */
  A.VERGLEICH_ORTE = { modul: 'Art der Darstellung', kennzeichnung: 'Kennzeichnung', format: 'Format', rahmen: 'Rahmen', anim: 'Animation', interaktion: 'Interaktion', perioden: 'Zeitregler', schrittplan: 'Schrittfolge', schritte: 'Schritte', extras: 'Zusatzelement', anpassungen: 'Elemente in der Grafik', daten: 'Daten', felder: 'Inhalt' };
  A.vergleichOrt = (g, pfad) => {
    if (!pfad) return '';
    const P = GS.Pruefung, ort = (p) => (P && P.ort ? P.ort(g, p) : '');
    let m;
    if ((m = /^daten\.zeilen\.(\d+)\.(\d+)$/.exec(pfad))) return ort('daten.' + m[1] + '.' + m[2]);
    if ((m = /^daten\.zeilen\.(\d+)$/.exec(pfad))) return tr('Daten, Zeile {r}', { r: +m[1] + 1 });
    if (/^daten\.spalten\b/.test(pfad)) return tr('Daten, Spalten');
    if ((m = /^schritte\.(\d+)(?:\.(titel|text))?/.exec(pfad))) return m[2] ? ort('schritte.' + m[1] + '.' + m[2]) : tr('Schritt {n}', { n: +m[1] + 1 });
    if ((m = /^anpassungen\.([^.]+)/.exec(pfad))) { const n = GS.Inspektor && GS.Inspektor.elementName ? GS.Inspektor.elementName(g, null, m[1]) : ''; return n ? tr('Element „{e}“', { e: n }) : tr(A.VERGLEICH_ORTE.anpassungen); }
    const o = ort(pfad); if (o) return o;
    const k = pfad.split('.')[0];
    return A.VERGLEICH_ORTE[k] ? tr(A.VERGLEICH_ORTE[k]) : tr('Weitere Angaben');
  };
  A.vergleich = (alt, name) => {
    const rows = [];
    const ag = new Map((alt.grafiken || []).map((g) => [g.id, g])), ng = new Map(A.p.grafiken.map((g) => [g.id, g]));
    ng.forEach((g, id) => { if (!ag.has(id)) rows.push(['neu', g.titel || A.modulName(g.modul)]); });
    ag.forEach((g, id) => { if (!ng.has(id)) rows.push(['entfernt', g.titel || A.modulName(g.modul)]); });
    ng.forEach((g, id) => {
      const a = ag.get(id); if (!a) return;
      const diffs = []; const walk = (x, y, p) => { if (diffs.length > 200) return; if (typeof x !== typeof y || Array.isArray(x) !== Array.isArray(y)) return diffs.push(p); if (x && typeof x === 'object') { new Set(Object.keys(x).concat(Object.keys(y || {}))).forEach((k) => walk(x[k], (y || {})[k], p ? p + '.' + k : k)); } else if (x !== y) diffs.push(p); };
      walk(a, g, '');
      /* lesbare Orte statt interner Pfade, je Ort einmal */
      const orte = Array.from(new Set(diffs.map((p) => A.vergleichOrt(g, p)).filter(Boolean)));
      if (orte.length) rows.push(['geändert', (g.titel || A.modulName(g.modul)) + ': ' + orte.slice(0, 8).join('; ') + (orte.length > 8 ? ' …' : '')]);
    });
    return '<h3 style="margin-top:16px">' + esc(tr('Unterschiede zum Stand „{v}“', { v: name })) + '</h3>' + (rows.length ? rows.map((r) => '<div class="bericht-zeile"><span class="sev ' + A.VERGLEICH[r[0]][1] + '">' + esc(tr(A.VERGLEICH[r[0]][0])) + '</span><span>' + esc(r[1]) + '</span></div>').join('') : '<p class="leer">' + esc(tr('Keine Unterschiede.')) + '</p>');
  };
  A.jsonLaden = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const o = JSON.parse(r.result); A.jsonUebernehmen(o); } catch (e) { A.toast(tr('Datei konnte nicht gelesen werden: {f}', { f: e.message })); } }; r.readAsText(f); };
    inp.click();
  };
  A.jsonUebernehmen = (o) => {
    if (o && GS.formatBekannt(o.format) && Array.isArray(o.grafiken)) {
      const ohneSprache = !(o.meta && GS.I18N.gueltig(o.meta.sprache));
      const n = A.normalize(GS.clone(o)), ng = n.grafiken.length;
      const fremd = o.grafiken.filter((g) => g && typeof g === 'object' && typeof g.modul === 'string' && !GS.MODULE[g.modul]).map((g) => String(g.titel || g.modul || '?'));
      const fehlt = fremd.length ? '<p>' + esc(tn(fremd.length, 'Die Form einer Grafik kennt diese Fassung noch nicht; sie bleibt erhalten und erscheint als Platzhalter: {l}', 'Die Form von {n} Grafiken kennt diese Fassung noch nicht; sie bleiben erhalten und erscheinen als Platzhalter: {l}', { l: fremd.slice(0, 5).join('; ') + (fremd.length > 5 ? ' …' : '') })) + '</p>' : '';
      if (!ng) return A.toast(tr('Die Datei enthält keine Grafiken, die diese Fassung lesen kann.'));
      A.dialog({ titel: tr('Projekt laden'), schmal: true, inhalt: '<p>' + esc(tn(ng, 'Die Datei enthält 1 Grafik.', 'Die Datei enthält {n} Grafiken.')) + '</p>' + fehlt, knoepfe: [[tr('Abbrechen'), null],
        [tr('Grafiken ergänzen'), () => { A.commit(() => { A.inProjektsprache(A.neueKennungen(n.grafiken), ohneSprache ? null : o.meta.sprache).forEach((g) => A.p.grafiken.push(g)); }, { was: 'alles' }); A.toast(tn(ng, '1 Grafik ergänzt', '{n} Grafiken ergänzt'), tr('Rückgängig'), () => A.undo()); }],
        /* neues Projekt ohne Sprachangabe: Sprache der Oberfläche */
        [tr('Projekt ersetzen'), () => { A.commit(() => { A.p.meta = n.meta; if (ohneSprache) A.p.meta.sprache = GS.sprache; A.p.grafiken = n.grafiken; A.cur = A.p.grafiken[0].id; A.sel = null; A.auswahl.clear(); }, { was: 'alles', neuesProjekt: true }); A.toast(tr('Projekt übernommen'), tr('Rückgängig'), () => A.undo()); }, true]] });
      return;
    }
    if (GS.Copilot) { GS.Copilot.oeffnen({ text: JSON.stringify(o) }); return; }
    A.toast(tr('Kein {n}-Projekt erkannt', { n: GS.NAME }));
  };

  /* ================================================================ Speichern (in place) */
  /* Der KI-Server liefert die Seite mit dem Pfad seiner Brücke und einer dafür gelockerten Sicherheitsrichtlinie aus (seiteHtml in
     mcp/vizfoo-mcp.js). Beides gilt nur für diese Sitzung und gehört nicht in die gespeicherte Datei: Sie gleicht danach der gewöhnlichen. */
  A.ohneBruecke = (doc) => {
    doc.querySelectorAll('meta[name="vizfoo-bruecke"]').forEach((m) => { const n = m.nextSibling; if (n && n.nodeType === 3) n.data = n.data.replace(/^\n/, ''); m.remove(); });
    const r = doc.querySelector('meta[http-equiv="Content-Security-Policy"]');
    if (r) r.setAttribute('content', r.getAttribute('content').replace("connect-src 'self' data: blob:", 'connect-src data: blob:'));
  };
  /* Stand der Datei: neben dem Projekt das Buch der Änderungen. Ältere Fassungen übergehen es, Empfängerfassungen tragen keins */
  A.standDatei = () => {
    GS.Anschluss.abgeben(A.undoS[A.undoS.length - 1]);
    const st = { cfg: A.cfg, projekt: A.p, ansicht: { cur: A.cur } };
    if (A.studio() && A.buch) st.buch = GS.Buch.packen(GS.Runde && GS.Runde.aktiv ? GS.Runde.alsBuch() : A.buch);
    return st;
  };
  A.serialisieren = (stand) => {
    const json = JSON.stringify(stand || A.standDatei()).replace(/</g, '\\u003c');
    const html = A.pristine.replace(/(<script type="application\/json" id="app-state">)[\s\S]*?(<\/script>)/, (_, a, b) => a + json + b);
    return '<!doctype html>\n' + html;
  };
  /* A.speichern(saveAs): siehe 29b-datei.js */

  /* ================================================================ Präsentation und Lesefassung */
  A.praesentieren = (startId) => {
    if ($('.praes')) return;
    /* In einer Runde läuft die Vorführung auf einer Kopie, damit nichts vor Publikum umspringt */
    let P = A.praesStand ? A.praesStand() : null; const stand = () => P || A.p;
    let ids = A.studio() ? stand().grafiken.map((g) => g.id) : A.empfGrafiken().map((g) => g.id);
    if (!ids.length) return;
    let gi = Math.max(0, ids.indexOf(startId || A.cur));
    const vorher = document.activeElement;
    A.menuZu();
    const o = document.createElement('div'); o.className = 'praes'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', tr('Präsentation')); o.tabIndex = -1;
    const kn = (p, ic, label) => '<button type="button" class="btn klein nur-ic" data-p="' + p + '" aria-label="' + esc(tr(label)) + '" title="' + esc(tr(label)) + '">' + I(ic) + '</button>';
    o.innerHTML = '<div class="pb"></div><div class="praes-ut" hidden></div><div class="praes-leiste">' + kn('zurueck', 'chevron-small-left', 'Zurück') + kn('play', 'play', 'Abspielen') + '<span class="t" aria-live="polite"></span>' + kn('weiter', 'chevron-small-right', 'Weiter') + '<label class="btn klein flach"><input type="checkbox" data-p="ut" checked> ' + esc(GS.tm('#praes', 'Untertitel')) + '</label>' + kn('voll', 'fullscreen', 'Vollbild') + kn('ende', 'close', 'Beenden') + '</div>';
    document.body.appendChild(o);
    const pb = $('.pb', o); pb.style.flex = '1'; pb.style.display = 'flex'; pb.style.minHeight = '0';
    const ut = $('.praes-ut', o), tt = $('.t', o);
    let utAn = true;
    const pl = new GS.Player(pb, { projekt: stand, theme: () => stand().meta.gestaltung, rand: 12,
      status: (p) => { const inf = p.info(), s = (inf.steps || [])[inf.k]; tt.textContent = tr('{i} / {n}  ·  Schritt {k} / {N}', { i: gi + 1, n: ids.length, k: inf.k + 1, N: inf.N }); ut.hidden = !(utAn && s && s.text); ut.textContent = s && s.text ? s.text : ''; const b = $('[data-p="play"]', o); b.innerHTML = inf.playing ? I('pause') : I('play'); b.setAttribute('aria-label', inf.playing ? tr('Pause') : tr('Abspielen')); b.title = b.getAttribute('aria-label'); },
      wechsle: (id) => { const j = ids.indexOf(id); if (j >= 0) { gi = j; laden(0); } } });
    const g = () => stand().grafiken.find((x) => x.id === ids[gi]);
    const laden = (k) => pl.laden(g(), { schritt: k, animiert: k === 0 }), letzter = () => pl.laden(g(), { start: 'ende', schritt: 999 });
    /* Nummer der nächsten Folie in Richtung r; die Runde kann dabei auf einen neueren Stand wechseln (lauf.ziel) */
    const lauf = { o, pl, stand, id: () => ids[gi], setze: (p, id) => { P = p; ids = p.grafiken.map((x) => x.id); gi = Math.max(0, ids.indexOf(id)); }, neuZeichnen: (k) => pl.laden(g(), { schritt: k, morph: false }) };
    const naechste = (r) => (lauf.ziel ? lauf.ziel(r) : gi + r);
    const weiter = () => { if (pl.weiter()) return; const n = naechste(1); if (n < ids.length) { gi = n; laden(0); } };
    const zurueck = () => { if (pl.zurueck()) return; const n = naechste(-1); if (n >= 0) { gi = n; letzter(); } };
    const ende = lauf.ende = () => { if (lauf.zu) lauf.zu(); pl.zerstoeren(); o.remove(); document.removeEventListener('keydown', key, true); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (vorher && vorher.focus && document.contains(vorher)) vorher.focus(); };
    const key = (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); ende(); }
      else if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(ev.key)) { if ((ev.key === ' ' || ev.key === 'Enter') && ev.target.closest && ev.target.closest('.praes-leiste, .vt-neu')) return; ev.preventDefault(); ev.stopPropagation(); weiter(); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(ev.key)) { ev.preventDefault(); ev.stopPropagation(); zurueck(); }
      else if (ev.key === 'Home') { ev.preventDefault(); naechste(1); gi = 0; laden(0); }
      else if (ev.key === 'End') { ev.preventDefault(); naechste(1); gi = ids.length - 1; letzter(); }
      else if ((ev.key || '').toLowerCase() === 'p' && !ev.ctrlKey && !ev.metaKey) { pl.playing ? pl.pause() : pl.abspielen(); }
    };
    document.addEventListener('keydown', key, true);
    o.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-p]'); if (!b) { if (!ev.target.closest('.gs-flaeche') && !ev.target.closest('.praes-leiste, .vt-neu')) weiter(); return; }
      const a = b.getAttribute('data-p');
      if (a === 'weiter') weiter(); else if (a === 'zurueck') zurueck(); else if (a === 'ende') ende(); else if (a === 'play') { pl.playing ? pl.pause() : pl.abspielen(); }
      else if (a === 'voll') { if (!document.fullscreenElement) o.requestFullscreen().catch(() => {}); else document.exitFullscreen().catch(() => {}); }
    });
    $('[data-p="ut"]', o).onchange = (e) => { utAn = e.target.checked; pl.melde(); };
    if (o.requestFullscreen && A.studio()) o.requestFullscreen().catch(() => {});
    if (A.praesOffen) A.praesOffen(lauf);
    o.focus();
    laden(0);
  };
  A.lesefassung = (ids) => {
    const vorher = document.activeElement;
    const o = document.createElement('div'); o.className = 'praes lese'; o.style.background = 'var(--weiss)'; o.style.overflowY = 'auto'; o.style.display = 'block';
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', tr('Lesefassung: {t}', { t: A.p.meta.titel || '' })); o.tabIndex = -1;
    o.innerHTML = '<div style="position:sticky;top:0;z-index:5;background:var(--weiss);border-bottom:1px solid var(--g300);padding:8px 16px;display:flex;align-items:center;gap:10px"><b style="color:var(--leit);flex:1">' + esc(tr('Lesefassung: {t}', { t: A.p.meta.titel || '' })) + '</b><button type="button" class="btn" data-zu>' + I('close') + esc(tr('Schließen')) + '</button></div><div class="ls"></div>';
    document.body.appendChild(o);
    const lf = new GS.Lesefassung($('.ls', o), A.p, ids || (A.studio() ? A.p.grafiken.map((g) => g.id) : A.empfGrafiken().map((g) => g.id)));
    lf.starten();
    const zu = () => { lf.abschnitte.forEach((a) => a.pl.zerstoeren()); o.remove(); document.removeEventListener('keydown', k, true); if (vorher && vorher.focus && document.contains(vorher)) vorher.focus(); };
    const k = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); zu(); } };
    document.addEventListener('keydown', k, true);
    $('[data-zu]', o).onclick = zu;
    o.focus();
  };
  A.datentabelle = () => {
    const g = A.g(); if (!g) return;
    let html = '<p>' + esc(g.titel || '') + '</p>';
    if (g.daten && g.daten.spalten && g.daten.spalten.length) html += '<div class="daten-wrap"><table class="daten"><thead><tr>' + g.daten.spalten.map((s) => '<th scope="col"' + (s.typ === 'zahl' ? ' class="zahl"' : '') + '><div class="sk">' + esc(s.label || s.k) + '</div></th>').join('') + '</tr></thead><tbody>' + g.daten.zeilen.map((z) => '<tr>' + z.map((v, i) => '<td style="padding:6px 8px' + (g.daten.spalten[i] && g.daten.spalten[i].typ === 'zahl' ? ';text-align:right' : '') + '">' + esc(typeof v === 'number' ? GS.fmt(v) : v) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    const m = GS.modulVon(g.modul);
    (m.felder || []).filter((f) => f.typ === 'liste' && Array.isArray(g.felder[f.k]) && g.felder[f.k].length).forEach((f) => {
      html += '<h3>' + esc(GS.tm(g.modul, f.label)) + '</h3><div class="daten-wrap"><table class="daten"><thead><tr>' + f.sub.map((s) => '<th scope="col"' + (s.typ === 'zahl' ? ' class="zahl"' : '') + '><div class="sk">' + esc(GS.tm(g.modul, s.label)) + '</div></th>').join('') + '</tr></thead><tbody>' + g.felder[f.k].map((z) => '<tr>' + f.sub.map((s) => '<td style="padding:6px 8px' + (s.typ === 'zahl' ? ';text-align:right' : '') + '">' + esc(z[s.k] == null ? '' : (s.typ === 'zahl' && z[s.k] !== '' ? GS.fmt(GS.num(z[s.k])) : z[s.k])) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    });
    html += '<h3>' + esc(tr('Alternativtext')) + '</h3><p>' + esc(GS.altText(g)) + '</p>';
    A.dialog({ titel: tr('Datentabelle'), inhalt: html, breit: true });
  };
  /* Kurzanleitung; der Hinweis der Edition (hilfeHinweis) bleibt, wie die Edition ihn liefert */
  /* Tasten mit Pluszeichen geschrieben („Strg+S“, „Umschalt+Klick“); A.mac zeigt auf dem Mac ⌘ statt Strg. Das Bearbeiten an Ort und
     Stelle (ein einfacher Klick auf einen Text) und die Befehlszeile beschreibt der Abschnitt „Direkt in der Grafik arbeiten“, den
     26-buehne.js voranstellt; Alt+Klick wählt das Element aus, ohne den Text zu öffnen. */
  A.TASTEN = [['Strg+S', 'Speichern'], ['Ziehen in der Grafikliste', 'Reihenfolge ändern; mit der Tastatur Alt+Pfeil oben oder unten'], ['Strg+Z, Strg+Y', 'Rückgängig, Wiederholen'], ['Pfeil rechts, links', 'Nächster, vorheriger Schritt'], ['Leertaste', 'Abspielen und Pause'], ['F5', 'Präsentieren'], ['Alt+Klick', 'Element auswählen, ohne den Text zu bearbeiten'],
    ['Alt+Pfeiltasten', 'Ausgewähltes Element verschieben (mit Umschalt größer)'], ['Entf', 'Zusatzelement löschen oder Element ausblenden'], ['Strg+Klick, Umschalt+Klick', 'Mehrere Grafiken oder Vorlagen auswählen'], ['Esc', 'Auswahl aufheben']];
  A.hilfe = () => A.dialog({ titel: tr('Kurzanleitung'), inhalt:
    (GS.etext('hilfeHinweis', '') ? '<div class="hinweis-box">' + GS.etext('hilfeHinweis', '') + '</div>' : '') +
    '<h3>' + esc(tr('Arbeitsweise')) + '</h3><ol><li>' + tr('Neue Grafik aus der Modulbibliothek wählen oder mit {a} erzeugen.', { a: GS.ASSISTENT_H }) + '</li><li>' + esc(tr('Inhalte im Reiter „Inhalt“, Werte im Reiter „Daten“ pflegen; Texte per Klick direkt auf der Grafik ändern.')) + '</li><li>' + esc(tr('Aufbau und Animation im Reiter „Schritte“ festlegen, mit der Steuerleiste prüfen.')) + '</li><li>' + esc(tr('Prüfung ansehen, dann exportieren oder präsentieren.')) + '</li></ol>' +
    '<h3>' + esc(tr('Tastenkürzel')) + '</h3><table class="daten"><tbody>' + A.TASTEN.map((r) => '<tr><td style="padding:6px 8px"><b>' + esc(A.mac(tr(r[0]))) + '</b></td><td style="padding:6px 8px">' + esc(tr(r[1])) + '</td></tr>').join('') + '</tbody></table>' });

  /* ================================================================ Start */
  A.init = async () => {
    /* Ausgangszustand der Datei ohne die zur Laufzeit entpackten Teile (data-z): so bleibt die gespeicherte Datei kompakt */
    const kl = document.documentElement.cloneNode(true); kl.querySelectorAll('[data-z]').forEach((n) => n.remove());
    A.ohneBruecke(kl); A.pristine = GS.Runde ? GS.Runde.sauber(kl.outerHTML) : kl.outerHTML;
    GS.loadIcons();
    let raw = (document.getElementById('app-state') || {}).textContent || '', st = null, kaputt = false;
    try { st = raw.trim() ? JSON.parse(raw) : null; } catch (e) { kaputt = true; console.warn('Gespeicherter Stand nicht lesbar', e); }
    A.cfg = Object.assign({ modus: 'studio' }, (st && st.cfg) || {});
    A.p = st && st.projekt ? A.normalize(st.projekt) : A.beispielProjekt();
    GS.Anschluss.oeffnen(A.p, st && st.buch);
    A.ausDatei = !!(st && st.projekt);
    /* noch nie gespeichert: Kennung aus Zufall. Zwei Präsentationen aus demselben Beispielprojekt gelten so nie als dieselbe */
    if (!A.ausDatei) A.buch.id = GS.Buch.neueId();
    /* Empfängerfassung: Oberfläche in der Sprache des Projekts (nicht gemerkt); im Studio die Wahl im Browser. Ist im Browser nichts
       gemerkt und gibt die Edition keine Sprache vor, folgt auch das Studio der Sprache des gespeicherten Projekts (ohne sie zu merken). */
    const vorgabe = GS.EDITION.vorgaben && GS.EDITION.vorgaben.sprache;
    if (!A.studio()) GS.spracheSetzen(A.p.meta.sprache, false);
    else if (st && st.projekt && GS._spracheGemerkt === false && !GS.I18N.gueltig(vorgabe) && GS.I18N.gueltig(A.p.meta.sprache)) GS.spracheSetzen(A.p.meta.sprache, false);
    try { document.documentElement.lang = GS.sprache; } catch (e) { /* ohne Dokument */ }
    A.cur = (st && st.ansicht && st.ansicht.cur && A.p.grafiken.some((g) => g.id === st.ansicht.cur)) ? st.ansicht.cur : (A.studio() ? (A.p.grafiken[0] || {}).id : (A.empfGrafiken()[0] || {}).id);
    A.tab = 'inhalt';
    try { await Promise.all([].concat(...Object.values(GS.EDITION.schriften).map((s) => { const fam = String(s.css || '').split(',')[0].trim(); return (s.schnitte || []).map((x) => document.fonts.load(x.css + ' 20px ' + fam)); }))); } catch (e) { /* ohne Schriftladen weiter */ }
    GS._mcache.clear();
    if (A.cfg.start === 'scroll' && !A.studio()) { document.getElementById('app').innerHTML = ''; document.getElementById('app').style.display = 'block'; document.getElementById('app').style.height = 'auto'; document.getElementById('app').style.overflow = 'visible'; const lf = new GS.Lesefassung(document.getElementById('app'), A.p, A.empfGrafiken().map((g) => g.id)); await lf.starten(); A.titelSetzen(); window.__gsBereit = true; return; }
    A.shell();
    if (A.studio()) { Object.assign(A.paneele, A.cfg.paneele || {}); A.paneeleSetzen(); }
    await A.ladeGrafik({ neu: true, morph: false });
    if (!A.studio()) { A.player.zuSchritt(0, false); if (A.cfg.start === 'auto') A.player.abspielen({ schleife: true }); else A.player.zuSchritt(0, true); }
    A.titelSetzen();
    if (A.studio()) {
      A.einstieg(); window.addEventListener('hashchange', () => A.einstieg());
      if (kaputt) GS.Sicherung.unlesbar(raw); else GS.Sicherung.start();
    }
    window.__gsBereit = true;
  };
  /* Einstiegslinks (README, Website, Galerie): #module=<schluessel> legt die Form mit Beispielinhalt an, #example=<id> öffnet ein
     Beispielprojekt, #gallery öffnet die Galerie. Nur bekannte Schlüssel; danach wird der Anker entfernt, damit Neuladen nichts doppelt anlegt. */
  A.einstieg = () => {
    const h = String(location.hash || '').replace(/^#/, ''); if (!h) return false;
    const m = /^(module|modul)=([a-z0-9_-]+)$/i.exec(h), b = /^(example|beispiel)=([a-z0-9_-]+)$/i.exec(h);
    let ok = false;
    if (m && GS.MODULE[m[2]]) { A.neueGrafik(m[2], true); ok = true; }
    else if (b && GS.Beispiele && GS.Beispiele.liste.some((x) => x.id === b[2])) { A.beispielLaden(b[2]); ok = true; }
    else if (/^(gallery|galerie)$/i.test(h)) { A.galerie(); ok = true; }
    else if (m) A.toast(tr('Die Form „{k}“ gibt es nicht. Die Galerie zeigt alle Formen.', { k: m[2] }), tr('Galerie öffnen'), () => A.galerie());
    else if (b) A.toast(tr('Das Beispielprojekt „{k}“ gibt es nicht.', { k: b[2] }), tr('Beispielprojekte'), () => A.beispielWahl());
    if (ok) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file: ohne Verlauf */ } }
    return ok;
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', A.init); else setTimeout(A.init, 0);
})();
