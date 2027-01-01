/* vizfoo · Mehrere Grafiken ändern: Assistent in drei Schritten (Grafiken wählen, Änderungen festlegen, prüfen).
   Alle Änderungen werden als ein Schritt angewendet und lassen sich mit einem Rückgängig zurücknehmen.
   Suchen und Ersetzen fasst nur freie Texte an, nie Schlüssel, Symbole oder Auswahlwerte.
   Textfelder: Tippen schaltet die Änderung ein, Leeren des Feldes wieder aus. Wer einen Wert in allen Grafiken leeren will,
   schaltet die Änderung bei leerem Feld mit dem Schalter ein; der Platzhalter sagt dann, was geschieht (zum Beispiel „leer: Quellen werden entfernt“). */
'use strict';

(() => {
  const A = GS.App, esc = GS.esc;
  const I = (n) => GS.ikon(n);
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const S = GS.Sammel = {};
  const hatFeld = (m, k) => !!(m && (m.felder || []).some((f) => f.k === k));
  /* Texte der Oberfläche beim Zeichnen übersetzen; die Listen unten bleiben deutsch */
  const tt = (s, p) => GS.t(s, p), ttn = (n, a, b, p) => GS.tn(n, a, b, p);
  const tk = (s, p) => GS.tm('#inspektor', s, p);
  const mname = (k) => (GS.MODULE[k] ? GS.tm(k, GS.MODULE[k].name) : String(k || ''));
  /* Bezeichnung mitten im englischen Satz klein schreiben (Satzanfang groß, sonst klein) */
  const klein = (s) => (GS.sprache !== 'de' && /^[A-Z][a-z]/.test(s || '') ? s[0].toLowerCase() + s.slice(1) : s);

  /* ---------------------------------------------------------------- Änderungsarten */
  S.ARTEN = [
    { k: 'quelle', gruppe: 'Angaben unter der Grafik', label: 'Quelle', typ: 'text', ph: 'zum Beispiel Controlling, Stand Oktober 2026', leer: 'leer: Quellen werden entfernt', pfad: () => 'quelle' },
    { k: 'fussnote', gruppe: 'Angaben unter der Grafik', label: 'Fußnote', typ: 'text', ph: 'zum Beispiel Werte gerundet', leer: 'leer: Fußnoten werden entfernt', pfad: () => 'fussnote' },
    { k: 'kennzeichnung', gruppe: 'Angaben unter der Grafik', label: 'Kennzeichnung', typ: 'wahl', opt: () => GS.KENNZEICHNUNG, pfad: () => 'kennzeichnung' },
    { k: 'einheit', gruppe: 'Zahlen', label: 'Einheit', typ: 'text', ph: 'zum Beispiel %, Mio. Euro, Tage', leer: 'leer: Einheiten werden entfernt', passt: (g, m) => hatFeld(m, 'einheit'), grund: 'ohne Einheitenfeld', pfad: () => 'felder.einheit' },
    { k: 'dec', gruppe: 'Zahlen', label: 'Nachkommastellen', typ: 'zahl', ph: 'zum Beispiel 1', leer: 'leer: automatisch', passt: (g, m) => hatFeld(m, 'dec'), grund: 'ohne Feld für Nachkommastellen', pfad: () => 'felder.dec', wert: (g, m, v) => (String(v == null ? '' : v).trim() === '' ? '' : GS.num(v)) },
    { k: 'format', gruppe: 'Fläche', label: 'Format', typ: 'wahl', opt: () => Object.keys(GS.FORMATE).map((k) => [k, GS.FORMATE[k].name]), pfad: () => 'format' },
    { k: 'rahmen', gruppe: 'Fläche', label: 'Rahmen', typ: 'wahl', opt: () => GS.RAHMEN, pfad: () => 'rahmen' },
    { k: 'aufbau', gruppe: 'Animation', label: 'Aufbau', typ: 'wahl', opt: () => [['schritte', 'Schritt für Schritt (Standard der Darstellung)'], ['alles', 'Alles auf einmal']],
      passt: (g, m, v) => !!m.key && (v !== 'alles' || (m.plaene || []).some((p) => p[0] === 'alles')), grund: 'ohne Aufbau „alles auf einmal“', pfad: () => 'schrittplan',
      wert: (g, m, v) => (v === 'alles' ? 'alles' : (m.planStd || (m.plaene || [['std']])[0][0])) },
    { k: 'tempo', gruppe: 'Animation', label: 'Tempo', typ: 'wahl', opt: () => [['ruhig', 'ruhig'], ['normal', 'normal'], ['zuegig', 'zügig']], pfad: () => 'anim.tempo' },
    { k: 'halten', gruppe: 'Animation', label: 'Haltezeit je Schritt in Sekunden', typ: 'zahl', ph: 'zum Beispiel 2', leer: 'leer: 2 Sekunden (Standard)', pfad: () => 'anim.halten', wert: (g, m, v) => (String(v == null ? '' : v).trim() === '' ? 2 : GS.num(v)) },
    { k: 'hinweise', gruppe: 'Interaktion', label: 'Hinweise beim Darüberfahren', typ: 'anaus', pfad: () => 'interaktion.hinweise', wert: (g, m, v) => v === 'an' },
    { k: 'hervorheben', gruppe: 'Interaktion', label: 'Verbundene Elemente hervorheben', typ: 'anaus', pfad: () => 'interaktion.hervorheben', wert: (g, m, v) => v === 'an' },
    { k: 'legende', gruppe: 'Interaktion', label: 'Reihen über die Legende ein- und ausblenden', typ: 'anaus', pfad: () => 'interaktion.legende', wert: (g, m, v) => v === 'an' },
    { k: 'anpassungen', gruppe: 'Aufräumen', label: 'Manuelle Anpassungen an Elementen entfernen', typ: 'ja', pfad: () => 'anpassungen', wert: () => ({}) }
  ];
  S.BEREICHE = [['titel', 'Titel und Untertitel'], ['angaben', 'Quelle, Fußnote, Alternativtext'], ['inhalt', 'Inhalte, Schritte, Zusatzelemente'], ['daten', 'Datentabellen']];

  /* freie Texte einer Grafik als {pfad, wert} */
  S.textStellen = (g, bereiche) => {
    const m = GS.modulVon(g.modul), out = [];
    const push = (pfad, v) => { if (typeof v === 'string' && v) out.push({ pfad, wert: v }); };
    if (bereiche.titel) ['titel', 'untertitel'].forEach((k) => push(k, g[k]));
    if (bereiche.angaben) ['quelle', 'fussnote', 'alt'].forEach((k) => push(k, g[k]));
    if (bereiche.inhalt) {
      const lauf = (defs, obj, pfad) => (defs || []).forEach((f) => {
        const v = obj ? obj[f.k] : undefined, p = pfad + f.k;
        if (f.typ === 'text' || f.typ === 'area' || f.typ === 'strs') push(p, v);
        else if (f.typ === 'liste' && Array.isArray(v)) v.forEach((it, i) => lauf(f.sub, it, p + '.' + i + '.'));
      });
      lauf(m.felder, g.felder, 'felder.');
      (g.schritte || []).forEach((s, i) => { if (s) { push('schritte.' + i + '.titel', s.titel); push('schritte.' + i + '.text', s.text); } });
      (g.extras || []).forEach((x, i) => push('extras.' + i + '.text', x && x.text));
    }
    if (bereiche.daten && g.daten) {
      (g.daten.spalten || []).forEach((sp, c) => {
        push('daten.spalten.' + c + '.label', sp.label);
        if (sp.typ === 'text' || sp.typ === 'periode') (g.daten.zeilen || []).forEach((z, r) => push('daten.zeilen.' + r + '.' + c, z && z[c]));
      });
    }
    return out;
  };
  S.muster = (s) => {
    if (!s || !s.von) return null;
    let q = s.von.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (s.wort) q = '(?<![\\p{L}\\p{N}])' + q + '(?![\\p{L}\\p{N}])';
    return new RegExp(q, 'gu' + (s.gross ? '' : 'i'));
  };

  /* Änderungen auf eine Grafik anwenden (verändert g). Ergebnis: Status je Art und Ersetzungen */
  S.wende = (g, ae) => {
    const m = GS.modulVon(g.modul), status = {}, ersetzt = [];
    S.ARTEN.forEach((a) => {
      if (!(a.k in ae)) return;
      const v = ae[a.k];
      if (a.passt && !a.passt(g, m, v)) { status[a.k] = 'passt'; return; }
      const pfad = a.pfad(g, m), neu = a.wert ? a.wert(g, m, v) : v, alt = GS.get(g, pfad);
      if (JSON.stringify(alt == null ? (typeof neu === 'object' ? {} : '') : alt) === JSON.stringify(neu)) { status[a.k] = 'gleich'; return; }
      GS.set(g, pfad, GS.clone(neu)); status[a.k] = 'neu';
    });
    const re = S.muster(ae.suchen);
    if (re) S.textStellen(g, ae.suchen.bereiche || {}).forEach((st) => {
      let n = 0; const neu = st.wert.replace(re, () => { n++; return ae.suchen.nach || ''; });
      if (n) { GS.set(g, st.pfad, neu); ersetzt.push({ pfad: st.pfad, vorher: st.wert, nachher: neu, n }); }
    });
    return { status, ersetzt, geaendert: Object.values(status).includes('neu') || ersetzt.length > 0 };
  };

  /* Wirkung berechnen, ohne etwas zu ändern */
  S.planen = (ids, ae) => {
    const proArt = {}, grafiken = [];
    let treffer = 0, trefferGrafiken = 0; const beispiele = [];
    ids.forEach((id) => {
      const g0 = A.p.grafiken.find((x) => x.id === id); if (!g0) return;
      const g = GS.clone(g0), r = S.wende(g, ae);
      Object.keys(r.status).forEach((k) => { const p = proArt[k] = proArt[k] || { neu: 0, gleich: 0, passt: 0 }; p[r.status[k]]++; });
      if (r.ersetzt.length) { trefferGrafiken++; r.ersetzt.forEach((e) => { treffer += e.n; if (beispiele.length < 8) beispiele.push(Object.assign({ titel: g0.titel || mname(g0.modul) }, e)); }); }
      grafiken.push({ id, nachher: g, geaendert: r.geaendert });
    });
    return { proArt, treffer, trefferGrafiken, beispiele, grafiken, anzahl: grafiken.filter((x) => x.geaendert).length };
  };

  /* anwenden: ein Rückgängig-Schritt für alles */
  S.anwenden = (ids, ae) => {
    const plan = S.planen(ids, ae);
    if (!plan.anzahl) { A.toast(tt('Keine Grafik hat sich geändert')); return plan; }
    A.commit(() => ids.forEach((id) => { const g = A.p.grafiken.find((x) => x.id === id); if (g) S.wende(g, ae); }), { was: 'alles' });
    A.toast(ttn(plan.anzahl, '1 Grafik geändert', '{n} Grafiken geändert'), tt('Rückgängig'), () => A.undo());
    return plan;
  };

  /* Anzeige einer Änderungsart und ihrer Werte (Oberflächensprache) */
  S.label = (a) => tk(a.label);
  S.optText = (o) => tk(o[1]);
  /* Satz mit fett gesetztem Teil: vorlage enthält {x}, an dessen Stelle fett eingesetzt wird */
  const mitFett = (vorlage, fett, werte) => esc(tt(vorlage, Object.assign({}, werte, { x: '\u0001' }))).replace('\u0001', '<b>' + esc(fett) + '</b>');
  const fundText = (treffer, gr) => tt('{a} in {b}', { a: ttn(treffer, '1 Fundstelle', '{n} Fundstellen'), b: ttn(gr, '1 Grafik', '{n} Grafiken') });

  /* ---------------------------------------------------------------- Assistent */
  S.oeffnen = (vorauswahl) => {
    const Z = {
      schritt: 1, such: '',
      ids: new Set((vorauswahl && vorauswahl.length ? vorauswahl : A.p.grafiken.map((g) => g.id)).filter((id) => A.p.grafiken.some((g) => g.id === id))),
      ae: {}, suchen: { von: '', nach: '', gross: false, wort: false, bereiche: { titel: true, angaben: true, inhalt: true, daten: true } }
    };
    const box = document.createElement('div'); box.className = 'sm';
    const d = A.dialog({ titel: tt('Mehrere Grafiken ändern'), inhalt: box, breit: true, knoepfe: [] });
    const fuss = $('.dlg-fuss', d);
    const reihenfolge = () => A.p.grafiken.filter((g) => Z.ids.has(g.id)).map((g) => g.id);
    const aenderungen = () => Object.assign({}, Z.ae, Z.suchen.von ? { suchen: Z.suchen } : {});
    const hatAenderung = () => Object.keys(Z.ae).length > 0 || !!Z.suchen.von;
    const SCHRITTE = [[1, 'Grafiken wählen'], [2, 'Änderungen festlegen'], [3, 'Prüfen und anwenden']];
    /* Zahlenfelder mit ungültigem Inhalt sperren den Schritt „Prüfen und anwenden“, statt als 0 zu wirken */
    const ungueltig = () => S.ARTEN.some((a) => a.typ === 'zahl' && a.k in Z.ae && String(Z.ae[a.k]).trim() !== '' && !GS.isNum(Z.ae[a.k]));
    const erreichbar = (n) => n === 1 || (n === 2 && Z.ids.size > 0) || (n === 3 && Z.ids.size > 0 && hatAenderung() && !ungueltig());

    const kopf = () => '<ol class="sm-schritte" aria-label="' + esc(tt('Schritte')) + '">' + SCHRITTE.map(([n, t]) => '<li><button type="button" data-sm-schritt="' + n + '"' + (Z.schritt === n ? ' aria-current="step" class="aktiv"' : (n < Z.schritt ? ' class="fertig"' : '')) + (erreichbar(n) ? '' : ' disabled') + '><span class="n">' + (n < Z.schritt ? I('confirm') : n) + '</span>' + esc(tt(t)) + '</button></li>').join('') + '</ol>';

    const fussRendern = () => {
      fuss.innerHTML = '<span class="links-t"></span>';
      const knopf = (html, fn, art, aus) => { const b = document.createElement('button'); b.className = 'btn' + (art ? ' ' + art : ''); b.innerHTML = html; b.disabled = !!aus; b.onclick = fn; fuss.appendChild(b); return b; };
      $('.links-t', fuss).textContent = tt('{a} von {b} Grafiken ausgewählt', { a: Z.ids.size, b: A.p.grafiken.length });
      knopf(esc(tt('Abbrechen')), () => d.zu(), 'flach');
      if (Z.schritt > 1) knopf(I('chevron-small-left') + esc(tt('Zurück')), () => gehe(Z.schritt - 1));
      if (Z.schritt < 3) knopf(esc(tt('Weiter')) + I('chevron-small-right'), () => gehe(Z.schritt + 1), 'primaer', !erreichbar(Z.schritt + 1));
      else { const p = S.planen(reihenfolge(), aenderungen()); knopf(I('confirm') + esc(ttn(p.anzahl, '1 Grafik ändern', '{n} Grafiken ändern')), () => { S.anwenden(reihenfolge(), aenderungen()); if (A.auswahlLeeren) A.auswahlLeeren(); d.zu(); }, 'primaer', !p.anzahl); }
    };
    const gehe = (n) => { if (!erreichbar(n)) return; Z.schritt = n; rendern(); const f = $('.sm-inhalt input, .sm-inhalt select, .sm-inhalt button', box); if (f) f.focus({ preventScroll: true }); };

    /* Schritt 1: Grafiken */
    const schritt1 = () => {
      const mods = {}; A.p.grafiken.forEach((g) => { mods[g.modul] = (mods[g.modul] || 0) + 1; });
      const q = Z.such.toLowerCase().trim(), sichtbar = A.p.grafiken.filter((g) => !q || ((g.titel || '') + ' ' + (GS.modulVon(g.modul)).name + ' ' + mname(g.modul)).toLowerCase().indexOf(q) >= 0);
      return '<div class="sm-leiste"><button type="button" class="btn klein" data-sm="alle">' + esc(tt('Alle')) + '</button><button type="button" class="btn klein" data-sm="keine">' + esc(tt('Keine')) + '</button>' +
        '<select class="sel klein" data-sm="art" aria-label="' + esc(tt('Alle einer Darstellung auswählen')) + '"><option value="">' + esc(tt('Alle einer Darstellung …')) + '</option>' + Object.keys(mods).map((k) => '<option value="' + k + '">' + esc(mname(k)) + ' (' + mods[k] + ')</option>').join('') + '</select>' +
        '<input class="ein" data-sm="such" placeholder="' + esc(tt('Titel oder Darstellung suchen')) + '" aria-label="' + esc(tt('Grafiken suchen')) + '" value="' + esc(Z.such) + '"></div>' +
        '<div class="sm-raster" role="group" aria-label="' + esc(tt('Grafiken')) + '">' + sichtbar.map((g) => { const i = A.p.grafiken.indexOf(g), an = Z.ids.has(g.id); return '<label class="sm-karte' + (an ? ' an' : '') + '"><input type="checkbox" data-sm-id="' + esc(g.id) + '"' + (an ? ' checked' : '') + '><span class="vorschau" data-sm-v="' + esc(g.id) + '"></span><b>' + (i + 1) + '  ' + esc(g.titel || tt('(ohne Titel)')) + '</b><small>' + esc(mname(g.modul)) + '</small></label>'; }).join('') + (sichtbar.length ? '' : '<p class="leer">' + esc(tt('Keine Grafik passt zur Suche.')) + '</p>') + '</div>';
    };

    /* Schritt 2: Änderungen */
    const passtZahl = (a, v) => { if (!a.passt) return null; const ids = reihenfolge(); const n = ids.filter((id) => { const g = A.p.grafiken.find((x) => x.id === id); return a.passt(g, GS.modulVon(g.modul), v); }).length; return { n, von: ids.length }; };
    const zeile = (a) => {
      const an = a.k in Z.ae, v = an ? Z.ae[a.k] : '', pz = passtZahl(a, v === '' ? undefined : v), lab = S.label(a);
      const hinweis = pz && pz.n < pz.von ? '<span class="sm-passt">' + esc(tt('passt zu {n} von {m}', { n: pz.n, m: pz.von })) + '</span>' : '';
      let ctl = '';
      if (a.typ === 'wahl') ctl = '<select class="sel klein" data-sm-art="' + a.k + '" aria-label="' + esc(lab) + '"><option value="">' + esc(tt('unverändert')) + '</option>' + a.opt().map((o) => '<option value="' + esc(o[0]) + '"' + (an && String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(S.optText(o)) + '</option>').join('') + '</select>';
      else if (a.typ === 'anaus') ctl = '<select class="sel klein" data-sm-art="' + a.k + '" aria-label="' + esc(lab) + '"><option value="">' + esc(tt('unverändert')) + '</option><option value="an"' + (v === 'an' ? ' selected' : '') + '>' + esc(tt('einschalten')) + '</option><option value="aus"' + (v === 'aus' ? ' selected' : '') + '>' + esc(tt('ausschalten')) + '</option></select>';
      else if (a.typ === 'ja') ctl = '';
      else ctl = '<input class="ein" data-sm-art="' + a.k + '" ' + (a.typ === 'zahl' ? 'inputmode="decimal" ' : '') + 'placeholder="' + esc(an && a.leer ? tt(a.leer) : a.ph ? tt(a.ph) : '') + '" aria-label="' + esc(lab) + '" value="' + esc(an ? String(v) : '') + '"' + (an ? '' : ' data-leer="1"') + (an && a.typ === 'zahl' && String(v).trim() !== '' && !GS.isNum(v) ? ' aria-invalid="true" title="' + esc(tt('Keine gültige Zahl')) + '"' : '') + '>';
      /* Name des Schalters: Zeilen vom Typ „ja“ sind selbst eine Handlung (Aufräumen) und heißen wie ihre Bezeichnung, die übrigen „{l} ändern“ */
      const schalter = a.typ === 'wahl' || a.typ === 'anaus' ? '' : '<input type="checkbox" class="schalter" data-sm-an="' + a.k + '" aria-label="' + esc(a.typ === 'ja' ? lab : tt('{l} ändern', { l: klein(lab) })) + '"' + (an ? ' checked' : '') + '>';
      return '<div class="sm-zeile' + (an ? ' an' : '') + '">' + (schalter || '<span class="sm-platz"></span>') + '<span class="sm-lbl">' + esc(lab) + hinweis + '</span><span class="sm-ctl">' + ctl + '</span></div>';
    };
    const zaehleSuche = () => { if (!Z.suchen.von) return tt('Suchbegriff eingeben'); const p = S.planen(reihenfolge(), { suchen: Z.suchen }); return p.treffer ? fundText(p.treffer, p.trefferGrafiken) : tt('Keine Fundstelle'); };
    const schritt2 = () => {
      const gruppen = []; S.ARTEN.forEach((a) => { let gr = gruppen.find((x) => x[0] === a.gruppe); if (!gr) gruppen.push(gr = [a.gruppe, []]); gr[1].push(a); });
      const s = Z.suchen;
      return '<p class="sm-intro">' + esc(tt('Nur was Sie hier einschalten oder auswählen, wird geändert. Alles andere bleibt, wie es ist.')) + '</p><div class="sm-spalten"><div>' +
        gruppen.map(([t, arten]) => '<section class="sm-gruppe"><h3>' + esc(tk(t)) + '</h3>' + arten.map(zeile).join('') + '</section>').join('') + '</div><div>' +
        '<section class="sm-gruppe"><h3>' + esc(tt('Suchen und Ersetzen')) + '</h3><div class="feld"><label for="sm-von">' + esc(tt('Suchen')) + '</label><input id="sm-von" class="ein" data-sm-s="von" value="' + esc(s.von) + '" placeholder="' + esc(tt('zum Beispiel Q3 2026')) + '"></div>' +
        '<div class="feld"><label for="sm-nach">' + esc(tt('Ersetzen durch')) + '</label><input id="sm-nach" class="ein" data-sm-s="nach" value="' + esc(s.nach) + '" placeholder="' + esc(tt('leer = Fundstelle entfernen')) + '"></div>' +
        '<div class="feld zeile"><input type="checkbox" class="schalter" id="sm-gross" data-sm-o="gross"' + (s.gross ? ' checked' : '') + '><label for="sm-gross">' + esc(tt('Groß- und Kleinschreibung beachten')) + '</label></div>' +
        '<div class="feld zeile"><input type="checkbox" class="schalter" id="sm-wort" data-sm-o="wort"' + (s.wort ? ' checked' : '') + '><label for="sm-wort">' + esc(tt('Nur ganze Wörter')) + '</label></div>' +
        '<div class="feld"><span class="lbl">' + esc(tt('Suchen in')) + '</span>' + S.BEREICHE.map(([k, t]) => '<div class="feld zeile" style="margin:4px 0"><input type="checkbox" id="sm-b-' + k + '" data-sm-b="' + k + '"' + (s.bereiche[k] ? ' checked' : '') + '><label for="sm-b-' + k + '">' + esc(tt(t)) + '</label></div>').join('') + '</div>' +
        '<p class="sm-fund" aria-live="polite">' + esc(zaehleSuche()) + '</p><p class="hilfe">' + esc(tt('Symbole, Auswahlwerte und Zahlen bleiben unberührt.')) + '</p></section></div></div>';
    };

    /* Schritt 3: Prüfen */
    const wertText = (a, v) => { if (a.typ === 'ja') return tk('ja'); if (a.typ === 'anaus') return v === 'an' ? tt('einschalten') : tt('ausschalten'); if (a.typ === 'wahl') { const o = a.opt().find((x) => String(x[0]) === String(v)); return o ? S.optText(o) : v; } return String(v).trim() === '' ? (a.leer ? tt(a.leer) : tt('(leer)')) : tt('„{v}“', { v }); };
    const markiere = (alt, neu) => { let i = 0; while (i < alt.length && alt[i] === neu[i]) i++; let j = 0; while (j < alt.length - i && j < neu.length - i && alt[alt.length - 1 - j] === neu[neu.length - 1 - j]) j++; const kurz = (s) => (s.length > 60 ? '…' + s.slice(-60) : s); return { vor: kurz(alt.slice(0, i)), weg: alt.slice(i, alt.length - j), neu: neu.slice(i, neu.length - j), nach: alt.slice(alt.length - j).slice(0, 60) }; };
    const schritt3 = () => {
      const p = S.planen(reihenfolge(), aenderungen());
      const zeilen = S.ARTEN.filter((a) => a.k in Z.ae).map((a) => { const x = p.proArt[a.k] || { neu: 0, gleich: 0, passt: 0 }; const teile = [ttn(x.neu, '1 geändert', '{n} geändert')]; if (x.gleich) teile.push(ttn(x.gleich, '1 schon so', '{n} schon so')); if (x.passt) teile.push(tt('{n} {g}', { n: x.passt, g: tt(a.grund || 'nicht anwendbar') })); return '<tr><td>' + esc(S.label(a)) + '</td><td>' + esc(wertText(a, Z.ae[a.k])) + '</td><td>' + esc(teile.join(', ')) + '</td></tr>'; });
      if (Z.suchen.von) zeilen.push('<tr><td>' + esc(tt('Suchen und Ersetzen')) + '</td><td>' + esc(tt('„{a}“ → „{b}“', { a: Z.suchen.von, b: Z.suchen.nach })) + '</td><td>' + esc(p.treffer ? fundText(p.treffer, p.trefferGrafiken) : tt('Keine Fundstelle')) + '</td></tr>');
      const bsp = p.beispiele.map((b) => { const m = markiere(b.vorher, b.nachher); return '<li><small>' + esc(b.titel) + '</small><span>' + esc(m.vor) + '<del>' + esc(m.weg) + '</del><ins>' + esc(m.neu) + '</ins>' + esc(m.nach) + '</span></li>'; }).join('');
      const geaendert = p.grafiken.filter((x) => x.geaendert);
      return '<p class="sm-intro">' + (p.anzahl ? mitFett('{x} ändern sich. Sie können alles danach mit einem Klick rückgängig machen.', tt('{a} von {b} ausgewählten Grafiken', { a: p.anzahl, b: Z.ids.size })) : esc(tt('Mit diesen Einstellungen ändert sich keine der ausgewählten Grafiken.'))) + '</p>' +
        '<table class="daten sm-tab"><thead><tr><th>' + esc(tt('Änderung')) + '</th><th>' + esc(tt('Neuer Wert')) + '</th><th>' + esc(tt('Wirkung')) + '</th></tr></thead><tbody>' + zeilen.join('') + '</tbody></table>' +
        (bsp ? '<h3 class="sm-h">' + esc(tt('Beispiele der Ersetzung')) + '</h3><ul class="sm-bsp">' + bsp + '</ul>' : '') +
        (geaendert.length ? '<h3 class="sm-h">' + esc(tt('So sehen die geänderten Grafiken aus')) + '</h3><div class="sm-raster klein">' + geaendert.slice(0, 8).map((x) => '<div class="sm-karte an"><span class="vorschau" data-sm-n="' + esc(x.id) + '"></span><b>' + esc(x.nachher.titel || tt('(ohne Titel)')) + '</b></div>').join('') + (geaendert.length > 8 ? '<p class="leer">' + esc(tk('und {n} weitere', { n: geaendert.length - 8 })) + '</p>' : '') + '</div>' : '');
    };

    const vorschauen = async () => {
      const lauf = Z.lauf = (Z.lauf || 0) + 1;
      for (const el of $$('[data-sm-v]', box)) { if (lauf !== Z.lauf || !box.isConnected) return; const g = A.p.grafiken.find((x) => x.id === el.getAttribute('data-sm-v')); if (g) el.innerHTML = await A.thumb(g, 260); }
      if (Z.schritt === 3) { const p = S.planen(reihenfolge(), aenderungen()); for (const el of $$('[data-sm-n]', box)) { if (lauf !== Z.lauf || !box.isConnected) return; const x = p.grafiken.find((y) => y.id === el.getAttribute('data-sm-n')); if (x) el.innerHTML = await A.thumb(x.nachher, 260); } }
    };
    const rendern = () => {
      box.innerHTML = kopf() + '<div class="sm-inhalt">' + (Z.schritt === 1 ? schritt1() : Z.schritt === 2 ? schritt2() : schritt3()) + '</div>';
      fussRendern(); vorschauen();
    };
    const teilRendern = () => { const f = document.activeElement, id = f && (f.getAttribute('data-sm-s') || f.getAttribute('data-sm-art') || f.getAttribute('data-sm') || f.id), pos = f && f.selectionStart; rendern(); if (!id) return; const n = $('[data-sm-s="' + id + '"], [data-sm-art="' + id + '"], [data-sm="' + id + '"], #' + CSS.escape(id), box); if (n) { n.focus({ preventScroll: true }); if (pos != null && n.setSelectionRange) try { n.setSelectionRange(pos, pos); } catch (e) { /* kein Textfeld */ } } };

    /* Ereignisse */
    box.addEventListener('click', (ev) => {
      const t = ev.target.closest('[data-sm-schritt]'); if (t) return gehe(+t.getAttribute('data-sm-schritt'));
      const b = ev.target.closest('[data-sm]'); if (!b || b.tagName !== 'BUTTON') return;
      if (b.getAttribute('data-sm') === 'alle') A.p.grafiken.forEach((g) => Z.ids.add(g.id));
      if (b.getAttribute('data-sm') === 'keine') Z.ids.clear();
      rendern();
    });
    box.addEventListener('change', (ev) => {
      const t = ev.target;
      if (t.hasAttribute('data-sm-id')) { const id = t.getAttribute('data-sm-id'); if (t.checked) Z.ids.add(id); else Z.ids.delete(id); t.closest('.sm-karte').classList.toggle('an', t.checked); fussRendern(); $$('[data-sm-schritt]', box).forEach((x) => (x.disabled = !erreichbar(+x.getAttribute('data-sm-schritt')))); return; }
      if (t.getAttribute('data-sm') === 'art' && t.value) { A.p.grafiken.forEach((g) => { if (g.modul === t.value) Z.ids.add(g.id); }); return rendern(); }
      if (t.hasAttribute('data-sm-art') && t.tagName === 'SELECT') { const k = t.getAttribute('data-sm-art'); if (t.value === '') delete Z.ae[k]; else Z.ae[k] = t.value; return teilRendern(); }
      if (t.hasAttribute('data-sm-an')) { const k = t.getAttribute('data-sm-an'), a = S.ARTEN.find((x) => x.k === k); if (t.checked) { const inp = $('[data-sm-art="' + k + '"]', box); Z.ae[k] = a.typ === 'ja' ? true : (inp ? inp.value : ''); } else delete Z.ae[k]; return teilRendern(); }
      if (t.hasAttribute('data-sm-o')) { Z.suchen[t.getAttribute('data-sm-o')] = t.checked; return teilRendern(); }
      if (t.hasAttribute('data-sm-b')) { Z.suchen.bereiche[t.getAttribute('data-sm-b')] = t.checked; return teilRendern(); }
    });
    box.addEventListener('input', (ev) => {
      const t = ev.target;
      if (t.getAttribute('data-sm') === 'such') { Z.such = t.value; return teilRendern(); }
      /* Tippen schaltet ein, Leeren schaltet aus (Leeren als Änderung: Schalter bei leerem Feld einschalten) */
      if (t.hasAttribute('data-sm-art') && t.tagName === 'INPUT') { const k = t.getAttribute('data-sm-art'); if (String(t.value).trim() === '') delete Z.ae[k]; else Z.ae[k] = t.value; clearTimeout(S._t); S._t = setTimeout(teilRendern, 250); return; }
      if (t.hasAttribute('data-sm-s')) { Z.suchen[t.getAttribute('data-sm-s')] = t.value; clearTimeout(S._t); S._t = setTimeout(teilRendern, 250); }
    });
    rendern();
    return d;
  };
})();
