/* vizfoo · Inspektor: Inhalt, Daten, Schritte, Element, Grafik, Prüfung
   Texte der Oberfläche werden beim Zeichnen übersetzt (GS.t, GS.tn), Bezeichnungen der Module über GS.tm.
   Kurze, mehrdeutige Wörter (Fläche, Hinweis, Auswahl …) stehen im eigenen Zusammenhang '#inspektor' (GS.tm),
   damit sie nicht mit gleichlautenden Einträgen anderer Bereiche kollidieren. Zahlen in Eingabefeldern folgen der
   Sprache der Grafiken (1,5 oder 1.5) und werden mit GS.num gelesen. */
'use strict';

(() => {
  const A = GS.App, esc = GS.esc, I = (n) => GS.ikon(n);
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const N = GS.Inspektor = {};
  const tt = (s, p) => GS.t(s, p), ttn = (n, a, b, p) => GS.tn(n, a, b, p);
  const tk = (s, p) => GS.tm('#inspektor', s, p);
  const mkey = () => (A.g() || {}).modul;
  const tm = (s, key) => (s ? GS.tm(key || mkey(), s) : s);
  A.offen = {};

  /* Zahl für ein Eingabefeld: Dezimalzeichen der Grafiksprache, ohne Tausendertrennung */
  N.zahlText = (v) => (typeof v === 'number' ? (GS.inhalt === 'en' ? String(v) : String(v).replace('.', ',')) : (v == null ? '' : String(v)));
  /* Wert einer Zahleneingabe: leer und nicht Lesbares bleibt leer; fmt: Schreibweise der Spalte (GS.zahlFormat) */
  N.zahlLesen = (s, fmt) => { const n = GS.zahlLesen(s, fmt); return n == null ? '' : n; };
  N.zahlGueltig = (s) => String(s == null ? '' : s).trim() === '' || GS.isNum(s);
  /* Name eines Moduls, Name eines Symbols */
  N.modulName = (key) => { const m = GS.MODULE[key]; return m ? GS.tm(key, m.name) : String(key || ''); };
  N.symbolName = (ref) => {
    if (!ref) return tt('kein Symbol');
    const b = (GS.EDITION.symbole && GS.EDITION.symbole.begriffe) || {};
    return b[ref] ? tt(b[ref]) : String(ref);
  };
  /* Tastenkürzel: auf dem Mac ⌘, sonst Strg (englisch Ctrl); navigator.platform oder userAgentData */
  N.istMac = () => {
    if (A.istMac && A.istMac()) return true;
    try { const u = navigator.userAgentData; return /mac|iphone|ipad/i.test((u && u.platform) || navigator.platform || ''); } catch (e) { return false; }
  };
  N.strg = () => (N.istMac() ? '⌘' : tt('Strg'));
  /* Bezeichnungen und Aufzählungen der Oberfläche beginnen im Englischen groß (Satzanfang); im Deutschen bleibt alles, wie es ist.
     Nur ein erstes Wort aus Kleinbuchstaben wird angepasst, Schreibweisen wie „p&c“ oder „iOS“ bleiben. */
  const satzAnfang = (s) => (GS.sprache !== 'de' && typeof s === 'string' && /^[a-z]+(?=[\s,.:;!?)\-]|$)/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  N.satzAnfang = satzAnfang;

  /* Aufbau im Player: A.waehle zeichnet den Inspektor sofort, der Player baut die neue Grafik erst danach auf.
     N.szVon liefert den Aufbau nur, wenn er zur Grafik gehört; Reiter, die davon abhängen (Schritte, Element),
     warten sonst darauf und zeichnen sich einmal neu (begrenzt, Fokus bleibt erhalten). */
  N.szVon = (g) => { const sz = A.player && A.player.sz; return sz && g && sz.gid === g.id ? sz : null; };
  N.neuZeichnen = () => {
    const f = document.activeElement, box = $('.inspektor'), drin = !!(f && box && f !== box && box.contains(f));
    const id = drin ? f.id : '', merk = drin ? ['data-act', 'data-act-input', 'data-act-change', 'data-k', 'data-f', 'data-pfad'].map((a) => [a, f.getAttribute(a)]).filter((x) => x[1] != null) : [];
    A.inspektorRendern();
    if (!drin) return;
    const n = id ? document.getElementById(id) : merk.length ? $('.inspektor ' + merk.map(([a, v]) => '[' + a + '="' + CSS.escape(v) + '"]').join('')) : null;
    if (n && n.focus) n.focus({ preventScroll: true });
  };
  N.warteAufAufbau = (g) => {
    const gid = g && g.id; if (!gid || (N._warte && N._warte.gid === gid)) return;
    const w = N._warte = { gid, t0: Date.now() };
    const pruef = () => {
      if (N._warte !== w) return;
      if (A.cur !== gid) { N._warte = null; return; }
      if (!N.szVon(A.g())) { if (Date.now() - w.t0 < 6000) setTimeout(pruef, 40); else N._warte = null; return; }
      N._warte = null;
      if (A.tab === 'schritte' || A.tab === 'element') N.neuZeichnen();
    };
    setTimeout(pruef, 40);
  };
  /* Schreiben in g.schritte: nur Zeilen, die für diese Grafik gezeichnet wurden, und nur Schritte, die es gibt
     (ohne passenden Aufbau höchstens ein Eintrag hinter dem Ende), damit kein Schritt-Array mit Lücken entsteht */
  N.schrittOk = (g, t, k) => {
    const z = t && t.closest && t.closest('[data-gid]');
    if (!g || (z && z.getAttribute('data-gid') !== String(g.id)) || !Number.isInteger(k) || k < 0) return false;
    const sz = N.szVon(g);
    return k < (sz ? sz.steps.length : (g.schritte || []).length + 1);
  };

  N.tabs = () => {
    if (!A.studio()) return A.stufeVoll() ? [['inhalt', 'Inhalt'], ['daten', 'Daten'], ['schritte', 'Schritte'], ['element', 'Element'], ['grafik', 'Grafik']] : [['inhalt', 'Inhalt'], ['daten', 'Daten']];
    return [['inhalt', 'Inhalt'], ['daten', 'Daten'], ['schritte', 'Schritte'], ['element', 'Element'], ['grafik', 'Grafik'], ['pruefung', 'Prüfung']];
  };
  A.inspektorRendern = () => {
    const r = $('.reiter'), box = $('.inspektor'); if (!r || !box) return;
    if (!A.studio() && !A.bearbeiten) { r.innerHTML = ''; box.innerHTML = ''; return; }
    const g = A.g(); const m = g && GS.MODULE[g.modul];
    const tabs = N.tabs().filter((t) => t[0] !== 'daten' || (m && m.daten));
    if (!tabs.some((t) => t[0] === A.tab)) A.tab = 'inhalt';
    const pr = A.pruefZahl || { f: 0, w: 0 };
    r.innerHTML = tabs.map((t) => '<button role="tab" aria-selected="' + (A.tab === t[0]) + '" class="' + (A.tab === t[0] ? 'aktiv' : '') + '" data-act="tab" data-t="' + t[0] + '">' + esc(tt(t[1])) + (t[0] === 'pruefung' && pr.f + pr.w ? ' <span class="zahl-badge ' + (pr.f ? 'f' : 'w') + '">' + (pr.f + pr.w) + '</span>' : '') + '</button>').join('');
    const scroll = box.scrollTop;
    if (!g || !m) { box.innerHTML = '<p class="leer">' + esc(g ? tt(GS.Zeichenschutz.TEXTE.unbekannt) + ' ' + tt('Sie bleibt mit allen Angaben in der Datei erhalten.') + ' ' + tt('Form: {m}', { m: g.modul }) : tt('Keine Grafik.')) + '</p>'; return; }
    box.innerHTML = N[A.tab] ? N[A.tab](g, m) : '';
    if (A.tab === 'pruefung' && GS.Pruefung) GS.Pruefung.rendern(box);
    box.scrollTop = scroll;
    N.nachRendern(box, g, m);
  };

  /* ---------------------------------------------------------------- Formularbausteine */
  N.VORSCHLAEGE = { gebiet: () => GS.GEO.vorschlaege() };
  N.feldHtml = (f, wert, pfad, key) => {
    key = key || mkey();
    const id = 'f-' + pfad.replace(/[^a-zA-Z0-9]/g, '-');
    /* Bezeichnung, Hilfe, Platzhalter und Auswahl aus dem Modulwörterbuch; im Englischen groß am Anfang (Wörterbücher übersetzen auch Inhalte und bleiben, wie sie sind) */
    const label = satzAnfang(tm(f.label || f.k, key));
    const lab = '<label for="' + id + '">' + esc(label) + '</label>';
    const hilfe = f.hilfe ? '<div class="hilfe">' + esc(satzAnfang(tm(f.hilfe, key))) + '</div>' : '';
    const ph = f.ph ? ' placeholder="' + esc(satzAnfang(tm(f.ph, key))) + '"' : '';
    const v = wert == null ? '' : wert;
    switch (f.typ) {
      case 'bool': return '<div class="feld zeile"><input type="checkbox" class="schalter" id="' + id + '" data-act-change="feld" data-pfad="' + pfad + '" data-typ="bool"' + (v === true || v === 'true' ? ' checked' : '') + '><label for="' + id + '">' + esc(label) + '</label></div>';
      case 'auswahl': return '<div class="feld">' + lab + '<select id="' + id + '" data-act-change="feld" data-pfad="' + pfad + '" data-typ="text"><option value=""></option>' + (f.opt || []).map((o) => '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(satzAnfang(tm(o[1], key))) + '</option>').join('') + '</select>' + hilfe + '</div>';
      case 'area': return '<div class="feld">' + lab + '<textarea id="' + id + '" rows="4" data-act-input="feld" data-pfad="' + pfad + '" data-typ="text"' + ph + '>' + esc(v) + '</textarea>' + hilfe + '</div>';
      case 'strs': return '<div class="feld">' + lab + '<textarea id="' + id + '" rows="3" data-act-input="feld" data-pfad="' + pfad + '" data-typ="text"' + ph + '>' + esc(Array.isArray(v) ? v.join(';') : v) + '</textarea>' + hilfe + '</div>';
      case 'zahl': return '<div class="feld">' + lab + '<input type="text" inputmode="decimal" id="' + id + '" value="' + esc(N.zahlText(v)) + '" data-act-input="feld" data-pfad="' + pfad + '" data-typ="zahl"' + ph + '>' + hilfe + '</div>';
      case 'symbol': return '<div class="feld"><span class="lbl">' + esc(label) + '</span><button type="button" class="sym-knopf" data-act="symbol" data-pfad="' + pfad + '"' + (v ? ' title="' + esc(N.symbolName(v)) + '"' : '') + '>' + N.symbolVorschau(v) + '<span>' + esc(N.symbolName(v)) + '</span></button>' + hilfe + '</div>';
      case 'grafik': { const gs = A.p.grafiken.filter((x) => x.id !== A.cur && x.modul !== 'lagebild'); return '<div class="feld">' + lab + '<select id="' + id + '" data-act-change="feld" data-pfad="' + pfad + '" data-typ="text"><option value=""></option>' + gs.map((x) => '<option value="' + esc(x.id) + '"' + (v === x.id ? ' selected' : '') + '>' + esc((A.p.grafiken.indexOf(x) + 1) + '  ' + (x.titel || N.modulName(x.modul))) + '</option>').join('') + '</select>' + hilfe + '</div>'; }
      case 'liste': return N.listeHtml(f, Array.isArray(v) ? v : [], pfad, key);
      default:
        /* Textfeld mit Vorschlägen (f.vorschlag): Eingabe mit Suche; übernommen wird beim Verlassen des Felds oder bei der Wahl, nicht je Buchstabe */
        if (f.vorschlag && N.VORSCHLAEGE[f.vorschlag]) return '<div class="feld">' + lab + '<input type="text" id="' + id + '" value="' + esc(v) + '" list="' + id + '-l" autocomplete="off" data-act-change="feld" data-pfad="' + pfad + '" data-typ="text"' + ph + '><datalist id="' + id + '-l">' + N.VORSCHLAEGE[f.vorschlag]().map((x) => '<option value="' + esc(x) + '"></option>').join('') + '</datalist>' + hilfe + '</div>';
        return '<div class="feld">' + lab + '<input type="text" id="' + id + '" value="' + esc(v) + '" data-act-input="feld" data-pfad="' + pfad + '" data-typ="text"' + ph + '>' + hilfe + '</div>';
    }
  };
  N.symbolVorschau = (ref) => { if (!ref) return '<span style="width:22px"></span>'; const p = GS.iconParts(ref, A.T()); return p ? '<svg viewBox="' + p.vb + '"' + p.rootAttr + '>' + p.inner + '</svg>' : '<span style="width:22px"></span>'; };
  /* Name eines Eintrags über seine Kennung in einer anderen Liste der Grafik finden (für von und nach) */
  N.nameVon = (id) => { const g = A.g(); if (!g || id == null || id === '') return ''; for (const k of Object.keys(g.felder || {})) { const l = g.felder[k]; if (!Array.isArray(l)) continue; const e = l.find((x) => x && typeof x === 'object' && String(x.id) === String(id)); if (e) return String(e.text || e.name || e.titel || id); } return String(id); };
  N.listeTitel = (f, it) => {
    const sub = f.sub || [];
    if (sub.some((s) => s.k === 'von') && sub.some((s) => s.k === 'nach') && (it.von || it.nach)) { const vn = tt('{a} zu {b}', { a: N.nameVon(it.von), b: N.nameVon(it.nach) }); return it.text ? vn + ': ' + it.text : vn; }
    const t = sub.find((s) => s.typ === 'text' && s.k !== 'id' && it[s.k]) || sub[0]; if (!t) return '';
    const v = it[t.k]; if (v == null || v === '') return '';
    /* Verweis auf eine andere Grafik (Kacheln im Lagebild): Nummer und Titel statt der Kennung */
    if (t.typ === 'grafik') { const gs = (A.p && A.p.grafiken) || [], i = gs.findIndex((x) => x.id === v); return i >= 0 ? (i + 1) + '  ' + (gs[i].titel || N.modulName(gs[i].modul)) : tt('(leer)'); }
    if (t.typ === 'auswahl') { const o = (t.opt || []).find((q) => String(q[0]) === String(v)); return o ? tm(o[1]) : String(v); }
    if (t.typ === 'symbol') return N.symbolName(v);
    if (t.typ === 'bool') return '';
    return String(v); };
  /* Lesbarer Name eines Elements der Grafik statt der internen Kennung (bar:Q1 2026:kritisch → Q1 2026 · Kritisch).
     e ist das Element aus dem Aufbau; fehlt es (ausgeblendet), wird die Kennung gegen Beschriftungen und Spalten gelesen. */
  N.ELEMENT_NAMEN = { titel: 'Aussage-Titel', untertitel: 'Untertitel', quelle: 'Quelle', fussnote: 'Fußnote', kennz: 'Kennzeichnung', vermerk: 'Klassifizierung', legende: 'Legende', alt: 'Alternativtext' };
  N.elementName = (g, e, id) => {
    id = String(id || (e && e.id) || ''); if (!g) return '';
    const d = g.daten, sp = (d && d.spalten) || [], kc = sp.findIndex((s) => s.typ === 'text');
    const spalte = (k) => { const s = sp.find((q) => q.k === k); return s ? String(s.label || s.k) : ''; };
    const zeile = (r) => (d && d.zeilen[r] && kc >= 0 ? String(d.zeilen[r][kc] == null ? '' : d.zeilen[r][kc]) : '');
    const teile = (a) => a.filter((x) => x != null && String(x).trim() !== '').filter((x, i, l) => l.indexOf(x) === i).join(' · ');
    const fest = N.ELEMENT_NAMEN[id] || (e && (N.ELEMENT_NAMEN[e.bind] || (e.role !== 'legende' && N.ELEMENT_NAMEN[e.role])));
    if (fest) return tt(fest);
    if (e && e.extra) { const x = (g.extras || []).find((q) => q.id === e.extra); return x ? N.extraName(x.typ) : ''; }
    const bind = e && e.bind;
    let m = /^daten\.(\d+)\.(\d+)$/.exec(bind || '');
    if (m) { const r = +m[1], c = +m[2]; return teile([zeile(r) || tt('Zeile {n}', { n: r + 1 }), c !== kc && sp[c] ? String(sp[c].label || sp[c].k) : '']); }
    m = /^felder\.([^.]+)(?:\.(\d+)\.([^.]+))?$/.exec(bind || '');
    if (m) {
      const f = N.feldDef(g, 'felder.' + m[1]); if (!f) return '';
      if (m[2] == null) return tm(f.label || f.k);
      const s = (f.sub || []).find((q) => q.k === m[3]), it = (GS.get(g, 'felder.' + m[1]) || [])[+m[2]] || {};
      return teile([tm(f.label || f.k) + ' ' + (+m[2] + 1), N.listeTitel(f, it), s && s.typ !== 'text' ? tm(s.label || s.k) : '']);
    }
    if (e && e.role === 'legende') return teile([tt('Legende'), spalte(e.grp) || (e.text || '')]);
    if (e && e.kat != null) return teile([String(e.kat), spalte(e.grp)]);
    if (e && e.tip && e.tip.titel) return String(e.tip.titel);
    if (e && typeof e.text === 'string' && e.text.trim()) { const s = e.text.replace(/\s+/g, ' ').trim(); return s.length > 48 ? s.slice(0, 46) + '…' : s; }
    if (!e) {
      /* ausgeblendet: Teile der Kennung, die Beschriftungen oder Spalten der Daten sind */
      const ls = d ? d.zeilen.map((z, r) => zeile(r)) : [];
      const gef = id.split(/[:/]/).map((x) => (ls.includes(x) ? x : spalte(x))).filter(Boolean);
      return teile(gef);
    }
    return '';
  };
  N.listeHtml = (f, arr, pfad, key) => {
    const auf = A.offen[pfad];
    return '<div class="feld"><span class="lbl">' + esc(satzAnfang(tm(f.label || f.k, key))) + ' (' + arr.length + ')</span><div class="liste-ed" data-liste="' + pfad + '">' + arr.map((it, i) =>
      '<div class="eintrag"><div class="ekopf" data-act="l-auf" data-pfad="' + pfad + '" data-i="' + i + '"><span class="en">' + (i + 1) + '</span><span class="et">' + esc(N.listeTitel(f, it || {}) || tt('(leer)')) + '</span>' +
      '<button class="eknopf" data-act="l-hoch" data-pfad="' + pfad + '" data-i="' + i + '" title="' + esc(tt('Nach oben')) + '" aria-label="' + esc(tt('Nach oben')) + '"' + (i === 0 ? ' disabled' : '') + '>' + I('chevron-small-top') + '</button><button class="eknopf" data-act="l-runter" data-pfad="' + pfad + '" data-i="' + i + '" title="' + esc(tt('Nach unten')) + '" aria-label="' + esc(tt('Nach unten')) + '"' + (i === arr.length - 1 ? ' disabled' : '') + '>' + I('chevron-small-bottom') + '</button><button class="eknopf" data-act="l-dupl" data-pfad="' + pfad + '" data-i="' + i + '" title="' + esc(tt('Duplizieren')) + '" aria-label="' + esc(tt('Duplizieren')) + '">' + I('duplicate') + '</button><button class="eknopf" data-act="l-weg" data-pfad="' + pfad + '" data-i="' + i + '" title="' + esc(tt('Löschen')) + '" aria-label="' + esc(tt('Löschen')) + '">' + I('trash') + '</button></div>' +
      (auf === i ? '<div class="ekoerper">' + (f.sub || []).map((s) => N.feldHtml(s, (it || {})[s.k], pfad + '.' + i + '.' + s.k, key)).join('') + '</div>' : '') + '</div>').join('') +
      (arr.length ? '' : '<p class="leer">' + esc(tt('Noch keine Einträge.')) + '</p>') +
      '</div><div class="liste-fuss"><button class="btn klein" data-act="l-neu" data-pfad="' + pfad + '">' + I('plus') + esc(tt('Eintrag')) + '</button></div></div>';
  };
  N.feldDef = (g, pfad) => {
    const m = GS.MODULE[g.modul]; const parts = pfad.split('.'); if (parts[0] !== 'felder') return null;
    let defs = m.felder, f = null;
    for (let i = 1; i < parts.length; i++) { if (/^\d+$/.test(parts[i])) continue; f = (defs || []).find((d) => d.k === parts[i]); if (!f) return null; defs = f.sub; }
    return f;
  };

  /* ---------------------------------------------------------------- Inhalt */
  N.inhalt = (g, m) => {
    let h = '';
    if (A.stufeVoll() || A.studio()) h += '<div class="abschnitt"><h3>' + esc(tt('Texte der Grafik')) + '</h3>' +
      '<div class="feld"><label for="i-titel">' + esc(tt('Aussage-Titel')) + '</label><textarea id="i-titel" rows="2" data-act-input="feld" data-pfad="titel" data-typ="text">' + esc(g.titel) + '</textarea><div class="hilfe">' + esc(tt('als vollständiger Satz mit der Kernaussage')) + '</div></div>' +
      '<div class="feld"><label for="i-ut">' + esc(tt('Untertitel')) + '</label><input type="text" id="i-ut" value="' + esc(g.untertitel) + '" data-act-input="feld" data-pfad="untertitel" data-typ="text"></div>' +
      '<div class="zwei"><div class="feld"><label for="i-q">' + esc(tt('Quelle')) + '</label><input type="text" id="i-q" value="' + esc(g.quelle) + '" data-act-input="feld" data-pfad="quelle" data-typ="text"></div>' +
      '<div class="feld"><label for="i-k">' + esc(tt('Kennzeichnung')) + '</label><select id="i-k" data-act-change="feld" data-pfad="kennzeichnung" data-typ="text">' + GS.KENNZEICHNUNG.map((k) => '<option value="' + k[0] + '"' + ((g.kennzeichnung || '') === k[0] ? ' selected' : '') + '>' + esc(tk(k[1])) + '</option>').join('') + '</select></div></div>' +
      '<div class="feld"><label for="i-fn">' + esc(tt('Fußnote')) + '</label><input type="text" id="i-fn" value="' + esc(g.fussnote) + '" data-act-input="feld" data-pfad="fussnote" data-typ="text"></div></div>';
    else h += '<div class="abschnitt"><h3>' + esc(tt('Texte')) + '</h3><div class="feld"><label for="i-titel">' + esc(tt('Titel')) + '</label><textarea id="i-titel" rows="2" data-act-input="feld" data-pfad="titel" data-typ="text">' + esc(g.titel) + '</textarea></div><div class="feld"><label for="i-ut">' + esc(tt('Untertitel')) + '</label><input type="text" id="i-ut" value="' + esc(g.untertitel) + '" data-act-input="feld" data-pfad="untertitel" data-typ="text"></div></div>';
    if (g.modul === 'szene') return h + N.szeneEditor(g);
    if (m.felder.length) h += '<div class="abschnitt"><h3>' + esc(N.modulName(g.modul)) + '</h3>' + m.felder.map((f) => N.feldHtml(f, g.felder[f.k], 'felder.' + f.k, g.modul)).join('') + '</div>';
    /* Hinweis nach Bearbeitungsstufe: voll (Studio) mit Tippen auf der Bühne und Ziehen bei Säulen und Balken; „Texte und Daten“ nur per Doppelklick */
    if (m.daten) {
      const zieh = GS.Buehne && GS.Buehne.ZIEHBAR && GS.Buehne.ZIEHBAR[g.modul];
      const hw = !A.stufeVoll() ? 'Die Werte dieser Darstellung stehen im Reiter „Daten“. Texte und Zahlen ändern Sie auch direkt in der Grafik: doppelt anklicken und tippen.'
        : zieh ? 'Die Werte dieser Darstellung stehen im Reiter „Daten“. Texte und Zahlen ändern Sie auch direkt in der Grafik: Text anklicken und tippen, Säule oder Balken ziehen.'
          : 'Die Werte dieser Darstellung stehen im Reiter „Daten“. Texte und Zahlen ändern Sie auch direkt in der Grafik: Text anklicken und tippen.';
      h += '<div class="hinweis-box">' + esc(tt(hw)) + '</div>';
    }
    return h;
  };
  N.szeneEditor = (g) => {
    const txt = JSON.stringify(g.szene || {}, null, 2);
    let r = { issues: [] }; try { r = GS.SZENE.pruefen(g.szene || {}); } catch (e) { r = { issues: [{ sev: 'fehler', msg: e.message }] }; }
    return '<div class="abschnitt"><h3>' + esc(tt('Szene (Szenensprache)')) + ' <button class="btn klein" data-act="szene-hilfe">' + I('question-circle') + esc(tt('Bausteine')) + '</button></h3>' +
      '<textarea class="code" id="szene-json" spellcheck="false" aria-label="' + esc(tt('Szene als JSON')) + '">' + esc(txt) + '</textarea>' +
      '<div class="liste-fuss"><button class="btn primaer klein" data-act="szene-uebernehmen">' + esc(tt('Prüfen und übernehmen')) + '</button><button class="btn klein" data-act="szene-format">' + esc(tt('Formatieren')) + '</button></div></div>' +
      '<div class="abschnitt"><h3>' + esc(tt('Prüfbericht')) + '</h3>' + (r.issues.length ? r.issues.map((x) => '<div class="befund ' + (x.sev || 'hinweis') + '">' + esc(x.msg) + '</div>').join('') : '<p class="leer">' + esc(tt('Keine Befunde.')) + '</p>') + '</div>';
  };

  /* ---------------------------------------------------------------- Daten */
  N.SPALTENTYPEN = [['text', 'Text'], ['zahl', 'Zahl'], ['periode', 'Periode'], ['auswahl', 'Auswahl']];
  N.optionenVon = (g, s) => { if (!s || s.typ !== 'auswahl') return null; const m = GS.MODULE[g.modul]; return s.opt || (((m && m.daten && m.daten.spalten) || []).find((q) => q.k === s.k) || {}).opt || null; };
  /* eingefügten Text einer Auswahlspalte dem Wert zuordnen: Wert selbst, Bezeichnung deutsch oder übersetzt */
  N.auswahlWert = (g, s, v) => {
    const opt = N.optionenVon(g, s), x = String(v == null ? '' : v).trim(); if (!opt || !x) return x;
    const kl = x.toLowerCase(), o = opt.find((q) => [q[0], q[1], GS.tm(g.modul, q[1])].concat(q[2] ? String(q[2]).split('|') : []).some((y) => String(y == null ? '' : y).toLowerCase() === kl));   /* q[2]: weitere Wörter dafür */
    return o ? o[0] : x;
  };
  /* Wert einer Zelle aus eingefügtem oder getipptem Text, je Spaltentyp */
  N.zellWert = (g, s, v, fmt) => (s && s.typ === 'zahl' ? N.zahlLesen(v, fmt) : s && s.typ === 'auswahl' ? N.auswahlWert(g, s, v) : String(v == null ? '' : v).trim().replace(/^'(?=[=+@-])/, ''));   /* Hochkomma vor = + - @: Schutz vor Formeln aus dem CSV-Export */
  /* Mindestbreite einer Datenspalte: der gewählte Spaltentyp bleibt lesbar (Text im Auswahlfeld, fett 11,5 px, plus Pfeil und Rand) */
  N.typBreite = (txt) => {
    try { const c = N._mc || (N._mc = document.createElement('canvas').getContext('2d')); c.font = '700 11.5px ' + getComputedStyle(document.body).fontFamily; return Math.max(56, Math.ceil(c.measureText(txt).width) + 30); }
    catch (e) { return Math.max(56, String(txt).length * 8 + 30); }
  };
  N.daten = (g, m) => {
    const d = g.daten || { spalten: [], zeilen: [] }, sp = d.spalten;
    const spMin = sp.reduce((w, s) => Math.max(w, N.typBreite(tk((N.SPALTENTYPEN.find((t) => t[0] === s.typ) || [0, 'Text'])[1]))), 56);
    const req = new Set((m.daten.spalten || []).map((s) => s.k));
    const frei = m.daten.frei;
    const per = m.perioden && !sp.some((s) => s.typ === 'periode');
    /* Spaltentyp unter dem Namen in voller Spaltenbreite; Löschen liegt oben rechts über dem Namen (styles/inspektor.css); bei vielen Spalten scrollt die Tabelle waagerecht */
    const kopf = sp.map((s, c) => '<th scope="col"><div class="sk"><span class="sk-kopf"><input value="' + esc(s.label || s.k) + '" data-act-input="spalte-label" data-c="' + c + '" aria-label="' + esc(tt('Spaltenname')) + '">' +
      (!req.has(s.k) ? '<button class="x" data-act="spalte-weg" data-c="' + c + '" title="' + esc(tt('Spalte löschen')) + '" aria-label="' + esc(tt('Spalte löschen')) + '">×</button>' : '') + '</span>' +
      '<select class="sk-typ" data-act-change="spalte-typ" data-c="' + c + '" aria-label="' + esc(tt('Spaltentyp')) + '"' + (req.has(s.k) && s.typ !== 'zahl' ? ' disabled' : '') + '>' + N.SPALTENTYPEN.map((t) => '<option value="' + t[0] + '"' + (s.typ === t[0] ? ' selected' : '') + '>' + esc(tk(t[1])) + '</option>').join('') + '</select></div></th>').join('');
    const zeilen = d.zeilen.map((z, r) => '<tr><td class="nr"><button type="button" class="nr-knopf" data-act="zeile-menu" data-r="' + r + '" title="' + esc(tt('Zeile {n}: verschieben, einfügen, duplizieren', { n: r + 1 })) + '" aria-label="' + esc(tt('Zeile {n}: verschieben, einfügen, duplizieren', { n: r + 1 })) + '" aria-haspopup="menu">' + (r + 1) + '</button></td>' + sp.map((s, c) => {
      const v = z[c], opt = N.optionenVon(g, s), lab = esc(tt('{s}, Zeile {n}', { s: s.label || s.k, n: r + 1 }));
      return '<td class="' + (s.typ === 'zahl' ? 'zahl' : '') + '">' + (opt ? '<select data-act-change="zelle" data-r="' + r + '" data-c="' + c + '" aria-label="' + lab + '" style="border:0;background:transparent;width:100%;padding:6px">' + '<option value=""></option>' + opt.map((o) => '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(tm(o[1], g.modul)) + '</option>').join('') + '</select>'
        : '<input value="' + esc(N.zahlText(v)) + '" data-act-input="zelle" data-r="' + r + '" data-c="' + c + '"' + (s.typ === 'zahl' ? ' inputmode="decimal"' : '') + ' aria-label="' + lab + '">') + '</td>';
    }).join('') + '<td><button class="x" data-act="zeile-weg" data-r="' + r + '" title="' + esc(tt('Zeile löschen')) + '" aria-label="' + esc(tt('Zeile {n} löschen', { n: r + 1 })) + '">×</button></td></tr>').join('');
    return '<div class="abschnitt"><h3>' + esc(tt('Datentabelle')) + ' <span>' + esc(ttn(d.zeilen.length, '1 Zeile', '{n} Zeilen')) + '</span></h3>' +
      '<div class="hinweis-box">' + esc(tt('Werte aus Excel markieren, kopieren und in eine Zelle einfügen: Die Tabelle wird ab dieser Zelle gefüllt und bei Bedarf erweitert.')) + '</div>' +
      '<div class="daten-wrap"><table class="daten" style="min-width:' + (58 + sp.length * spMin) + 'px"><thead><tr><th></th>' + kopf + '<th></th></tr></thead><tbody>' + zeilen + '</tbody></table>' +
      (d.zeilen.length ? '' : '<p class="leer daten-leer">' + esc(tt('Noch keine Zeilen. Fügen Sie eine Zeile hinzu oder fügen Sie Werte aus Excel ein.')) + '</p>') + '</div>' +
      '<div class="liste-fuss" style="flex-wrap:wrap"><button class="btn klein" data-act="zeile-neu">' + I('plus') + esc(tk('Zeile')) + '</button>' + (frei ? '<button class="btn klein" data-act="spalte-neu">' + I('plus') + esc(tk('Spalte')) + '</button>' : '') + (per ? '<button class="btn klein" data-act="spalte-periode" title="' + esc(tt('Spalte für den Zeitregler hinzufügen')) + '">' + I('clock') + esc(tk('Periode')) + '</button>' : '') +
      (m.daten.orte ? '<button class="btn klein" data-act="orte-eintragen" title="' + esc(tt('Alle Länder oder Regionen des gewählten Gebiets in die Tabelle schreiben')) + '">' + I('plus') + esc(tt('Länder eintragen')) + '</button>' : '') +
      '<button class="btn klein" data-act="daten-einfuegen">' + I('paper-clip') + esc(tt('Aus Excel einfügen')) + '</button><button class="btn klein" data-act="csv-import">' + I('upload') + esc(tt('Datei laden (Excel, CSV)')) + '</button><button class="btn klein" data-act="csv-export">' + I('download') + 'CSV</button></div>' +
      '<div class="hilfe">' + esc(tt('Enter springt eine Zeile tiefer, Alt+Pfeil hoch oder runter verschiebt die Zeile. Die Zeilennummer öffnet weitere Befehle.')) + '</div></div>' +
      (m.perioden ? '<div class="hinweis-box">' + esc(tt('Zeitregler: Mit einer Spalte vom Typ „Periode“ (zum Beispiel Quartal) spielt die Grafik die Werte Periode für Periode ab. Umschalten in der Steuerleiste unter „Zeitregler“.')) + '</div>' : '');
  };
  /* Zeile verschieben und den Fokus mitnehmen */
  N.zeileVerschieben = (g, r, dr, c) => {
    const z = g.daten.zeilen, j = r + dr; if (r < 0 || j < 0 || r >= z.length || j >= z.length) return false;
    A.commit(() => { [z[r], z[j]] = [z[j], z[r]]; }, { sofort: true });
    if (c != null) N.fokusZelle(j, c);
    return true;
  };
  N.fokusZelle = (r, c) => setTimeout(() => { const n = $('.inspektor table.daten [data-r="' + r + '"][data-c="' + c + '"]'); if (n) { n.focus(); if (n.select) n.select(); } }, 60);
  N.neueSpalte = (g, m) => { let n = 1; while (g.daten.spalten.some((s) => s.k === 'r' + n)) n++; return { k: 'r' + n, label: GS.tg('Reihe {n}', { n }), typ: m.daten.frei === 'beliebig' ? 'text' : 'zahl' }; };

  /* ---------------------------------------------------------------- Schritte */
  N.TEMPI = [['ruhig', 'ruhig'], ['normal', 'normal'], ['zuegig', 'zügig']];
  N.schritte = (g, m) => {
    /* Schritte nur aus dem Aufbau dieser Grafik; gehört der Aufbau im Player noch zur vorigen, Hinweis zeigen und neu zeichnen, sobald er da ist */
    const sz = N.szVon(g), steps = sz ? sz.steps : [], k = A.player.k, sch = g.schritte || [];
    if (!sz) N.warteAufAufbau(g);
    const plan = g.schrittplan || m.planStd;
    return '<div class="abschnitt"><h3>' + esc(tk('Aufbau')) + '</h3><div class="feld"><label for="s-plan">' + esc(tt('Schrittfolge')) + '</label><select id="s-plan" data-act-change="plan">' + m.plaene.map((p) => '<option value="' + p[0] + '"' + (plan === p[0] ? ' selected' : '') + '>' + esc(tm(p[1], g.modul)) + '</option>').join('') + '</select><div class="hilfe">' + esc(tt('Jedes Element lässt sich zusätzlich im Reiter „Element“ einem Schritt zuordnen.')) + '</div></div>' +
      '<div class="zwei"><div class="feld"><label for="s-tempo">' + esc(tt('Tempo')) + '</label><select id="s-tempo" data-act-change="tempo">' + N.TEMPI.map((t) => '<option value="' + t[0] + '"' + (g.anim.tempo === t[0] ? ' selected' : '') + '>' + esc(tk(t[1])) + '</option>').join('') + '</select></div>' +
      '<div class="feld"><label for="s-halten">' + esc(tt('Haltezeit je Schritt (s)')) + '</label><input type="text" inputmode="decimal" id="s-halten" value="' + esc(N.zahlText(g.anim.halten)) + '" data-act-input="feld" data-pfad="anim.halten" data-typ="zahl"></div></div></div>' +
      '<div class="abschnitt"><h3>' + esc(sz ? tt('Schritte ({n})', { n: steps.length }) : tt('Schritte')) + ' <button class="btn klein" data-act="schritt-neu"' + (sz ? '' : ' disabled') + '>' + I('plus') + esc(tk('Schritt')) + '</button></h3>' +
      (steps.length ? '' : '<p class="leer">' + esc(tt('Die Schritte erscheinen, sobald die Grafik aufgebaut ist.')) + '</p>') +
      steps.map((s, i) => {
        const o = sch[i] || {}, n = i + 1;
        const weg = i > 0 && i === steps.length - 1 && (s.auto || o.zusatz);
        const merk = satzAnfang([s.hebe ? tt('mit Hervorhebung') : '', s.kamera ? tt('mit Kamerafahrt') : '', s.auto ? tt('automatisch ergänzt') : '', o.zusatz ? tt('selbst ergänzt') : ''].filter(Boolean).join(', '));
        return '<div class="schritt-ed' + (i === k ? ' aktiv' : '') + '" data-k="' + i + '" data-gid="' + esc(g.id) + '"><div class="sk"><span class="n">' + n + '</span><input class="ein" value="' + esc(o.titel || s.titel) + '" data-act-input="schritt" data-k="' + i + '" data-f="titel" aria-label="' + esc(tt('Titel Schritt {n}', { n })) + '"><button class="btn klein nur-ic" data-act="schritt-zeigen" data-k="' + i + '" title="' + esc(tt('Schritt abspielen')) + '" aria-label="' + esc(tt('Schritt abspielen')) + '">' + I('play') + '</button><button class="btn klein nur-ic' + (A.zuordnen === i ? ' an' : '') + '" data-act="schritt-zuordnen" data-k="' + i + '" title="' + esc(tt('Elemente per Klick diesem Schritt zuordnen')) + '" aria-label="' + esc(tt('Elemente zuordnen')) + '"' + (A.zuordnen === i ? ' aria-pressed="true"' : '') + '>' + I('cursor-click') + '</button>' +
          (weg ? '<button class="btn klein nur-ic" data-act="schritt-weg" data-k="' + i + '" title="' + esc(tt('Schritt entfernen')) + '" aria-label="' + esc(tt('Schritt {n} entfernen', { n })) + '">' + I('trash') + '</button>' : '') + '</div>' +
          '<div class="feld" style="margin:0"><textarea rows="2" placeholder="' + esc(tt('Bildunterschrift und Sprechertext (erscheint als Untertitel, in den Notizen und in der Lesefassung)')) + '" data-act-input="schritt" data-k="' + i + '" data-f="text" aria-label="' + esc(tt('Text Schritt {n}', { n })) + '">' + esc(o.text || s.text || '') + '</textarea></div>' +
          '<div class="drei" style="margin-top:6px"><div class="feld" style="margin:0"><input type="text" inputmode="decimal" class="ein" placeholder="' + esc(tt('Haltezeit')) + '" value="' + esc(o.halten != null ? N.zahlText(o.halten) : '') + '" data-act-input="schritt" data-k="' + i + '" data-f="halten" aria-label="' + esc(tt('Haltezeit Schritt {n}', { n })) + '" title="' + esc(tt('Haltezeit in Sekunden (leer = Standard)')) + '"></div><div class="schritt-merk" style="grid-column:span 2;font-size:11.5px;color:var(--g700);align-self:center">' + esc(merk) + '</div></div></div>';
      }).join('') + '</div>' +
      (A.zuordnen != null ? '<div class="hinweis-box warn">' + esc(tt('Zuordnen aktiv: Klicken Sie in der Grafik auf Elemente, um sie Schritt {n} zuzuordnen. Esc beendet.', { n: A.zuordnen + 1 })) + '</div>' : '');
  };
  /* Die Schritte stammen aus dem aufgebauten Player, der nach einer Änderung verzögert neu lädt.
     Nach Änderungen an der Schrittfolge den Reiter neu zeichnen, sobald der neue Aufbau da ist (Fokus bleibt erhalten). */
  N.nachLaden = (tab) => {
    const sz0 = A.player.sz, t0 = Date.now();
    const pruef = () => {
      if (A.player.sz === sz0) { if (Date.now() - t0 < 3000) setTimeout(pruef, 40); return; }
      if (A.tab !== tab) return;
      N.neuZeichnen();
    };
    setTimeout(pruef, 40);
  };
  /* letzten, selbst ergänzten oder automatisch ergänzten Schritt entfernen; zugeordnete Elemente rücken einen Schritt vor */
  N.schrittEntfernen = (g, k) => {
    const sz = N.szVon(g), s = sz && sz.steps[k]; if (!s || k < 1) return false;
    A.commit(() => {
      g.schritte = g.schritte || []; while (g.schritte.length <= k) g.schritte.push({});
      if (s.auto) g.schritte[k] = { weg: true };
      else {
        g.schritte[k] = {};
        Object.keys(g.anpassungen || {}).forEach((id) => { const a = g.anpassungen[id]; if (a && a.schritt === k) g.anpassungen[id] = Object.assign({}, a, { schritt: k - 1 }); });
        (g.extras || []).forEach((x) => { if (x && x.schritt === k) x.schritt = k - 1; });
        while (g.schritte.length && g.schritte[g.schritte.length - 1] && !Object.keys(g.schritte[g.schritte.length - 1]).length) g.schritte.pop();
      }
    }, { sofort: true });
    if (A.player.k >= k) A.player.k = k - 1;
    N.nachLaden('schritte');
    A.toast(tt('Schritt {n} entfernt', { n: k + 1 }), tt('Rückgängig'), () => A.undo());
    return true;
  };

  /* ---------------------------------------------------------------- Element */
  N.GROESSEN = [['', 'Standard'], ['titel', 'Titel'], ['untertitel', 'Untertitel'], ['text', 'Text'], ['label', 'Beschriftung'], ['klein', 'Klein'], ['zahl', 'Zahl groß']];
  N.extraName = (typ) => tt((GS.EXTRA_TYPEN.find((t) => t[0] === typ) || [0, typ])[1]);
  N.element = (g) => {
    /* Auswahl und Schrittliste stammen aus dem Aufbau im Player: nur verwenden, wenn er zu dieser Grafik gehört */
    const sz = N.szVon(g), e = sz ? A.selEl() : null;
    if (!sz) N.warteAufAufbau(g);
    const ausg = Object.keys(g.anpassungen || {}).filter((id) => g.anpassungen[id] && g.anpassungen[id].aus);
    const liste = '<div class="abschnitt"><h3>' + esc(tt('Zusatzelemente ({n})', { n: g.extras.length })) + '</h3>' + (g.extras.length ? g.extras.map((x) => '<div class="bericht-zeile"><span style="flex:1">' + esc(N.extraName(x.typ) + ': ' + (x.text || (x.symbol ? N.symbolName(x.symbol) : ''))) + '</span><button class="btn klein" data-act="el-waehle" data-id="x:' + esc(x.id) + '">' + esc(tt('Auswählen')) + '</button></div>').join('') : '<p class="leer">' + esc(tt('Über „Einfügen“ oberhalb der Grafik ergänzen Sie Texte, Hinweise, Markierungen, Pfeile und Symbole.')) + '</p>') + '</div>' +
      (ausg.length ? '<div class="abschnitt"><h3>' + esc(tt('Ausgeblendete Elemente')) + '</h3>' + ausg.map((id) => '<div class="bericht-zeile"><span style="flex:1" title="' + esc(id) + '">' + esc(N.elementName(g, null, id) || id) + '</span><button class="btn klein" data-act="el-einblenden" data-id="' + esc(id) + '">' + esc(tk('Einblenden')) + '</button></div>').join('') + '</div>' : '');
    if (!e) return '<p class="leer">' + esc(tt('Klicken Sie auf ein Element der Grafik, um es auszuwählen. Mit gedrückter Alt-Taste wählen Sie einzelne Bestandteile.')) + '</p>' + liste;
    /* „keine“ als Auswahl groß (Zusammenhang); die übrigen Farbrollen allgemein, „Fläche“ ist hier die Füllfarbe, nicht die Zeichenfläche */
    const roles = (cur) => GS.ROLLEN.map((r) => '<option value="' + r[0] + '"' + (cur === r[0] ? ' selected' : '') + '>' + esc(r[0] === 'keine' ? tk(r[1]) : tt(r[1])) + '</option>').join('');
    const stOpt = (cur, auto) => (auto ? '<option value="">' + esc(auto) + '</option>' : '') + (sz ? sz.steps : []).map((s, i) => '<option value="' + i + '"' + (String(cur) === String(i) || (!auto && (cur == null || cur === '') && i === 0) ? ' selected' : '') + '>' + (i + 1) + '  ' + esc(s.titel) + '</option>').join('');
    const efOpt = (cur) => GS.EFFEKTE.map((x) => '<option value="' + (x[0] === 'auto' ? '' : x[0]) + '"' + ((cur || '') === (x[0] === 'auto' ? '' : x[0]) ? ' selected' : '') + '>' + esc(tt(x[1])) + '</option>').join('');
    if (e.extra) {
      const x = g.extras.find((q) => q.id === e.extra); if (!x) return liste;
      const p = esc('extras.' + x.id + '.');
      const tx = ['text', 'hinweisfeld'].includes(x.typ);
      const mass = { x: 'Links', y: 'Oben', w: 'Breite', h: 'Höhe' };
      return '<div class="abschnitt"><h3>' + esc(N.extraName(x.typ)) + ' <button class="btn klein gefahr" data-act="extra-weg" data-id="' + esc(x.id) + '">' + I('trash') + esc(tt('Löschen')) + '</button></h3>' +
        (tx ? '<div class="feld"><label for="x-text">' + esc(tk('Text')) + '</label><textarea id="x-text" rows="3" data-act-input="xfeld" data-pfad="' + p + 'text">' + esc(x.text || '') + '</textarea></div>' : '') +
        (x.typ === 'symbol' ? '<div class="feld"><span class="lbl">' + esc(tk('Symbol')) + '</span><button type="button" class="sym-knopf" data-act="symbol" data-pfad="' + p + 'symbol"' + (x.symbol ? ' title="' + esc(N.symbolName(x.symbol)) + '"' : '') + '>' + N.symbolVorschau(x.symbol) + '<span>' + esc(x.symbol ? N.symbolName(x.symbol) : '') + '</span></button></div>' : '') +
        '<div class="zwei"><div class="feld"><label for="x-farbe">' + esc(tt('Farbe')) + '</label><select id="x-farbe" data-act-change="xfeld" data-pfad="' + p + 'farbe"><option value="">' + esc(tk('Standard')) + '</option>' + roles(x.farbe) + '</select></div>' +
        (tx ? '<div class="feld"><label for="x-groesse">' + esc(tt('Größe')) + '</label><select id="x-groesse" data-act-change="xfeld" data-pfad="' + p + 'groesse">' + N.GROESSEN.map((o) => '<option value="' + o[0] + '"' + ((x.groesse || '') === o[0] ? ' selected' : '') + '>' + esc(tk(o[1])) + '</option>').join('') + '</select></div>' : '<div></div>') + '</div>' +
        (tx ? '<div class="feld zeile"><input type="checkbox" class="schalter" id="x-fett" data-act-change="xfeld" data-pfad="' + p + 'fett"' + (x.fett ? ' checked' : '') + '><label for="x-fett">' + esc(tt('fett')) + '</label></div>' : '') +
        '<div class="zwei">' + ['x', 'y', 'w', 'h'].map((q) => '<div class="feld"><label for="x-' + q + '">' + esc(tt(mass[q])) + '</label><input type="text" inputmode="decimal" id="x-' + q + '" value="' + Math.round(x[q] || 0) + '" data-act-input="xfeld" data-pfad="' + p + q + '" data-typ="zahl"></div>').join('') + '</div>' +
        '<div class="zwei"><div class="feld"><label for="x-schritt">' + esc(tt('Erscheint in Schritt')) + '</label><select id="x-schritt" data-act-change="xfeld" data-pfad="' + p + 'schritt">' + stOpt(x.schritt, null) + '</select></div><div class="feld"><label for="x-effekt">' + esc(tt('Effekt')) + '</label><select id="x-effekt" data-act-change="xfeld" data-pfad="' + p + 'effekt">' + efOpt(x.effekt) + '</select></div></div>' +
        '<div class="feld"><label for="x-hinweis">' + esc(tt('Hinweis beim Darüberfahren')) + '</label><input type="text" id="x-hinweis" value="' + esc(x.hinweis || '') + '" data-act-input="xfeld" data-pfad="' + p + 'hinweis"></div></div>' + liste;
    }
    const a = g.anpassungen[A.sel] || {};
    const bindEl = e.bind ? e : (A.player.fr ? (A.player.fr.items.map((q) => q.e).find((q) => q.bind && q.id.indexOf(A.sel + ':') === 0)) : null);
    const bv = bindEl ? A.bindLesen(g, bindEl.bind) : undefined;
    const name = N.elementName(g, e, A.sel);
    return '<div class="abschnitt"><h3' + (N.ELEMENT_NAMEN[A.sel] ? '' : ' title="' + esc(A.sel) + '"') + '>' + esc(tt('Element')) + (name ? ' <span class="el-name">' + esc(name) + '</span>' : '') + '</h3>' +
      (bindEl ? '<div class="feld"><label for="e-inhalt">' + esc(tt('Inhalt')) + '</label><textarea id="e-inhalt" rows="2" data-act-input="bindfeld" data-bind="' + esc(bindEl.bind) + '">' + esc(bv == null ? '' : N.zahlText(bv)) + '</textarea></div>' : '') +
      (A.stufeVoll() ? '<div class="zwei"><div class="feld"><label for="e-farbe">' + esc(tt('Farbe')) + '</label><select id="e-farbe" data-act-change="anp" data-k="farbe"><option value="">' + esc(tt('wie Darstellung')) + '</option>' + roles(a.farbe) + '</select></div>' +
      '<div class="feld"><label for="e-schritt">' + esc(tt('Erscheint in Schritt')) + '</label><select id="e-schritt" data-act-change="anp" data-k="schritt">' + stOpt(a.schritt, tt('wie Darstellung')) + '</select></div></div>' +
      '<div class="zwei"><div class="feld"><label for="e-effekt">' + esc(tt('Effekt')) + '</label><select id="e-effekt" data-act-change="anp" data-k="effekt">' + efOpt(a.effekt) + '</select></div><div class="feld"><label for="e-hinweis">' + esc(tk('Hinweis')) + '</label><input type="text" id="e-hinweis" value="' + esc(a.hinweis || '') + '" data-act-input="anp" data-k="hinweis"></div></div>' +
      '<div class="zwei"><div class="feld"><label for="e-dx">' + esc(tt('Verschiebung waagerecht')) + '</label><input type="text" inputmode="decimal" id="e-dx" value="' + esc(N.zahlText(a.dx || 0)) + '" data-act-input="anp" data-k="dx"></div><div class="feld"><label for="e-dy">' + esc(tt('Verschiebung senkrecht')) + '</label><input type="text" inputmode="decimal" id="e-dy" value="' + esc(N.zahlText(a.dy || 0)) + '" data-act-input="anp" data-k="dy"></div></div>' +
      '<div class="liste-fuss"><button class="btn klein" data-act="anp-aus">' + I('eye-crossed-out') + esc(tt('Ausblenden')) + '</button><button class="btn klein" data-act="anp-reset">' + I('reload') + esc(tt('Anpassungen zurücksetzen')) + '</button></div>' : '') +
      '<div class="hilfe" style="margin-top:10px">' + esc(tt('Ziehen verschiebt das Element, Alt+Pfeiltasten verschieben in kleinen Schritten.')) + '</div></div>' + liste;
  };

  /* ---------------------------------------------------------------- Grafik */
  N.INTERAKTION = [['hinweise', 'Hinweise beim Darüberfahren'], ['hervorheben', 'Verbundene Elemente hervorheben'], ['legende', 'Reihen über die Legende ein- und ausblenden'], ['filter', 'Filtern per Klick auf eine Kategorie']];
  N.grafik = (g, m) => {
    const ia = g.interaktion || {}, per = m.perioden ? GS.perioden(g) : [], fp = GS.folienPlatz(g);
    return '<div class="abschnitt"><h3>' + esc(tk('Darstellung')) + '</h3><div class="feld zeile"><span style="flex:1"><b>' + esc(N.modulName(g.modul)) + '</b><br><small>' + esc(tm(m.kurz, g.modul)) + '</small></span>' + (A.studio() ? '<button class="btn klein" data-act="wechseln">' + esc(tk('Wechseln')) + '</button>' : '') + '</div>' + (A.studio() ? '<div class="feld zeile" style="margin-top:6px"><button class="btn klein" data-act="baustein-sichern" title="' + esc(tt('Diese Grafik mit Inhalt als wiederverwendbaren Baustein in der Modulbibliothek ablegen')) + '">' + I('star-empty') + esc(tt('Als eigenen Baustein speichern')) + '</button></div>' : '') + '</div>' +
      /* Teil einer Folie: Feld und Größe statt Format und Rahmen; Folie: ihre Teile (28-folien.js) */
      (A.teilAbschnitt && GS.folieVon(A.p, g.id) ? A.teilAbschnitt(g) : (
      '<div class="abschnitt"><h3>' + esc(tk('Fläche')) + '</h3><div class="zwei"><div class="feld"><label for="gf-f">' + esc(tt('Format')) + '</label><select id="gf-f" data-act-change="feld" data-pfad="format" data-typ="text">' + Object.keys(GS.FORMATE).map((k) => '<option value="' + k + '"' + (g.format === k ? ' selected' : '') + '>' + esc(tt(GS.FORMATE[k].name)) + '</option>').join('') + '</select></div>' +
      '<div class="feld"><label for="gf-r">' + esc(tt('Rahmen')) + '</label><select id="gf-r" data-act-change="feld" data-pfad="rahmen" data-typ="text">' + GS.RAHMEN.map((r) => '<option value="' + r[0] + '"' + (g.rahmen === r[0] ? ' selected' : '') + '>' + esc(tt(r[1])) + '</option>').join('') + '</select></div></div>' +
      (A.sperreFeld ? A.sperreFeld(g) : '') +
      /* Folienanteil: Platz auf der Folie, gilt für PowerPoint; Bild- und Vektorexporte enthalten nur den Anteil */
      (fp ? '<div class="feld"><label for="gf-p">' + esc(tt('Platz auf der Folie')) + '</label><select id="gf-p" data-act-change="feld" data-pfad="platz" data-typ="text">' + GS.FORMATE[g.format].platz.map((k) => '<option value="' + k + '"' + (fp.platz === k ? ' selected' : '') + '>' + esc(tt(GS.PLATZ[k])) + '</option>').join('') + '</select><div class="hilfe">' + esc(tt('PowerPoint setzt die Grafik an diesen Platz einer 16:9-Folie, der Rest der Folie bleibt frei. Bilder, SVG und PDF enthalten nur die Grafik.')) + '</div></div>' +
        '<div class="feld"><label for="gf-ms">' + esc(tt('Größe der Inhalte')) + '</label><select id="gf-ms" data-act-change="feld" data-pfad="massstab" data-typ="zahl">' + GS.MASSSTAB.map((k) => '<option value="' + k + '"' + (fp.s === k ? ' selected' : '') + '>' + esc(k === 1 ? tt('100 % (Schrift wie auf der ganzen Folie)') : tt('{p} % (kleinste Schrift {pt} pt)', { p: Math.round(k * 100), pt: GS.fmt(10 * k, 1) })) + '</option>').join('') + '</select><div class="hilfe">' + esc(tt('Kleiner als 100 %: Es passt mehr Inhalt in den Folienanteil, Schrift und Formen werden auf der Folie entsprechend kleiner.')) + '</div></div>' : '') + '</div>') + (A.folieAbschnitt ? A.folieAbschnitt(g) : '')) +
      '<div class="abschnitt"><h3>' + esc(tt('Barrierefreiheit')) + '</h3><div class="feld"><label for="gf-alt">' + esc(tt('Alternativtext')) + '</label><textarea id="gf-alt" rows="4" data-act-input="feld" data-pfad="alt" data-typ="text" placeholder="' + esc(GS.altText(Object.assign({}, g, { alt: '' }))) + '">' + esc(g.alt || '') + '</textarea><div class="hilfe">' + esc(tt('Leer = automatisch aus Titel und Inhalt. Wird in SVG, PDF, PPTX und HTML übernommen.')) + '</div></div><button class="btn klein" data-act="alt-vorschlag">' + esc(tt('Vorschlag übernehmen')) + '</button></div>' +
      '<div class="abschnitt"><h3>' + esc(tt('Interaktion')) + '</h3>' + N.INTERAKTION.map((x) => '<div class="feld zeile"><input type="checkbox" class="schalter" id="ia-' + x[0] + '" data-act-change="feld" data-pfad="interaktion.' + x[0] + '" data-typ="bool"' + (ia[x[0]] !== false ? ' checked' : '') + '><label for="ia-' + x[0] + '">' + esc(tt(x[1])) + '</label></div>').join('') + '</div>' +
      (m.perioden ? '<div class="abschnitt"><h3>' + esc(tt('Zeitregler')) + '</h3><p style="font-size:12.5px;margin:0">' + esc(per.length > 1 ? tt('{n} Perioden erkannt: {l}', { n: per.length, l: per.join(', ') }) : tt('Noch keine Perioden. Fügen Sie im Reiter „Daten“ eine Spalte „Periode“ hinzu und tragen Sie die Werte je Periode ein.')) + '</p></div>' : '');
  };

  /* ---------------------------------------------------------------- Prüfung */
  N.pruefung = () => '<div class="pruef-box"></div>';

  N.nachRendern = (box, g) => {
    const ta = $('#szene-json', box);
    if (ta) ta.addEventListener('keydown', (ev) => { if (ev.key === 'Tab' && !ev.shiftKey) { ev.preventDefault(); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 2; } });
    const tab = $('table.daten', box);
    if (tab) {
      tab.addEventListener('paste', (ev) => N.einfuegenTabelle(ev, g));
      /* Enter: Zelle darunter; Alt+Pfeil: Zeile verschieben */
      tab.addEventListener('keydown', (ev) => {
        const t = ev.target.closest && ev.target.closest('input[data-r][data-c], select[data-r][data-c]'); if (!t || ev.isComposing || ev.keyCode === 229) return;
        const r = +t.getAttribute('data-r'), c = +t.getAttribute('data-c'), gg = A.g(); if (!gg || !gg.daten) return;
        if (ev.altKey && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown')) { ev.preventDefault(); N.zeileVerschieben(gg, r, ev.key === 'ArrowUp' ? -1 : 1, c); return; }
        if (ev.key === 'Enter' && t.tagName === 'INPUT' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
          ev.preventDefault();
          const j = r + (ev.shiftKey ? -1 : 1), n = $('[data-r="' + j + '"][data-c="' + c + '"]', tab);
          if (n) { n.focus(); if (n.select) n.select(); }
        }
      });
    }
  };

  /* ================================================================ Ereignisse */
  N.aktion = (act, b, ev, g) => {
    const pfad = b.getAttribute('data-pfad'), i = +b.getAttribute('data-i');
    switch (act) {
      case 'tab': A.tab = b.getAttribute('data-t'); A.inspektorRendern(); return true;
      case 'l-auf': if (ev.target.closest('.eknopf')) return true; A.offen[pfad] = A.offen[pfad] === i ? null : i; A.inspektorRendern(); return true;
      case 'l-hoch': case 'l-runter': { const arr = GS.get(g, pfad); const j = i + (act === 'l-hoch' ? -1 : 1); if (!Array.isArray(arr) || j < 0 || j >= arr.length) return true; A.commit(() => { [arr[i], arr[j]] = [arr[j], arr[i]]; }); A.offen[pfad] = A.offen[pfad] === i ? j : A.offen[pfad] === j ? i : A.offen[pfad]; return true; }
      case 'l-dupl': { const arr = GS.get(g, pfad); if (!Array.isArray(arr)) return true; A.commit(() => arr.splice(i + 1, 0, GS.clone(arr[i]))); return true; }
      case 'l-weg': { const arr = GS.get(g, pfad); if (!Array.isArray(arr)) return true; A.commit(() => arr.splice(i, 1)); A.offen[pfad] = null; return true; }
      case 'l-neu': { let arr = GS.get(g, pfad); const f = N.feldDef(g, pfad); A.commit(() => { if (!Array.isArray(arr)) { arr = []; GS.set(g, pfad, arr); } const it = {}; (f && f.sub || []).forEach((s) => { it[s.k] = s.typ === 'bool' ? false : ''; }); if (arr.length) { const last = arr[arr.length - 1]; (f && f.sub || []).forEach((s) => { if (s.typ === 'auswahl' || s.k === 'zone' || s.k === 'bahn' || s.k === 'linie' || s.k === 'eltern') it[s.k] = last[s.k] || ''; }); } arr.push(it); }); A.offen[pfad] = (GS.get(g, pfad) || []).length - 1; return true; }
      case 'symbol': N.symbolWahl(GS.get(g, pfad) || (pfad.indexOf('extras.') === 0 ? (g.extras.find((x) => x.id === pfad.split('.')[1]) || {}).symbol : ''), (ref) => A.commit(() => { if (pfad.indexOf('extras.') === 0) { const x = g.extras.find((q) => q.id === pfad.split('.')[1]); if (x) x.symbol = ref; } else GS.set(g, pfad, ref); })); return true;
      case 'szene-uebernehmen': return N.szeneUebernehmen(g), true;
      case 'szene-format': { const ta = $('#szene-json'); try { ta.value = JSON.stringify(JSON.parse(ta.value), null, 2); } catch (e) { A.toast(tt('Kein gültiges JSON: {f}', { f: e.message })); } return true; }
      case 'szene-hilfe': return N.szeneHilfe(), true;
      case 'zeile-neu': { const n = g.daten.zeilen.length; A.commit(() => g.daten.zeilen.push(g.daten.spalten.map(() => '')), { was: 'grafik' }); const c = Math.max(0, g.daten.spalten.findIndex((s) => s.typ !== 'zahl')); setTimeout(() => { const ins = $('.inspektor table.daten [data-r="' + n + '"][data-c="' + c + '"]') || $('.inspektor table.daten tbody tr:last-child input'); if (ins) ins.focus(); }, 220); return true; }
      /* Länder oder Regionen des Gebiets eintragen: vorhandene Zeilen bleiben, nur Beispielzeilen außerhalb des Gebiets entfallen */
      case 'orte-eintragen': {
        const k = GS.MODULE[g.modul].daten.orte, c = g.daten.spalten.findIndex((s) => s.k === k), geb = GS.GEO.gebiet(g.felder.gebiet) || GS.GEO.gebiet('Welt'); if (c < 0) return true;
        const finde = GS.GEO.finder(geb), M = GS.GEO.mitglieder(geb), drin = new Set(M), da = new Set(g.daten.zeilen.map((z) => finde(z[c])).filter(Boolean)), bsp = g.kennzeichnung === 'beispiel' || !g.daten.zeilen.some((z) => drin.has(finde(z[c])));
        const neu = M.filter((o) => !da.has(o)).sort((a, b) => GS.GEO.name(a).localeCompare(GS.GEO.name(b), GS.inhalt));
        A.commit(() => { if (bsp) g.daten.zeilen = g.daten.zeilen.filter((z) => drin.has(finde(z[c]))); neu.forEach((o) => g.daten.zeilen.push(g.daten.spalten.map((_, i) => (i === c ? GS.GEO.name(o) : '')))); }, { was: 'grafik' });
        A.toast(ttn(neu.length, '1 Eintrag ergänzt', '{n} Einträge ergänzt')); return true;
      }
      case 'zeile-weg': A.commit(() => g.daten.zeilen.splice(+b.getAttribute('data-r'), 1)); return true;
      case 'zeile-menu': {
        const r = +b.getAttribute('data-r'), z = g.daten.zeilen; if (!z[r]) return true;
        const leer = () => g.daten.spalten.map(() => '');
        A.menu(b, [tt('Zeile {n}', { n: r + 1 })].concat(
          r > 0 ? [[tt('Nach oben'), 'Alt+↑', () => N.zeileVerschieben(g, r, -1)]] : [],
          r < z.length - 1 ? [[tt('Nach unten'), 'Alt+↓', () => N.zeileVerschieben(g, r, 1)]] : [],
          ['-', [tt('Zeile darüber einfügen'), '', () => A.commit(() => z.splice(r, 0, leer()), { sofort: true })], [tt('Zeile darunter einfügen'), '', () => A.commit(() => z.splice(r + 1, 0, leer()), { sofort: true })], [tt('Zeile duplizieren'), '', () => A.commit(() => z.splice(r + 1, 0, GS.clone(z[r])), { sofort: true })],
            '-', [tt('Zeile löschen'), '', () => { A.commit(() => z.splice(r, 1), { sofort: true }); A.toast(tt('Zeile {n} gelöscht', { n: r + 1 }), tt('Rückgängig'), () => A.undo()); }]]));
        return true;
      }
      case 'spalte-neu': { const m = GS.MODULE[g.modul]; A.commit(() => { g.daten.spalten.push(N.neueSpalte(g, m)); g.daten.zeilen.forEach((z) => z.push('')); }); return true; }
      case 'spalte-periode': A.commit(() => { g.daten.spalten.push({ k: 'periode', label: GS.tg('Periode'), typ: 'periode' }); g.daten.zeilen.forEach((z) => z.push('')); }); A.toast(tt('Spalte „Periode“ ergänzt: Tragen Sie je Zeile die Periode ein, z. B. Q1 2026.')); return true;
      case 'spalte-weg': { const c = +b.getAttribute('data-c'); A.commit(() => { g.daten.spalten.splice(c, 1); g.daten.zeilen.forEach((z) => z.splice(c, 1)); }); return true; }
      case 'daten-einfuegen': return N.datenDialog(g), true;
      case 'csv-import': return N.csvImport(g), true;
      case 'csv-export': GS.Export.csv(g); return true;
      case 'plan': return true;
      case 'schritt-neu': { const sz = N.szVon(g); if (!sz) return true; const n = sz.steps.length; A.commit(() => { g.schritte = g.schritte || []; while (g.schritte.length < n) g.schritte.push({}); g.schritte[n] = { titel: GS.tg('Schritt {n}', { n: n + 1 }), zusatz: true }; }); N.nachLaden('schritte'); return true; }
      case 'schritt-weg': N.schrittEntfernen(g, +b.getAttribute('data-k')); return true;
      case 'schritt-zeigen': A.player.zuSchritt(+b.getAttribute('data-k'), true); return true;
      case 'schritt-zuordnen': { const k = +b.getAttribute('data-k'); A.zuordnen = A.zuordnen === k ? null : k; $('.buehne').classList.toggle('zuordnen', A.zuordnen != null); if (A.zuordnen != null) A.player.zuSchritt(k, false); A.inspektorRendern(); return true; }
      case 'el-waehle': A.sel = b.getAttribute('data-id'); A.auswahlZeichnen(); A.inspektorRendern(); return true;
      case 'el-einblenden': { const id = b.getAttribute('data-id'); A.commit(() => { const a = Object.assign({}, g.anpassungen[id]); delete a.aus; g.anpassungen[id] = a; }); return true; }
      case 'extra-weg': { const id = b.getAttribute('data-id'); A.commit(() => { g.extras = g.extras.filter((x) => x.id !== id); }); A.sel = null; A.toast(tt('Element gelöscht'), tt('Rückgängig'), () => A.undo()); return true; }
      case 'anp-aus': A.commit(() => { g.anpassungen[A.sel] = Object.assign({}, g.anpassungen[A.sel], { aus: true }); }); A.toast(tt('Ausgeblendet. Wieder einblenden im Reiter „Element“.'), tt('Rückgängig'), A.undo); A.sel = null; return true;
      case 'anp-reset': A.commit(() => { delete g.anpassungen[A.sel]; }); return true;
      case 'wechseln': A.galerie({ ersetzen: true }); return true;
      case 'sperre-eigen': A.sperreFolieDialog(g); return true;
      case 'baustein-sichern': {
        const box = document.createElement('div'); box.innerHTML = '<div class="feld"><label for="bs-name">' + esc(tt('Name des Bausteins')) + '</label><input id="bs-name" type="text" value="' + esc(g.titel || N.modulName(g.modul)) + '"></div><p style="font-size:12.5px">' + esc(tt('Der Baustein liegt in diesem Projekt und erscheint in der Modulbibliothek unter „{g}“. Mit „{s}“ wandert er in die Datei.', { g: tt('Eigene Bausteine'), s: tt('Speichern') })) + '</p>';
        A.dialog({ titel: tt('Als eigenen Baustein speichern'), inhalt: box, schmal: true, knoepfe: [[tt('Abbrechen'), null], [tt('Speichern'), () => { const name = ($('#bs-name', box).value || '').trim() || N.modulName(g.modul); A.commit(() => { A.p.meta.bausteine = A.p.meta.bausteine || []; const c = GS.clone(g); delete c.id; A.p.meta.bausteine.push({ id: GS.uid('b'), name, grafik: c }); }); A.toast(tt('Baustein „{n}“ gespeichert', { n: name })); }, true]] });
        return true;
      }
      case 'alt-vorschlag': A.commit(() => { g.alt = GS.altText(Object.assign({}, g, { alt: '' })); }); return true;
    }
    if (GS.Pruefung && GS.Pruefung.aktion(act, b)) return true;
    return false;
  };
  N.wertAus = (t) => {
    const typ = t.getAttribute('data-typ');
    if (typ === 'bool') return t.checked;
    if (typ === 'zahl') return N.zahlLesen(t.value);
    return t.value;
  };
  /* ungültige Zahl am Feld kennzeichnen, statt sie still als 0 zu speichern */
  N.markiere = (t, ok) => { if (ok) { t.removeAttribute('aria-invalid'); if (t.getAttribute('data-fehlertitel')) { t.removeAttribute('title'); t.removeAttribute('data-fehlertitel'); } } else { t.setAttribute('aria-invalid', 'true'); if (!t.title) { t.title = tt('Keine gültige Zahl'); t.setAttribute('data-fehlertitel', '1'); } } return ok; };
  N.aenderung = (act, t) => {
    const g = A.g(); if (!g) return;
    switch (act) {
      case 'sperre-wahl': A.sperreWahl(g, t.value); return;
      case 'feld': { const pfad = t.getAttribute('data-pfad'), v = N.wertAus(t); A.commit(() => GS.set(g, pfad, v), { sofort: true, keinInspektor: !/^felder\..*\.(art|grafik)$/.test(pfad) && pfad !== 'format' }); if (pfad === 'format' || pfad === 'rahmen' || pfad === 'massstab') A.thumbCache.clear(); return; }
      case 'plan': A.commit(() => { g.schrittplan = t.value; }, { sofort: true }); N.nachLaden('schritte'); return;
      case 'tempo': A.commit(() => { g.anim.tempo = t.value; }, { sofort: true }); return;
      case 'spalte-typ': { const c = +t.getAttribute('data-c'); A.commit(() => { const s = g.daten.spalten[c]; s.typ = t.value; if (t.value === 'zahl') g.daten.zeilen.forEach((z) => { z[c] = N.zahlLesen(z[c]); }); else g.daten.zeilen.forEach((z) => { z[c] = typeof z[c] === 'number' ? N.zahlText(z[c]) : z[c]; }); if (t.value === 'periode') s.k = s.k === 'periode' || !g.daten.spalten.some((q) => q.k === 'periode') ? 'periode' : s.k; }); return; }
      case 'zelle': { const r = +t.getAttribute('data-r'), c = +t.getAttribute('data-c'); if (!g.daten.zeilen[r]) return; A.commit(() => { g.daten.zeilen[r][c] = t.value; }, { sofort: true, keinInspektor: true }); return; }
      case 'xfeld': { const p = t.getAttribute('data-pfad').split('.'), x = g.extras.find((q) => q.id === p[1]); if (!x) return; const v = t.type === 'checkbox' ? t.checked : (p[2] === 'schritt' ? +t.value : t.value); A.commit(() => { x[p[2]] = v; }, { sofort: true }); return; }
      case 'anp': { const k = t.getAttribute('data-k'); A.commit(() => { const a = Object.assign({}, g.anpassungen[A.sel]); if (t.value === '') delete a[k]; else a[k] = k === 'schritt' ? +t.value : t.value; g.anpassungen[A.sel] = a; }, { sofort: true }); return; }
    }
  };
  N.eingabe = (act, t) => {
    const g = A.g(); if (!g) return;
    switch (act) {
      case 'feld': { const pfad = t.getAttribute('data-pfad'), v = N.wertAus(t); if (t.getAttribute('data-typ') === 'zahl' && !N.markiere(t, N.zahlGueltig(t.value))) return; A.commit(() => GS.set(g, pfad, v), { gruppe: 'f:' + pfad, keinInspektor: true }); if (/^felder\.[^.]+\.\d+\./.test(pfad)) { const m = /^(felder\.[^.]+)\.(\d+)\./.exec(pfad); const head = $('.ekopf[data-pfad="' + m[1] + '"][data-i="' + m[2] + '"] .et'); const f = N.feldDef(g, m[1]); if (head && f) head.textContent = N.listeTitel(f, GS.get(g, m[1])[+m[2]]) || tt('(leer)'); } if (pfad === 'titel') { const k = $('.karte-g.aktiv .t'); if (k) k.textContent = v || tt('(ohne Titel)'); } return; }
      case 'zelle': { const r = +t.getAttribute('data-r'), c = +t.getAttribute('data-c'), sp = g.daten.spalten[c]; if (!sp || !g.daten.zeilen[r]) return; if (sp.typ === 'zahl' && !N.markiere(t, N.zahlGueltig(t.value))) return; const v = sp.typ === 'zahl' ? N.zahlLesen(t.value) : t.value; A.commit(() => { g.daten.zeilen[r][c] = v; }, { gruppe: 'z:' + r + ':' + c, keinInspektor: true }); return; }
      case 'spalte-label': { const c = +t.getAttribute('data-c'); if (!g.daten.spalten[c]) return; A.commit(() => { g.daten.spalten[c].label = t.value; }, { gruppe: 'sl:' + c, keinInspektor: true }); return; }
      case 'schritt': { const k = +t.getAttribute('data-k'), f = t.getAttribute('data-f'); if (!N.schrittOk(g, t, k)) return; if (f === 'halten' && !N.markiere(t, N.zahlGueltig(t.value))) return; A.commit(() => { g.schritte = g.schritte || []; while (g.schritte.length <= k) g.schritte.push({}); g.schritte[k] = Object.assign({}, g.schritte[k]); if (t.value.trim() === '') delete g.schritte[k][f]; else g.schritte[k][f] = f === 'halten' ? GS.num(t.value) : t.value; }, { gruppe: 's:' + k + f, keinInspektor: true }); return; }
      case 'xfeld': { const p = t.getAttribute('data-pfad').split('.'), x = g.extras.find((q) => q.id === p[1]); if (!x) return; const zahl = t.getAttribute('data-typ') === 'zahl'; if (zahl && !N.markiere(t, GS.isNum(t.value))) return; const v = zahl ? GS.num(t.value) : t.value; A.commit(() => { x[p[2]] = v; }, { gruppe: 'x:' + p.join('.'), keinInspektor: true }); return; }
      case 'bindfeld': { const b = t.getAttribute('data-bind'); A.commit(() => A.bindSchreiben(g, b, t.value), { gruppe: 'b:' + b, keinInspektor: true }); return; }
      case 'anp': { const k = t.getAttribute('data-k'), zahl = k === 'dx' || k === 'dy'; if (zahl && !N.markiere(t, N.zahlGueltig(t.value))) return; A.commit(() => { const a = Object.assign({}, g.anpassungen[A.sel]); a[k] = zahl ? GS.num(t.value) : t.value; g.anpassungen[A.sel] = a; }, { gruppe: 'a:' + A.sel + k, keinInspektor: true }); return; }
    }
  };

  /* ---------------------------------------------------------------- Tabellen einfügen */
  /* Trennzeichen aus den ersten Zeilen, ohne Text in Anführungszeichen: Tabulator, sonst Semikolon, sonst Komma.
     Ist jede Zeile mit Komma als Ganzes eine Zahl (40,5 oder 1,234), steht dort nur eine Spalte: Das Komma gehört zur Zahl */
  N.trennzeichen = (txt) => {
    if (txt.indexOf('\t') >= 0) return '\t';
    const alle = txt.replace(/"(?:[^"]|"")*"/g, 'x').split(/\r?\n/).filter((l) => l.trim()), z = alle.slice(0, 5), mit = (c) => z.filter((l) => l.indexOf(c) >= 0).length;
    if (mit(';') && mit(';') >= z.length / 2) return ';';
    const k = alle.filter((l) => l.indexOf(',') >= 0); return k.length && k.every((l) => GS.isNum(l.trim())) ? '\t' : ',';
  };
  /* CSV-Export von vizfoo mit mehreren Abschnitten („Daten“, Listen, „Einstellungen“): nur den ersten lesen */
  N.ersterAbschnitt = (txt) => { const m = /^\s*"?(?:Daten|Data)"?[ \t]*\r?\n([\s\S]*?)(?:\r?\n[ \t]*\r?\n|$)/.exec(txt); return m && /[;,\t]/.test(m[1]) ? m[1] : txt; };
  /* Tabellenprogramme legen zusätzlich eine HTML-Tabelle in die Zwischenablage; im Text trennt dann nur der Tabulator die Spalten */
  N.ausTabelle = (ev) => /<table[\s>]/i.test((ev.clipboardData || window.clipboardData).getData('text/html') || '');
  /* trenner: festes Trennzeichen, sonst wird es erkannt */
  N.parseTabelle = (txt, trenner) => {
    txt = String(txt == null ? '' : txt).replace(/^﻿/, '');
    txt = N.ersterAbschnitt(txt); const sep = trenner || N.trennzeichen(txt);
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
      if (ch === '"' && cell === '') { q = true; continue; }
      if (ch === sep) { row.push(cell); cell = ''; continue; }
      if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; continue; }
      cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
  };
  /* Kopfzeile erkennen: erste Zeile ohne Zahlen, darunter Zahlen in denselben Spalten */
  N.hatKopf = (rows) => {
    if (rows.length < 2) return false;
    const num = (v) => GS.isNum(v), jahr = (v) => /^(19|20)\d{2}$/.test(String(v).trim()), k = rows[0], z = rows[1];
    if (!k.some(num)) return z.some((v, j) => j > 0 && num(v));
    /* aufeinanderfolgende Jahre sind Überschriften, auch über Werten um 2000 */
    const reihe = (r) => r.length > 2 && r.slice(1).every((v, i) => jahr(v) && +v === +r[1] + i); if (!num(k[0]) && reihe(k) && !reihe(z)) return z.slice(1).some(num);
    /* Jahre als Überschriften: „Region, 2023, 2024“ über Zeilen, die nicht selbst nur Jahre enthalten */
    return !num(k[0]) && k.length > 1 && k.slice(1).every((v) => jahr(v) || !num(v)) && z.slice(1).some(num) && !z.slice(1).every(jahr);
  };
  /* Schreibweise der Zahlen je Spalte eingefügter Zeilen; eine Spalte ohne eindeutigen Wert folgt der übrigen Tabelle */
  N.formate = (rows) => { const alle = GS.zahlFormat([].concat(...rows)); return GS.range(rows.length ? GS.max(rows.map((r) => r.length)) : 0).map((c) => GS.zahlFormat(rows.map((r) => r[c]), alle)); };
  /* Text einer Datei: UTF-8 und UTF-16, sonst Windows-1252 (so speichert Excel in Westeuropa CSV-Dateien) */
  N.textAusBytes = (buf) => {
    const b = new Uint8Array(buf), les = (k, o) => new TextDecoder(k, o).decode(b);
    if (b[0] === 0xff && b[1] === 0xfe) return les('utf-16le'); if (b[0] === 0xfe && b[1] === 0xff) return les('utf-16be');
    try { return les('utf-8', { fatal: true }); } catch (e) { return les('windows-1252'); }
  };
  /* Zeilen ab Zelle r0, c0 in die Daten schreiben (verändert g); Ergebnis: Zahl der Zeilen und ausgelassene Spalten */
  N.tabelleSchreiben = (g, rows, r0, c0, kopf) => {
    const d = g.daten, m = GS.MODULE[g.modul], w = rows.length ? GS.max(rows.map((r) => r.length)) : 0;
    while (m.daten.frei && d.spalten.length < c0 + w) { d.spalten.push(N.neueSpalte(g, m)); d.zeilen.forEach((z) => z.push('')); }
    const aus = Math.max(0, c0 + w - d.spalten.length), fm = N.formate(rows); let unlesbar = 0;
    rows.forEach((rw, i) => { const r = r0 + i; while (d.zeilen.length <= r) d.zeilen.push(d.spalten.map(() => '')); rw.forEach((v, j) => { const c = c0 + j; if (c >= d.spalten.length) return; const w1 = N.zellWert(g, d.spalten[c], v, fm[j]); if (w1 === '' && d.spalten[c].typ === 'zahl' && !GS.fehlt(v)) unlesbar++; d.zeilen[r][c] = w1; }); });
    if (kopf) kopf.forEach((h, jj) => { const c = c0 + jj; if (d.spalten[c] && String(h).trim()) d.spalten[c].label = String(h).trim(); });
    return { n: rows.length, aus, unlesbar };
  };
  N.unlesbarText = (n) => ttn(n, '1 Eintrag ist keine Zahl und bleibt leer.', '{n} Einträge sind keine Zahlen und bleiben leer.');
  N.einfuegenTabelle = (ev, g) => {
    const t = ev.target.closest('[data-r][data-c]'); if (!t || !g || !g.daten) return;
    const txt = (ev.clipboardData || window.clipboardData).getData('text');
    if (!/[\t\n]/.test(txt.replace(/[\r\n]+$/, ''))) return;
    ev.preventDefault();
    const rows = N.parseTabelle(txt, N.ausTabelle(ev) ? '\t' : ''), r0 = +t.getAttribute('data-r'), c0 = +t.getAttribute('data-c');
    if (!rows.length) { A.toast(tt('Keine Daten erkannt')); return; }
    /* eine einzelne Spalte über einer Zahlenspalte: Text oben und Zahlen darunter ist die Überschrift */
    const sp = g.daten.spalten[c0], nurKopf = rows.length > 1 && rows.every((r) => r.length === 1) && !!sp && sp.typ === 'zahl' && !GS.fehlt(rows[0][0]) && GS.zahlLesen(rows[0][0]) == null && rows.slice(1).some((r) => GS.isNum(r[0]));
    const kopf = nurKopf || N.hatKopf(rows) ? rows.shift() : null;
    let erg = { n: 0, aus: 0, unlesbar: 0 };
    A.commit(() => { erg = N.tabelleSchreiben(g, rows, r0, c0, kopf); });
    const msg = kopf ? ttn(erg.n, '1 Zeile eingefügt; erste Zeile als Spaltenüberschriften übernommen', '{n} Zeilen eingefügt; erste Zeile als Spaltenüberschriften übernommen') : ttn(erg.n, '1 Zeile eingefügt', '{n} Zeilen eingefügt');
    if (erg.unlesbar) return A.toast(msg + '. ' + N.unlesbarText(erg.unlesbar), tt('Rückgängig'), () => A.undo());
    A.toast(erg.aus ? msg + '. ' + (ttn(erg.aus, '1 Spalte passte nicht mehr in die Tabelle und wurde ausgelassen.', '{n} Spalten passten nicht mehr in die Tabelle und wurden ausgelassen.')) : msg, tt('Rückgängig'), () => A.undo());
  };
  /* Daten aus Text übernehmen (Dialog „Aus Excel einfügen“); Ergebnis: Zahl der Zeilen */
  N.datenUebernehmen = (g, rows, kopf, ers) => {
    const m = GS.MODULE[g.modul], dd2 = g.daten; rows = rows.slice(); const head = kopf ? rows.shift() : null, fm = N.formate(rows); N.unlesbar = 0;
    const wert = (s, v, i) => { const x = N.zellWert(g, s, v, fm[i]); if (x === '' && s.typ === 'zahl' && !GS.fehlt(v)) N.unlesbar++; return x; };
    const w = rows.length ? GS.max(rows.map((r) => r.length)) : (head ? head.length : 0);
    if (ers) {
      const req = (m.daten.spalten || []);
      const sp = GS.range(Math.max(w, req.length)).map((i) => {
        if (req[i]) return Object.assign({}, req[i], { label: head && head[i] && String(head[i]).trim() ? String(head[i]).trim() : req[i].label });
        const zahl = rows.every((r) => GS.fehlt(r[i]) || GS.isNum(r[i])) && rows.some((r) => GS.isNum(r[i])); const lab = head && head[i] ? String(head[i]).trim() : GS.tg('Spalte {n}', { n: i + 1 });
        return { k: /periode|quartal|monat|jahr|period|quarter|month|year/i.test(lab || '') && i > 0 && !zahl ? 'periode' : 'r' + i, label: lab || GS.tg('Spalte {n}', { n: i + 1 }), typ: zahl ? 'zahl' : 'text' };
      });
      dd2.spalten = sp; dd2.zeilen = rows.map((r) => sp.map((s, i) => wert(s, r[i], i)));
    } else rows.forEach((r) => dd2.zeilen.push(dd2.spalten.map((s, i) => wert(s, r[i], i))));
    return rows.length;
  };
  N.datenDialog = (g) => {
    let tabelle = false;
    const d = A.dialog({ titel: tt('Daten aus Excel einfügen'), inhalt: '<p>' + esc(tt('Bereich in Excel markieren, kopieren und hier einfügen. Die erste Zeile kann Überschriften enthalten.')) + '</p><textarea class="code" id="dx-txt" placeholder="' + esc(tt('Hier einfügen ({k}+V)', { k: N.strg() })) + '" aria-label="' + esc(tt('Daten')) + '"></textarea><div class="feld zeile"><input type="checkbox" class="schalter" id="dx-kopf" checked><label for="dx-kopf">' + esc(tt('Erste Zeile enthält Überschriften')) + '</label></div><div class="feld zeile"><input type="checkbox" class="schalter" id="dx-ersetzen" checked><label for="dx-ersetzen">' + esc(tt('Vorhandene Daten ersetzen')) + '</label></div>',
      knoepfe: [[tt('Abbrechen'), null], [tt('Übernehmen'), (dd) => {
        const rows = N.parseTabelle($('#dx-txt', dd).value, tabelle ? '\t' : ''); if (!rows.length) { A.toast(tt('Keine Daten erkannt')); return false; }
        const kopf = $('#dx-kopf', dd).checked, ers = $('#dx-ersetzen', dd).checked;
        if (kopf && rows.length < 2) { A.toast(tt('Unter der Überschrift stehen keine Werte')); return false; }
        let n = 0, weg = [];
        A.commit(() => {
          const Z0 = GS.Buehne, warBsp = !!Z0 && Z0.istBeispiel(g, true);
          const nk = Z0 && ers && kopf ? Z0.nachKopf(g, rows) : { rows, weg: [] }; weg = nk.weg;
          n = N.datenUebernehmen(g, nk.rows, kopf, ers);
          /* Beispieltabelle ganz ersetzt: Ihre Einheit gilt nicht für eigene Zahlen, eine Einheit in der Überschrift schon */
          if (ers && warBsp) { const Z = GS.Buehne, zl = rows.slice(kopf ? 1 : 0), zc = GS.range(GS.max(rows.map((r) => r.length))).filter((i) => zl.some((r) => GS.isNum(r[i])) && zl.every((r) => GS.fehlt(r[i]) || GS.isNum(r[i]))), e = Z.einheitAus(kopf ? rows[0] : null, zl, zc); g.felder = Z.ohneBeispielangaben(g, true).felder; if (e && 'einheit' in g.felder) g.felder.einheit = e; }
        }, { was: 'grafik' });
        A.toast(ttn(n, '1 Zeile übernommen', '{n} Zeilen übernommen') + (weg.length ? '. ' + tt('Nicht enthalten: {l}.', { l: GS.Buehne.kurzliste(weg, 4).replace(/\.$/, '') }) : '') + (N.unlesbar ? '. ' + N.unlesbarText(N.unlesbar) : ''), tt('Rückgängig'), () => A.undo());
      }, true]] });
    void d;
    /* Herkunft merken, solange der Inhalt aus dem Tabellenprogramm stammt; ein geleertes oder ganz überschriebenes Feld beginnt neu */
    const feld = $('#dx-txt');
    feld.addEventListener('paste', (ev) => { if (feld.selectionEnd - feld.selectionStart >= feld.value.length) tabelle = N.ausTabelle(ev); });
    feld.addEventListener('input', () => { if (!feld.value.trim()) tabelle = false; });
  };
  /* Excel-Arbeitsmappe (.xlsx, .xlsm) ohne Fremdbibliothek lesen: ZIP entpacken, XML auswerten.
     Es werden nur Werte gelesen; Formeln, Makros und externe Bezüge bleiben unberücksichtigt.
     Zahlen kommen mit dem Dezimalzeichen der Grafiksprache zurück, Datumswerte als TT.MM.JJJJ (Deutsch) oder JJJJ-MM-TT. */
  N.xlsxLesen = async (buf) => {
    if (!window.JSZip) throw new Error(tt('Entpacker nicht verfügbar'));
    const zip = await JSZip.loadAsync(buf), xml = async (p) => { const f = zip.file(p); return f ? new DOMParser().parseFromString(await f.async('string'), 'application/xml') : null; };
    const alle = (d, n) => (d ? Array.from(d.getElementsByTagNameNS('*', n)) : []);
    const wb = await xml('xl/workbook.xml'); if (!wb) throw new Error(tt('Keine Excel-Arbeitsmappe'));
    const rels = await xml('xl/_rels/workbook.xml.rels'), ziel = {}; alle(rels, 'Relationship').forEach((r) => { ziel[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const ss = await xml('xl/sharedStrings.xml'), strs = alle(ss, 'si').map((si) => alle(si, 't').map((t) => t.textContent).join(''));
    const st = await xml('xl/styles.xml'), fmts = {}; alle(st, 'numFmt').forEach((n) => { fmts[n.getAttribute('numFmtId')] = n.getAttribute('formatCode') || ''; });
    const xfs = st ? alle(alle(st, 'cellXfs')[0], 'xf').map((x) => +x.getAttribute('numFmtId') || 0) : [];
    const istDatum = (s) => { const id = xfs[+s || 0] || 0; if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47)) return true; const c = (fmts[id] || '').replace(/"[^"]*"|\[[^\]]*\]/g, ''); return /[dyh]|m{3,}/i.test(c) && !/^[#0.,%\s]+$/.test(c); };
    const en = GS.inhalt === 'en';
    const datum = (n) => { const d = new Date(Math.round((n - 25569) * 86400000)); const p = (v) => String(v).padStart(2, '0'); return en ? d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) : p(d.getUTCDate()) + '.' + p(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); };
    /* 15 geltende Stellen wie in Excel; Prozentwerte so, wie die Zelle sie zeigt (0,125 mit Prozentformat ist 12,5 %) */
    const zahl = (n) => { const s = String(+n.toPrecision(15)); return en ? s : s.replace('.', ','); };
    const muster = (s) => { const id = xfs[+s || 0] || 0; return id === 9 || id === 10 ? '0%' : (fmts[id] || '').replace(/"[^"]*"|\\./g, ''); };
    const uhr = (n) => { const m = Math.round((n % 1) * 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
    const spalte = (ref) => { const m = /^([A-Z]+)/.exec(ref || ''); if (!m) return -1; let n = 0; for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
    const blaetter = [];
    for (const sh of alle(wb, 'sheet')) {
      const rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sh.getAttribute('r:id');
      let pfad = ziel[rid] || ''; pfad = pfad.replace(/^\//, ''); if (!/^xl\//.test(pfad)) pfad = 'xl/' + pfad;
      const doc = await xml(pfad); if (!doc) continue;
      const zeilen = [];
      alle(doc, 'row').forEach((row) => {
        const z = []; let auto = 0;
        alle(row, 'c').forEach((c) => {
          let i = spalte(c.getAttribute('r')); if (i < 0) i = auto; auto = i + 1;
          const t = c.getAttribute('t'), v = alle(c, 'v')[0], val = v ? v.textContent : '';
          let out = '';
          if (t === 's') out = strs[+val] || ''; else if (t === 'inlineStr') out = alle(c, 't').map((x) => x.textContent).join(''); else if (t === 'b') out = val === '1' ? GS.tg('wahr') : GS.tg('falsch'); else if (t === 'str' || t === 'e') out = val;
          else if (val !== '') { const n = +val; const f = c.getAttribute('s'); out = !isFinite(n) ? '' : istDatum(f) ? (n >= 0 && n < 1 ? uhr(n) : datum(n)) : /%/.test(muster(f)) ? zahl(n * 100) + (en ? '%' : ' %') : zahl(n); }
          while (z.length < i) z.push(''); z[i] = out;
        });
        if (z.some((x) => String(x).trim() !== '')) zeilen.push(z);
      });
      blaetter.push({ name: sh.getAttribute('name') || tt('Blatt'), zeilen });
    }
    if (!blaetter.length) throw new Error(tt('Die Arbeitsmappe enthält keine lesbaren Blätter'));
    return blaetter;
  };
  N.alsTabText = (zeilen) => zeilen.map((z) => z.map((v) => String(v == null ? '' : v).replace(/[\t\n\r]+/g, ' ')).join('\t')).join('\n');
  N.csvImport = (g) => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xlsm,.csv,text/csv,.txt,.tsv';
    const vorfuellen = (txt, hinweis) => { N.datenDialog(g); setTimeout(() => { const ta = $('#dx-txt'); if (ta) ta.value = txt; if (hinweis) A.toast(hinweis); }, 50); };
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      if (/\.xls[xm]$/i.test(f.name)) {
        try {
          const bl = await N.xlsxLesen(await f.arrayBuffer());
          if (bl.length === 1) { if (!bl[0].zeilen.length) return A.toast(tt('Das Blatt „{b}“ ist leer.', { b: bl[0].name })); return vorfuellen(N.alsTabText(bl[0].zeilen), ttn(bl[0].zeilen.length, 'Blatt „{b}“ gelesen: 1 Zeile', 'Blatt „{b}“ gelesen: {n} Zeilen', { b: bl[0].name })); }
          const box = document.createElement('div');
          box.innerHTML = '<p>' + esc(tt('Die Arbeitsmappe enthält {n} Blätter. Welches soll übernommen werden?', { n: bl.length })) + '</p><div class="feld"><label for="xl-blatt">' + esc(tt('Blatt')) + '</label><select id="xl-blatt">' + bl.map((b, i) => '<option value="' + i + '">' + esc(ttn(b.zeilen.length, '{b} (1 Zeile)', '{b} ({n} Zeilen)', { b: b.name })) + '</option>').join('') + '</select></div>';
          A.dialog({ titel: tt('Excel-Blatt wählen'), inhalt: box, schmal: true, knoepfe: [[tt('Abbrechen'), null], [tt('Weiter'), () => { const b = bl[+$('#xl-blatt', box).value]; if (!b.zeilen.length) { A.toast(tt('Das Blatt „{b}“ ist leer.', { b: b.name })); return false; } setTimeout(() => vorfuellen(N.alsTabText(b.zeilen), tt('Blatt „{b}“ gelesen', { b: b.name })), 0); }, true]] });
        } catch (e) { A.toast(tt('Excel-Datei nicht lesbar: {f}', { f: e.message })); }
        return;
      }
      if (/\.xls$/i.test(f.name)) return A.toast(tt('Das alte Excel-Format (.xls) lässt sich nicht lesen. Speichern Sie die Datei in Excel als .xlsx oder .csv.'));
      const r = new FileReader(); r.onload = () => vorfuellen(N.textAusBytes(r.result)); r.onerror = () => A.toast(tt('Datei nicht lesbar: {f}', { f: f.name })); r.readAsArrayBuffer(f);
    };
    inp.click();
  };

  /* ---------------------------------------------------------------- Szene */
  N.szeneUebernehmen = (g) => {
    const ta = $('#szene-json'); let o;
    try { o = JSON.parse(ta.value); } catch (e) { try { o = GS.CP ? GS.CP.parse(ta.value) : null; } catch (e2) { o = null; } if (!o) return A.toast(tt('Kein gültiges JSON: {f}', { f: e.message })); }
    let r; try { r = GS.SZENE.pruefen(o.szene || o); } catch (e) { return A.toast(e.message); }
    A.commit(() => { g.szene = o.szene || o; }, { sofort: true });
    A.toast(r.issues.length ? ttn(r.issues.length, 'Szene übernommen: 1 Hinweis', 'Szene übernommen: {n} Hinweise') : tt('Szene übernommen'));
  };
  N.szeneHilfe = () => {
    const S = GS.SZENE;
    A.dialog({ titel: tt('Bausteine der Szenensprache'), breit: true, inhalt: '<p>' + esc(tt('Eine Szene beschreibt eine neue Grafik aus Bausteinen. Es wird nie Programmcode ausgeführt; unbekannte Angaben werden verworfen.')) + '</p>' +
      '<h3>' + esc(tt('Anordnung (layout.art)')) + '</h3><table class="daten"><tbody>' + Object.entries(S.LAYOUTS).map((x) => '<tr><td style="padding:6px 8px"><b>' + x[0] + '</b></td><td style="padding:6px 8px">' + esc(tt(x[1])) + '</td></tr>').join('') + '</tbody></table>' +
      '<h3>' + esc(tt('Bausteine (elemente[].typ)')) + '</h3><table class="daten"><tbody>' + Object.entries(S.TYPEN).map((x) => '<tr><td style="padding:6px 8px"><b>' + x[0] + '</b></td><td style="padding:6px 8px">' + esc(tt(x[1])) + '</td></tr>').join('') + '</tbody></table>' +
      '<h3>' + esc(tt('Weitere Angaben')) + '</h3><p>' + esc(tt('id, text, untertext, symbol (Begriff wie „cloud“), farbe (Farbrolle wie primary, accent, reihe1), art (fokus, extern, kritisch, grenze, bereich), groesse (titel, text, label, klein, zahl), x, y, b, h (Prozent), spalte, zeile, breite, hoehe (Raster), von, nach (Kanten), enthaelt (Container), animation ({e}).', { e: S.EFFEKTE.join(', ') })) + '</p>' +
      '<h3>' + esc(tt('Schritte')) + '</h3><p>' + esc(tt('schritte: [{ titel, text, zeige: [ids], verberge: [ids], hebe: [ids], animation, kamera: id oder "voll", bewege: [{ id, x, y }] }]')) + '</p>' });
  };

  /* ---------------------------------------------------------------- Symbolauswahl */
  /* Begriffe mit Anzeigenamen der Edition (übersetzt); Symbolsätze mit Namen aus den Metadaten,
     auf Englisch aus dem Schlüssel abgeleitet, weil Metadaten einer Edition deutsch sein können. Gesucht wird in Schlüssel, Namen und Schlagworten. */
  N.symbolListe = (quelle) => {
    const begr = (GS.EDITION.symbole && GS.EDITION.symbole.begriffe) || {}, en = GS.sprache !== 'de';
    if (quelle === 'begriffe') return GS.BEGRIFFE.map((b) => { const de = begr[b] || b, name = tt(de); return { ref: b, name, such: (b + ' ' + name + ' ' + de).toLowerCase() }; });
    const sv = GS.icons[quelle] || { svg: {}, meta: {} };
    return Object.keys(sv.svg || {}).map((k) => { const m = (sv.meta || {})[k] || [], lesbar = String(k).replace(/[-_]+/g, ' ').trim(), name = en ? lesbar : (m[0] || k); return { ref: quelle + ':' + k, name, such: (k + ' ' + lesbar + ' ' + (m[0] || '') + ' ' + (m[1] || '')).toLowerCase() }; });
  };
  N.symbolWahl = (cur, cb) => {
    const T = A.T(), box = document.createElement('div'), MAX = 400;
    let such = '', quelle = 'begriffe';
    const render = () => {
      const saetze = GS.SATZ_ORDER.filter((id) => GS.SATZ[id].auswahl && Object.keys((GS.icons[id] || {}).svg || {}).length);
      let list = N.symbolListe(quelle);
      const ws = such.split(/\s+/).filter(Boolean);
      if (ws.length) list = list.filter((x) => ws.every((w) => x.such.indexOf(w) >= 0));
      const knoepfe = list.slice(0, MAX).map((x) => { const p = GS.iconParts(x.ref, T); return p ? '<button type="button" data-ref="' + esc(x.ref) + '"' + (x.ref === cur ? ' class="aktiv" aria-pressed="true"' : '') + ' title="' + esc(x.name) + '"><svg viewBox="' + p.vb + '"' + p.rootAttr + ' aria-hidden="true">' + p.inner + '</svg><span>' + esc(x.name.length > 26 ? x.name.slice(0, 24) + '…' : x.name) + '</span></button>' : ''; }).join('');
      box.innerHTML = '<div class="galerie-reiter"><button type="button" class="btn klein' + (quelle === 'begriffe' ? ' an' : '') + '" data-q="begriffe">' + esc(tt('Begriffe (alle Gestaltungen)')) + '</button>' + saetze.map((id) => '<button type="button" class="btn klein' + (quelle === id ? ' an' : '') + '" data-q="' + esc(id) + '">' + esc(tt(GS.SATZ[id].name || id)) + ' (' + Object.keys(GS.icons[id].svg).length + ')</button>').join('') + '<input class="ein" style="max-width:260px;margin-left:auto" placeholder="' + esc(tt('Suchen')) + '" aria-label="' + esc(tt('Symbole suchen')) + '" value="' + esc(such) + '"><button type="button" class="btn klein" data-q="keins">' + esc(tt('Kein Symbol')) + '</button></div>' +
        '<div class="symbole">' + knoepfe + '</div>' +
        (!list.length ? '<p class="leer">' + esc(such ? tt('Kein Symbol passt zur Suche.') : tt('Dieser Satz enthält keine Symbole.')) + '</p>' : list.length > MAX ? '<p class="leer">' + esc(tt('{a} von {b} Symbolen gezeigt. Grenzen Sie die Suche ein.', { a: MAX, b: list.length })) + '</p>' : '');
      $$('[data-q]', box).forEach((b) => (b.onclick = () => { if (b.getAttribute('data-q') === 'keins') { d.zu(); cb(''); return; } quelle = b.getAttribute('data-q'); render(); }));
      const inp = $('input.ein', box); inp.oninput = () => { such = inp.value.toLowerCase().trim(); const pos = inp.selectionStart; render(); const n = $('input.ein', box); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* ohne Auswahl */ } };
      inp.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); const b = $('[data-ref]', box); if (b) b.click(); } };
      $$('[data-ref]', box).forEach((b) => (b.onclick = () => { d.zu(); cb(b.getAttribute('data-ref')); }));
    };
    const d = A.dialog({ titel: tt('Symbol wählen'), inhalt: box, breit: true, knoepfe: [[tt('Abbrechen'), null]] });
    render();
  };
})();
