/* vizfoo · Arbeiten auf der Bühne: Inhalte direkt in der Grafik ändern.
   1 Texte und Zahlen an Ort und Stelle tippen, die Grafik bricht live um; Tab springt weiter
   2 Werte ziehen, Reihenfolge ziehen, Zeile über das Plus anfügen (Säulen und Balken)
   3 Leiste am ausgewählten Element
   4 Einfügen aus der Zwischenablage oder Datei mit Vorschau
   5 Dieselben Inhalte in anderer Form
   6 Beispielinhalte der Vorlage als offene Stellen führen
   7 Textbudget beim Tippen und Titelvorschlag aus den Daten
   8 Datenblatt an der Bühne, mit der Grafik verknüpft
   9 Befehlszeile (Strg+K, auf dem Mac ⌘K)
   Das Modul hängt sich an GS.App an und ändert kein Datenformat.
   Texte der Oberfläche über GS.t beim Zeichnen; Texte, die in die Grafik wandern (Titelvorschläge, Spaltennamen), über GS.tg.
   Zahlen im Editor folgen der Sprache der Grafiken. Eine Bearbeitung an Ort und Stelle ist ein Rückgängig-Schritt,
   Abbrechen (Esc) hinterlässt keinen. */
'use strict';

(() => {
  const A = GS.App, esc = GS.esc, I = (n) => GS.ikon(n) || '';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const NS = 'http://www.w3.org/2000/svg';
  const Z = GS.Buehne = { an: { blatt: false, formen: false }, ohneMarken: {}, ZIEHBAR: { saeulen: 1, balken: 1 } };
  const darf = () => !!(A.player && A.p && A.darfBearbeiten() && A.stufeVoll() && !$('.praes'));
  const items = () => (A.player && A.player.fr ? A.player.fr.items.filter((x) => !x.s || x.s.op == null || x.s.op > 0.05).map((x) => x.e) : []);
  const zelle = (bind) => { const m = /^daten\.(\d+)\.(\d+)$/.exec(bind || ''); return m ? { r: +m[1], c: +m[2] } : null; };
  const istZahl = (g, bind) => { const z = zelle(bind); if (z) return ((g.daten && g.daten.spalten[z.c]) || {}).typ === 'zahl'; return typeof A.bindLesen(g, bind) === 'number'; };
  /* Szenenpunkt in Pixel relativ zur Zeichenfläche; dritter Wert ist der Maßstab */
  const px = (x, y) => { const m = A.player.ansicht.svg.getScreenCTM(), f = A.player.flaeche.getBoundingClientRect(); return m ? [m.a * x + m.e - f.left, m.d * y + m.f - f.top, m.a] : [0, 0, 1]; };
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const svgEl = (tag, attr) => { const n = document.createElementNS(NS, tag); Object.entries(attr).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const katSpalte = (g) => (g.daten ? g.daten.spalten.findIndex((s) => s.typ === 'text') : -1);
  const tt = (s, p) => GS.t(s, p), ttn = (n, a, b, p) => GS.tn(n, a, b, p);
  const tk = (s, p) => GS.tm('#inspektor', s, p), tkn = (n, a, b, p) => tk(n === 1 ? a : b, Object.assign({ n: GS.fmt(n, 0) }, p || {}));
  const mname = (k) => (GS.MODULE[k] ? GS.tm(k, GS.MODULE[k].name) : String(k || ''));
  const zt = (v) => (GS.Inspektor && GS.Inspektor.zahlText ? GS.Inspektor.zahlText(v) : String(v == null ? '' : v));
  /* Tastenkürzel: ⌘ auf dem Mac, sonst Strg (Ctrl); gemeinsamer Helfer im Inspektor */
  const strg = () => (GS.Inspektor && GS.Inspektor.strg ? GS.Inspektor.strg() : (/Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘' : tt('Strg')));

  /* ================================================================ Bindung eines Elements finden */
  Z.bindVon = (e) => {
    if (!e) return null;
    if (e.bind) return e.bind;
    const g = A.g();
    if (e.extra) { const x = g.extras.find((q) => q.id === e.extra); return x && ['text', 'hinweisfeld'].includes(x.typ) ? 'extras.' + x.id + '.text' : null; }
    const its = items();
    const kind = its.filter((x) => x.bind && x.id.indexOf(e.id + ':') === 0); if (kind.length) return (kind.find((x) => x.t === 'text') || kind[0]).bind;
    if (e.kat != null && e.t === 'text') { const s = its.find((x) => x.bind && x.kat === e.kat && x.grp === e.grp && zelle(x.bind) && istZahl(g, x.bind)); if (s) return s.bind; }
    return null;
  };
  /* Element, an dem der Editor für eine Bindung sitzt: der Text selbst, sonst die Wertbeschriftung der Säule */
  Z.ankerEl = (bind) => {
    const its = items();
    const t = its.find((x) => x.t === 'text' && x.bind === bind); if (t) return t;
    if (/^extras\./.test(bind || '')) { const id = bind.split('.')[1]; return its.find((x) => x.extra === id && x.t === 'text') || its.find((x) => x.extra === id) || null; }
    const b = its.find((x) => x.bind === bind); if (!b) return null;
    return (b.kat != null && its.find((x) => x.t === 'text' && x.zahl && x.kat === b.kat && x.grp === b.grp)) || b;
  };
  Z.reihenfolge = () => {
    const g = A.g(), seen = new Set(), out = [];
    items().forEach((e) => {
      const b = e.t === 'text' ? Z.bindVon(e) : (e.bind && zelle(e.bind) && istZahl(g, e.bind) ? e.bind : null);
      if (!b || seen.has(b)) return; seen.add(b);
      const bb = GS.bboxEl(Z.ankerEl(b) || e), z = zelle(b), oben = A.player.sz && bb.y + bb.h / 2 < A.player.sz.inhalt.y;
      out.push({ b, z, y: bb.y + bb.h / 2, x: bb.x, rang: oben ? 0 : z ? 1 : 2 });
    });
    /* Kopf der Grafik, dann die Tabelle zeilenweise, dann alles Übrige in Leserichtung */
    out.sort((p, q) => p.rang - q.rang || (p.z && q.z ? p.z.r - q.z.r || p.z.c - q.z.c : Math.abs(p.y - q.y) > 24 ? p.y - q.y : p.x - q.x));
    return out.map((x) => x.b);
  };
  Z.nachbar = (bind, d) => { const r = Z.reihenfolge(), i = r.indexOf(bind); return r.length ? r[(i + d + r.length) % r.length] : null; };

  /* ================================================================ 1 und 7: Editor an Ort und Stelle */
  Z.editor = (bind, o) => {
    o = o || {}; Z.editorZu(true);
    const g = A.g(); if (!g || !darf()) return false;
    /* während die Animation läuft: zuerst an das Ende des Schritts, damit das Feld am fertigen Element sitzt */
    if (A.player.playing) A.player.zuSchritt(A.player.k, false);
    const anker = Z.ankerEl(bind); if (!anker) return false;
    const zahl = istZahl(g, bind), alt = A.bindLesen(g, bind);
    const ed = el(zahl ? 'input' : 'textarea', 'bz-ed' + (zahl ? ' zahl' : '')); ed.setAttribute('aria-label', zahl ? tt('Wert bearbeiten') : tt('Text bearbeiten')); ed.spellcheck = false;
    if (zahl) { ed.type = 'text'; ed.inputMode = 'decimal'; } else ed.rows = 1;
    ed.value = zahl ? (alt === '' || alt == null ? '' : zt(alt)) : String(alt == null ? '' : alt);
    const bud = el('div', 'bz-budget'); bud.addEventListener('pointerdown', (ev) => ev.preventDefault());
    A.player.flaeche.appendChild(ed); A.player.flaeche.appendChild(bud);
    const sitzung = Z._sitzung = (Z._sitzung || 0) + 1;
    const E = Z.ed = { bind, ed, bud, zahl, alt, gid: g.id, gruppe: 'bz:' + sitzung + ':' + bind, top: A.undoS[A.undoS.length - 1] || null, leer: !A.undoS.length, dirty: !!A.dirty };
    A.sel = null; A.auswahlZeichnen(); A.player.tipVerbergen();
    const schreibe = () => {
      const v = ed.value;
      /* ungültige Zahl nicht als 0 schreiben, sondern markieren */
      E.ungueltig = zahl && v.trim() !== '' && !GS.isNum(v);
      if (E.ungueltig) { ed.setAttribute('aria-invalid', 'true'); E.bud._h = ''; Z.budget(Z.ankerEl(bind) || anker); return; }
      ed.removeAttribute('aria-invalid');
      A.commit(() => A.bindSchreiben(g, bind, zahl && v.trim() === '' ? '' : v), { gruppe: E.gruppe, was: 'keine' }); Z.live();
    };
    /* Eingabe mit Eingabehilfe (IME): erst nach Abschluss der Zeichenfolge schreiben */
    ed.addEventListener('input', (ev) => { if (!ev.isComposing) schreibe(); });
    ed.addEventListener('compositionend', () => schreibe());
    ed.addEventListener('keydown', (k) => {
      if (k.isComposing || k.keyCode === 229) return;
      if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); Z.editorZu(false); }
      else if (k.key === 'Enter' && !k.shiftKey) { k.preventDefault(); Z.editorZu(true); }
      else if (k.key === 'Tab') { k.preventDefault(); const nb = Z.nachbar(bind, k.shiftKey ? -1 : 1); Z.editorZu(true); if (nb && nb !== bind) Z.editor(nb); }
    });
    ed.addEventListener('blur', () => setTimeout(() => { if (Z.ed === E && document.activeElement !== ed) Z.editorZu(true); }, 0));
    Z.edPlatz(); ed.focus();
    if (o.zeichen != null) { ed.value = o.zeichen; schreibe(); } else ed.select();
    return true;
  };
  Z.editorZu = (ok) => {
    const E = Z.ed; if (!E) return; Z.ed = null; E.ed.remove(); E.bud.remove();
    const g = A.p.grafiken.find((x) => x.id === E.gid); if (!g) return;
    const gleich = (a, b) => String(a == null ? '' : a) === String(b == null ? '' : b);
    /* Einträge dieser Sitzung im Rückgängig-Stapel (nach dem obersten Eintrag beim Öffnen) */
    const i0 = E.top ? A.undoS.indexOf(E.top) : -1, ab = E.top ? (i0 < 0 ? A.undoS.length : i0 + 1) : (E.leer ? 0 : A.undoS.length);
    const rest = A.undoS.slice(ab), unser = rest.filter((u) => u && u.gruppe === E.gruppe);
    if (!ok) {
      if (!gleich(A.bindLesen(g, E.bind), E.alt)) A.bindSchreiben(g, E.bind, E.alt == null ? '' : E.alt);
      if (unser.length) { A.undoS.length = ab; rest.forEach((u) => { if (!unser.includes(u)) A.undoS.push(u); }); if (rest.length === unser.length) A.setDirty(E.dirty); }
    } else if (unser.length > 1) { A.undoS.length = ab; rest.forEach((u) => { if (!unser.includes(u) || u === unser[0]) A.undoS.push(u); }); }
    if (g.id === A.cur) A.aktualisieren('grafik', { sofort: true });
  };
  /* Grafik während des Tippens neu aufbauen, ohne Übergang; Aufrufe laufen nacheinander */
  Z.live = async () => {
    if (Z._l) { Z._n = true; return; }
    Z._l = true;
    try { do { Z._n = false; await A.player.laden(A.g(), { morph: false }); } while (Z._n); } finally { Z._l = false; }
    Z.edPlatz(); Z.blattWerte(); Z.inspektorWert();
  };
  /* Feld rechts in den Eigenschaften mitführen, ohne den Inspektor neu aufzubauen */
  Z.inspektorWert = () => {
    const E = Z.ed, box = $('.inspektor'); if (!E || !box) return;
    const z = zelle(E.bind), v = A.bindLesen(A.g(), E.bind), t = zt(v);
    const n = z ? $('[data-act-input="zelle"][data-r="' + z.r + '"][data-c="' + z.c + '"]', box) : $('[data-pfad="' + E.bind + '"], [data-bind="' + E.bind + '"]', box);
    if (n && 'value' in n && n.value !== t) n.value = t;
  };
  Z.edPlatz = () => {
    const E = Z.ed; if (!E) return;
    const e = Z.ankerEl(E.bind), T = A.T(); if (!e) return;
    const node = $('[data-id="' + CSS.escape(e.id) + '"]', A.player.ansicht.layer), f = A.player.flaeche.getBoundingClientRect(), r = node ? node.getBoundingClientRect() : null;
    const s = px(0, 0)[2], txt = e.t === 'text', fs = Math.max(11, (txt ? e.size : 22) * s);
    let bw, li, ob, h;
    if (txt && r && r.width > 0) {
      bw = E.zahl ? Math.max(84, r.width + 28) : Math.max(e.w ? e.w * s : r.width, 60);
      li = e.align === 'center' || E.zahl ? r.left + r.width / 2 - bw / 2 : e.align === 'right' ? r.right - bw : r.left; ob = r.top; h = r.height;
    } else {
      const b = GS.bboxEl(e), p = px(b.x, b.y);
      bw = E.zahl ? 84 : Math.max(60, (e.w || b.w) * s); li = f.left + (E.zahl ? p[0] + b.w * s / 2 - bw / 2 : p[0]); ob = f.top + p[1] - (txt ? 0 : fs * 1.7); h = fs * 1.25;
    }
    const farbe = txt && e.color && GS.kontrast(T.c.bg, e.color) >= 3 ? e.color : T.c.text;
    Object.assign(E.ed.style, { left: (li - f.left - 5) + 'px', top: (ob - f.top - 3) + 'px', width: (bw + 10) + 'px', fontSize: fs + 'px', fontWeight: txt && e.weight >= 600 ? 700 : 400, lineHeight: String((txt && e.lh) || 1.2), color: farbe, background: T.c.bg, textAlign: E.zahl || e.align === 'center' ? 'center' : e.align === 'right' ? 'right' : 'left', fontFamily: T.font.css });
    if (!E.zahl) { E.ed.style.height = 'auto'; E.ed.style.height = Math.max(h + 6, E.ed.scrollHeight + 2) + 'px'; }
    Z.budget(e);
    const er = E.ed.getBoundingClientRect();
    Object.assign(E.bud.style, { left: Math.max(0, er.left - f.left) + 'px', top: (er.bottom - f.top + 6) + 'px' });
  };
  Z.budget = (e) => {
    const E = Z.ed, g = A.g(); if (!E) return;
    let h = '';
    if (E.zahl) h = (E.ungueltig ? '<span class="bz-pill rot"><i></i>' + esc(tt('Keine gültige Zahl')) + '</span>' : '') + '<span class="bz-pill">' + esc(tt('Enter übernimmt · Tab zum nächsten Wert · Esc verwirft')) + '</span>';
    else {
      const v = String(A.bindLesen(g, E.bind) || ''), txt = e.t === 'text';
      const zu = !txt ? 'ok' : e.overflow ? 'rot' : (typeof e.size0 === 'number' && e.size < e.size0 - 0.5) ? 'gelb' : 'ok';
      const st = zu === 'rot' ? tt('passt nicht ins Feld: kürzen') : zu === 'gelb' ? tt('passt, Schrift wird auf {p} % verkleinert', { p: Math.round(e.size / e.size0 * 100) }) : tk('passt');
      h = '<span class="bz-pill ' + zu + '"><i></i>' + esc(st + ' · ' + ttn(v.length, '1 Zeichen', '{n} Zeichen') + (txt && e.lines ? ', ' + tkn(e.lines.length, '1 Zeile', '{n} Zeilen') : '')) + '</span>';
      if (E.bind === 'titel') {
        if (v.trim().split(/\s+/).filter(Boolean).length < 5) h += '<span class="bz-pill gelb"><i></i>' + esc(tt('Kernaussage als ganzen Satz formulieren')) + '</span>';
        Z.titelVorschlaege(g).filter((t) => t !== v).slice(0, 2).forEach((t) => { h += '<button type="button" class="bz-vorschlag" data-t="' + esc(t) + '"><b>' + esc(tt('Vorschlag aus den Daten')) + '</b>' + esc(t) + '</button>'; });
      }
    }
    if (E.bud._h === h) return;
    E.bud._h = h; E.bud.innerHTML = h;
    $$('.bz-vorschlag', E.bud).forEach((b) => (b.onclick = () => { E.ed.value = b.getAttribute('data-t'); E.ed.dispatchEvent(new Event('input')); E.ed.focus(); }));
  };

  /* ================================================================ 7: Titelvorschlag aus den Daten */
  Z.MONATE = ['jan(?:uar|uary)?', 'feb(?:ruar|ruary)?', 'm(?:ä|ae|a)?r(?:z|ch)?', 'apr(?:il)?', 'ma[iy]', 'jun[ie]?', 'jul[iy]?', 'aug(?:ust)?', 'sept?(?:ember)?', 'o[kc]t(?:ober)?', 'nov(?:ember)?', 'de[zc](?:ember)?'];
  Z.MONAT = '(?:' + Z.MONATE.join('|') + ')\\.?';
  Z.istZeit = (() => { const r = new RegExp("^(?:Q[1-4]\\b|H[12]\\b|(?:KW|W) ?\\d+|(?:19|20)\\d{2}\\b|" + Z.MONAT + "(?:$|[\\s/'’-]+\\d{2,4}\\b)|\\d{1,2}\\.\\d{1,2}\\.|\\d{1,2}/\\d{1,2}/|(?:0?[1-9]|1[0-2])[./](?:19|20)\\d{2}$|(?:Monat|Month|Quartal|Quarter|Woche|Week|Tag|Day|Jahr|Year|Periode|Period) ?\\d{1,3}$)", 'i'); /* „2024, Nord“ ist eine zusammengesetzte Zeile, kein Zeitpunkt */ return (l) => { const s = String(l).trim(); return r.test(s) && !/, (?!(?:19|20)\d{2}$)/.test(s); }; })();
  Z.zeitlich = (ls) => ls.length > 1 && ls.filter(Z.istZeit).length >= ls.length * 0.6;
  /* Zeitangabe zum Vergleichen: j Jahr oder null, n Nummer im Jahr, m Zahl der Abschnitte im Jahr; null, wenn nicht lesbar. Zusätze wie „(Prognose)“ zählen nicht */
  Z.zeitTeil = (l) => {
    const s = String(l).replace(/\s*\([^)]*\)\s*$|[*†]+$/g, '').trim(), jahr = (x) => (x == null ? null : x.length === 2 ? 2000 + +x : +x), J = '((?:19|20)\\d{2}|\\d{2})', tr = "[\\s/'’.-]*"; let m;
    if ((m = /^(.*\d)[ T]+(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(s))) { const d = Z.zeitTeil(m[1]); return d && Object.assign(d, { n: d.n + (+m[2] + m[3] / 60) / 24 }); }
    if ((m = /^(monat|month|quartal|quarter|tag|day|jahr|year|periode|period) ?(\d{1,3})$/i.exec(s))) return { j: null, n: m[2] - 1, m: /^mo/i.test(m[1]) ? 12 : /^q/i.test(m[1]) ? 4 : 1000 };
    if ((m = /^((?:19|20)\d{2})[ep]?$/i.exec(s))) return { j: +m[1], n: 0, m: 1 };
    for (const [z, a] of [['Q', 4], ['H', 2], ['KW|W|Woche|Week', 53]]) { if ((m = new RegExp('^(?:' + z + ')\\s?(\\d{1,2})(?:' + tr + J + ')?$', 'i').exec(s))) return { j: jahr(m[2]), n: m[1] - 1, m: a }; if ((m = new RegExp('^((?:19|20)\\d{2})[\\s/-]*(?:' + z + ')\\s?(\\d{1,2})$', 'i').exec(s))) return { j: +m[1], n: m[2] - 1, m: a }; }
    if ((m = new RegExp('^(' + Z.MONAT + ')(?:' + tr + J + ')?$', 'i').exec(s))) return { j: jahr(m[2]), n: Z.MONATE.findIndex((q) => new RegExp('^' + q + '\\.?$', 'i').test(m[1])), m: 12 };
    if ((m = /^((?:19|20)\d{2})-(\d{1,2})(?:-(\d{1,2}))?/.exec(s))) return { j: +m[1], n: (m[2] - 1) * 31 + (m[3] || 1) - 1, m: 372 };
    if ((m = /^(\d{1,2})[./]((?:19|20)\d{2})$/.exec(s))) return { j: +m[2], n: (m[1] - 1) * 31, m: 372 };
    if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?$/.exec(s))) return { j: jahr(m[3]), n: (m[2] - 1) * 31 + +m[1] - 1, m: 372 };
    if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})$/.exec(s))) { const us = +m[2] > 12 || (+m[1] <= 12 && GS.inhalt === 'en'); return { j: jahr(m[3]), n: ((us ? m[1] : m[2]) - 1) * 31 + +(us ? m[2] : m[1]) - 1, m: 372 }; }
    return null;
  };
  /* Reihenfolge der Zeilen vom ältesten zum jüngsten Zeitpunkt. Ohne Jahr (Okt, Nov, Dez, Jan) gilt die Folge der Tabelle, außer sie läuft
     Schritt für Schritt rückwärts; nicht lesbare Angaben bleiben, wo sie sind */
  Z.zeitfolge = (ls) => {
    const p = ls.map(Z.zeitTeil), ix = GS.range(ls.length); if (p.some((x) => !x)) return ix;
    if (p.every((x) => x.j != null)) { const w = p.map((x) => x.j + x.n / x.m); return ix.sort((a, b) => w[a] - w[b] || a - b); }
    return ls.length > 1 && p.every((x, i) => x.j == null && x.m === p[0].m && (!i || (p[i - 1].n - x.n + x.m) % x.m === 1)) ? ix.reverse() : ix;
  };
  /* Monat, Quartal oder Woche mit dem Jahr aus einer zweiten Spalte: „Jan 2025“, „01.2025“, „Q1 2025“, „KW 5 2025“; sonst null */
  Z.zeitMit = (v, kopf, jahr) => {
    const s = String(v).trim(), p = Z.zeitTeil(s), k = String(kopf || '').trim(); if (p && p.j == null && [2, 4, 12, 53].includes(p.m)) return s + ' ' + jahr; if (!/^\d{1,2}$/.test(s)) return null;
    return /^(?:monat|month)$/i.test(k) && s >= 1 && s <= 12 ? s.padStart(2, '0') + '.' + jahr : /^(?:quartal|quarter)$/i.test(k) && s >= 1 && s <= 4 ? 'Q' + +s + ' ' + jahr : /^(?:kw|kalenderwoche|woche|(?:calendar )?week)$/i.test(k) && s >= 1 && s <= 53 ? (GS.inhalt === 'en' ? 'W' : 'KW ') + +s + ' ' + jahr : null;
  };
  /* Größere Zeitabschnitte zwischen kleineren, etwa Q1 zwischen Monaten oder 2025 neben Q1 bis Q4: Zusammenfassungen, keine weiteren Zeitpunkte */
  Z.grob = (ls) => { const p = ls.map(Z.zeitTeil), fein = GS.max([0].concat(p.map((x) => (x ? x.m : 0)))), nf = p.filter((x) => x && x.m === fein).length, g = p.map((x) => !!x && x.m < fein && x.m <= 4); return fein >= 4 && fein <= 372 && nf > g.filter(Boolean).length ? g : ls.map(() => false); };
  Z.titelVorschlaege = (g) => {
    const tab = Z.tabelleAus(g); if (!tab || tab.zeilen.length < 2 || !tab.reihen.length) return [];
    /* bloße Zeilennummern (keine Beschriftung in der Tabelle) ergeben keinen Satz; Jahreszahlen sind Angaben, keine Größen */
    if (tab.katLabel === GS.tg('Kategorie') && tab.zeilen.every((z, i) => String(z[0]) === String(i + 1))) return [];
    const jahr = (j) => ((l) => (Z.JAHRWORT.test(l) || /^(?:beginn|start|ende|zeitpunkt|volle wirkung)/i.test(l)) && !Z.KEINJAHR.test(l))(String(tab.reihen[j].label)) && tab.zeilen.every((z) => z[j + 1] === '' || /^(?:19|20|21)\d{2}$/.test(String(z[j + 1]))), werte = GS.range(tab.reihen.length).filter((j) => !jahr(j)), v0 = werte[0]; if (v0 === undefined) return [];
    const out = [], ein = String((g.felder || {}).einheit || ''), name = (l) => { const k = Z.kopfEinheit(l); return k && k.einheit === ein ? k.name : l; };
    const fz = (v) => GS.mitEinheit(GS.fmt(v, GS.decFor([v])), ein);
    /* „Monat 1“ statt „1“, wenn die Spalte „Monat“ heißt; Summen und andere Zeilen zwischen Zeitpunkten zählen im Verlauf nicht mit */
    const nummern = Z.ZEITGANZ.test(tab.katLabel) && tab.zeilen.every((z) => /^\d{1,3}$/.test(String(z[0]).trim())), alle = nummern ? tab.zeilen.map((z) => [tab.katLabel + ' ' + z[0]].concat(z.slice(1))) : tab.zeilen;
    if (nummern || Z.zeitlich(alle.map((z) => z[0]))) {
      const zt = nummern ? alle : alle.filter((z) => Z.istZeit(z[0])), rueck = nummern && tab.zeilen.every((z, i) => !i || +z[0] < +tab.zeilen[i - 1][0]), zeilen = nummern ? (rueck ? zt.slice().reverse() : zt) : Z.zeitfolge(zt.map((z) => String(z[0]))).map((i) => zt[i]);
      werte.slice(0, 2).forEach((j) => {
        const s = tab.reihen[j];
        /* Lücken sind keine Nullen: verglichen werden der erste und der letzte vorhandene Wert */
        const da = zeilen.filter((z) => GS.zahlLesen(z[j + 1]) != null); if (da.length < 2) return;
        const z0 = da[0], z1 = da[da.length - 1], a = GS.num(z0[j + 1]), b = GS.num(z1[j + 1]); if (!a) return;
        /* Titel stehen in der Grafik: Sprache der Grafiken. Von einem negativen Wert aus sagt ein Prozentwert nichts */
        const p = (b - a) / Math.abs(a) * 100, w = { r: name(s.label), a: String(z0[0]), b: String(z1[0]), v: fz(b), p: GS.fmt(Math.abs(p), 0) };
        out.push(GS.tg(Math.abs(p) < 1 ? '{r} bleibt von {a} bis {b} nahezu unverändert bei {v}' : a < 0 || b < 0 ? (p > 0 ? '{r} steigt von {a} bis {b} auf {v}' : '{r} sinkt von {a} bis {b} auf {v}') : p > 0 ? '{r} steigt von {a} bis {b} um {p} Prozent auf {v}' : '{r} sinkt von {a} bis {b} um {p} Prozent auf {v}', w));
      });
    } else if (!tab.kreuz || tab.reihen.length === 1) {
      const r = alle.filter((z) => GS.zahlLesen(z[v0 + 1]) != null && !Z.SUMME.test(String(z[0]).trim())).map((z) => ({ l: String(z[0]), v: GS.num(z[v0 + 1]) })).sort((p, q) => q.v - p.v), sum = GS.sum(r.map((x) => x.v)); if (r.length < 2 || r[0].l === r[1].l) return out;
      out.push(GS.tg('{a} liegt mit {va} vor {b} mit {vb}', { a: r[0].l, va: fz(r[0].v), b: r[1].l, vb: fz(r[1].v) }));
      if (r.every((x) => x.v >= 0) && sum > 0) out.push(GS.tg('{a} macht {p} Prozent von {r} aus', { a: r[0].l, p: GS.fmt(r[0].v / sum * 100, 0), r: name(tab.reihen[v0].label) }));
    }
    return out;
  };

  /* ================================================================ 2: Werte ziehen, Reihenfolge, Plus */
  Z.ordnenErlaubt = (g) => { const m = GS.modulVon(g.modul), f = (m.felder || []).find((x) => x.k === 'sortieren'); if (!f) return true; const v = g.felder.sortieren == null ? f.std : g.felder.sortieren; return !(v === true || v === 'true'); };
  Z.wertGriff = (e) => {
    const g = A.g(); if (!g || !e || !Z.ZIEHBAR[g.modul] || e.t !== 'rect' || e.ef !== 'wachsen' || !e.bind) return null;
    const z = zelle(e.bind); if (!z || !istZahl(g, e.bind)) return null;
    const achse = e.ori === 'unten' || e.ori === 'oben' ? 'y' : e.ori === 'links' ? 'x' : null; if (!achse) return null;
    const lang = (x) => (achse === 'y' ? x.h : x.w), wert = (x) => GS.num(A.bindLesen(g, x.bind));
    const v = wert(e); let sk = Math.abs(v) > 1e-9 && lang(e) > 1 ? lang(e) / Math.abs(v) : 0;
    if (!sk) { const o = items().find((x) => x !== e && x.t === 'rect' && x.ef === 'wachsen' && x.ori === e.ori && zelle(x.bind) && Math.abs(wert(x)) > 1e-9 && lang(x) > 1); if (!o) return null; sk = lang(o) / Math.abs(wert(o)); }
    return { z, achse, v, sk };
  };
  Z.wertZiehen = (e, w, ev) => {
    const g = A.g(), pl = A.player, p0 = pl.svgPunkt(ev.clientX, ev.clientY), ordnen = Z.ordnenErlaubt(g) && !pl.pp;
    const schritt = Math.pow(10, Math.ceil(Math.log10(1 / w.sk))), runde = (v) => +(Math.round(v / schritt) * schritt).toFixed(Math.max(0, -Math.round(Math.log10(schritt))));
    const dec = GS.decFor([w.v, schritt]), ein = String((g.felder || {}).einheit || '');
    const nachbarn = items().filter((x) => x.t === 'rect' && zelle(x.bind) && zelle(x.bind).c === w.z.c).sort((a, b) => (w.achse === 'y' ? a.x - b.x : a.y - b.y));
    const mitte = (x) => (w.achse === 'y' ? x.x + x.w / 2 : x.y + x.h / 2);
    const chip = el('div', 'bz-wert'); pl.flaeche.appendChild(chip); pl.tipVerbergen();
    let modus = null, nv = w.v, ziel = null;
    const zeig = (m) => {
      Z.hv.innerHTML = '';
      const f = pl.flaeche.getBoundingClientRect(); chip.style.left = (m.clientX - f.left + 14) + 'px'; chip.style.top = (m.clientY - f.top - 34) + 'px';
      if (modus === 'wert') {
        const len = Math.abs(nv) * w.sk; let a;
        if (w.achse === 'y') { const basis = w.v >= 0 ? e.y + e.h : e.y; a = { x: e.x, y: nv >= 0 ? basis - len : basis, width: e.w, height: len }; } else a = { x: e.x, y: e.y, width: len, height: e.h };
        Z.hv.appendChild(svgEl('rect', Object.assign(a, { class: 'bz-geist' })));
        chip.textContent = GS.mitEinheit(GS.fmt(nv, dec), ein);
      } else {
        const p = pl.svgPunkt(m.clientX, m.clientY), pos = w.achse === 'y' ? p[0] : p[1];
        ziel = nachbarn.reduce((best, x) => (Math.abs(mitte(x) - pos) < Math.abs(mitte(best) - pos) ? x : best), nachbarn[0]);
        const d = w.achse === 'y' ? [p[0] - p0[0], 0] : [0, p[1] - p0[1]];
        Z.hv.appendChild(svgEl('rect', { x: e.x + d[0], y: e.y + d[1], width: e.w, height: e.h, class: 'bz-geist' }));
        const b = GS.bboxEl(ziel); Z.hv.appendChild(svgEl('rect', { x: b.x - 6, y: b.y - 6, width: b.w + 12, height: b.h + 12, class: 'bz-ziel' }));
        chip.textContent = tk('verschieben');
      }
    };
    const mv = (m) => {
      const p = pl.svgPunkt(m.clientX, m.clientY), dx = p[0] - p0[0], dy = p[1] - p0[1];
      if (!modus) { if (Math.abs(dx) + Math.abs(dy) < 5 / (pl.scale || 1)) return; const laengs = w.achse === 'y' ? Math.abs(dy) >= Math.abs(dx) : Math.abs(dx) >= Math.abs(dy); modus = laengs || !ordnen || nachbarn.length < 2 ? 'wert' : 'ordnen'; Z.zieht = true; Z.dekoJetzt(); }
      if (modus === 'wert') nv = runde(w.v + (w.achse === 'y' ? -dy : dx) / w.sk * (m.shiftKey ? 0.2 : 1));
      zeig(m);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      chip.remove(); Z.hv.innerHTML = ''; Z._hk = ''; Z.zieht = false; pl.tipVerbergen();
      if (!modus) return;
      Z._gezogen = Date.now() + 300;
      if (modus === 'wert' && nv !== w.v) { A.sel = e.id; A.commit(() => { g.daten.zeilen[w.z.r][w.z.c] = nv; }, { sofort: true }); }
      else if (modus === 'ordnen' && ziel && ziel !== e) { const von = w.z.r, nach = zelle(ziel.bind).r; A.sel = null; A.commit(() => { const z = g.daten.zeilen.splice(von, 1)[0]; g.daten.zeilen.splice(nach, 0, z); }, { sofort: true }); }
      else Z.deko();
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    ev.preventDefault();
    return true;
  };
  Z.naechstesLabel = (ls) => {
    const l = String(ls[ls.length - 1] || '').trim(); let m;
    if ((m = /^Q([1-4])([ \/-]+)(\d{4})$/.exec(l))) return +m[1] < 4 ? 'Q' + (+m[1] + 1) + m[2] + m[3] : 'Q1' + m[2] + (+m[3] + 1);
    /* Monatskürzel deutsch und englisch; bei gleichen Kürzeln (Jan, Feb …) gilt die Sprache der Grafiken */
    const DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'], EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if ((m = /^([A-Za-zä]{3})(\.?)( ?)(\d{4})?$/.exec(l))) { const MON = (GS.inhalt === 'en' ? [EN, DE] : [DE, EN]).find((x) => x.includes(m[1])); if (MON) { const i = MON.indexOf(m[1]); return MON[(i + 1) % 12] + m[2] + m[3] + (m[4] ? (i === 11 ? +m[4] + 1 : m[4]) : ''); } }
    if ((m = /^(.*?)(\d+)(\D*)$/.exec(l))) return m[1] + String(+m[2] + 1).padStart(m[2].length, '0') + m[3];
    return GS.tg('Neu');
  };
  Z.zeileNeu = (label) => {
    const g = A.g(), d = g && g.daten; if (!d) return;
    const kc = katSpalte(g), letzte = d.zeilen[d.zeilen.length - 1] || d.spalten.map(() => ''), ls = d.zeilen.map((z) => String(z[kc]));
    let l = label || Z.naechstesLabel(ls); while (ls.includes(l)) l += ' (2)';
    const neu = letzte.slice(); if (kc >= 0) neu[kc] = l;
    A.sel = null; A.commit(() => d.zeilen.push(neu), { sofort: true });
    if (!label && kc >= 0) setTimeout(() => Z.editor('daten.' + (d.zeilen.length - 1) + '.' + kc), 750);
  };

  /* ================================================================ 3: Leiste am Element */
  Z.kontext = (e) => {
    const g = A.g(), m = GS.modulVon(g.modul), bind = Z.bindVon(e), z = zelle(bind), kc = katSpalte(g);
    const ex = e.extra ? g.extras.find((x) => x.id === e.extra) : null, kat = z && kc >= 0 && g.daten.zeilen[z.r] ? String(g.daten.zeilen[z.r][kc]) : null;
    const hebeFeld = (m.felder || []).some((f) => f.k === 'hebe');
    return { e, bind, z, ex, kat, hebeFeld, zahl: bind ? istZahl(g, bind) : false, hebeAn: hebeFeld && kat != null && String(g.felder.hebe || '') === kat, ordnen: !!z && Z.ordnenErlaubt(g), art: ex ? 'extra' : z ? 'zelle' : bind ? 'text' : 'frei' };
  };
  Z.leisteHtml = (k) => {
    const kn = (a, ic, txt, titel, an) => '<button type="button" data-bz="' + a + '" title="' + esc(titel || txt) + '"' + (txt && txt !== '…' ? '' : ' aria-label="' + esc(titel || txt) + '"') + (an ? ' class="an" aria-pressed="true"' : '') + '>' + I(ic) + (txt ? '<span>' + esc(txt) + '</span>' : '') + '</button>';
    let h = '';
    if (k.bind) h += kn('edit', 'pen', k.zahl ? tk('Wert') : tk('Text'), k.zahl ? tt('Wert ändern (Enter)') : tt('Text ändern (Enter)'));
    if (k.art === 'zelle') {
      if (k.hebeFeld) h += kn('hebe', 'center', tt('Hervorheben'), k.hebeAn ? tt('Hervorhebung aufheben') : tt('„{k}“ hervorheben', { k: k.kat }), k.hebeAn);
      if (k.ordnen) h += kn('links', 'chevron-small-left', '', tt('Eine Position nach vorn')) + kn('rechts', 'chevron-small-right', '', tt('Eine Position nach hinten'));
      h += kn('dupl', 'plus', tt('Duplizieren'), tt('„{k}“ duplizieren', { k: k.kat })) + kn('weg', 'trash', '', tt('„{k}“ entfernen', { k: k.kat }));
    } else if (k.art === 'extra') h += kn('dupl', 'plus', tt('Duplizieren')) + kn('weg', 'trash', '', tt('Entfernen'));
    else h += kn('aus', 'trash', '', tt('Ausblenden'));
    return h + '<i class="tr"></i>' + kn('schritt', 'play', tk('Schritt'), tt('Ab welchem Schritt das Element erscheint')) + kn('mehr', '', '…', tt('Alle Eigenschaften im Reiter „Element“'));
  };
  Z.leisteAktion = (a, b) => {
    const g = A.g(), e = A.selEl(); if (!e) return;
    const k = Z.kontext(e), d = g.daten, id = A.sel;
    switch (a) {
      case 'edit': return Z.editor(k.bind);
      case 'hebe': return A.commit(() => { g.felder.hebe = k.hebeAn ? '' : k.kat; }, { sofort: true });
      case 'links': case 'rechts': { const j = k.z.r + (a === 'links' ? -1 : 1); if (j < 0 || j >= d.zeilen.length) return; return A.commit(() => { const z = d.zeilen; [z[k.z.r], z[j]] = [z[j], z[k.z.r]]; }, { sofort: true }); }
      case 'dupl':
        if (k.ex) { const c = GS.clone(k.ex); c.id = GS.uid('x'); c.x += 30; c.y += 30; A.commit(() => g.extras.push(c), { sofort: true }); A.sel = 'x:' + c.id; return; }
        A.sel = null; return A.commit(() => { const z = d.zeilen[k.z.r].slice(), kc = katSpalte(g); if (kc >= 0) z[kc] = String(z[kc]) + ' (2)'; d.zeilen.splice(k.z.r + 1, 0, z); }, { sofort: true });
      case 'weg':
        if (k.ex) { A.sel = null; return A.commit(() => { g.extras = g.extras.filter((x) => x !== k.ex); }, { sofort: true }); }
        if (d.zeilen.length <= 1) return A.toast(tt('Die letzte Zeile bleibt stehen'));
        A.sel = null; A.commit(() => d.zeilen.splice(k.z.r, 1), { sofort: true }); return A.toast(tt('„{k}“ entfernt', { k: k.kat }), tt('Rückgängig'), () => A.undo());
      case 'aus': A.sel = null; A.commit(() => { g.anpassungen[id] = Object.assign({}, g.anpassungen[id], { aus: true }); }, { sofort: true }); return A.toast(tt('Element ausgeblendet'), tt('Rückgängig'), () => A.undo());
      case 'schritt': {
        const sz = GS.Inspektor.szVon(g); if (!sz) return;
        const steps = sz.steps, cur = k.ex ? k.ex.schritt : (g.anpassungen[id] || {}).schritt;
        const setze = (v) => A.commit(() => { if (k.ex) k.ex.schritt = v === '' ? 0 : v; else { const x = Object.assign({}, g.anpassungen[id]); if (v === '') delete x.schritt; else x.schritt = v; g.anpassungen[id] = x; } }, { sofort: true });
        return A.menu(b, [tt('Erscheint ab Schritt')].concat(k.ex ? [] : [[tt('Automatisch'), tt('wie vom Modul vorgesehen'), () => setze(''), cur == null || cur === '']], steps.map((s, i) => [(i + 1) + '  ' + s.titel, '', () => setze(i), cur != null && cur !== '' && +cur === i])));
      }
      case 'mehr': A.tab = 'element'; if (A.paneele && !A.paneele.rechts) A.paneelUmschalten('rechts', true); return A.inspektorRendern();
    }
  };
  Z.leistePlatz = (an) => {
    const L = Z.bl, e = an && A.sel && !Z.ed && !Z.zieht ? A.selEl() : null;
    if (!e) { L.hidden = true; L._k = ''; return; }
    const k = Z.kontext(e), key = [A.sel, k.art, k.hebeAn, k.ordnen, k.kat, GS.sprache].join('|');
    if (L._k !== key) { L._k = key; L.innerHTML = Z.leisteHtml(k); }
    L.hidden = false;
    /* auch die Wertbeschriftung der Säule zählt zur Fläche, die die Leiste frei lässt */
    const els = items().filter((x) => x.id === A.sel || x.id.indexOf(A.sel + ':') === 0 || x.id.indexOf(A.sel + '/') === 0 || (e.kat != null && x.t === 'text' && x.zahl && x.kat === e.kat && x.grp === e.grp)); if (!els.length) { L.hidden = true; return; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    els.forEach((x) => { const b = GS.bboxEl(x); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
    const a = px(x0, y0), b = px(x1, y1), w = L.offsetWidth, h = L.offsetHeight, fw = A.player.flaeche.clientWidth;
    let top = a[1] - h - 14; if (top < 4) top = b[1] + 14;
    L.style.left = GS.clamp((a[0] + b[0]) / 2 - w / 2, 4, Math.max(4, fw - w - 4)) + 'px'; L.style.top = top + 'px';
  };

  /* ================================================================ 6: Beispielinhalte als offene Stellen */
  /* Verglichen wird mit dem Beispiel in der Sprache der Grafiken (GS.beispielVon) und zusätzlich mit dem deutschen Original,
     damit auch eine nicht übersetzte Vorlage in einem englischen Projekt ihre offenen Stellen zeigt */
  Z.offen = (g) => {
    const m = g && GS.MODULE[g.modul], out = []; if (!m || !m.beispiel) return out;
    const b = GS.beispielVon(g.modul) || m.beispiel, bd = b === m.beispiel ? null : m.beispiel;
    const gl = (gv, bv, dv) => gv === bv || (dv !== undefined && dv !== null && gv === dv);
    ['titel', 'untertitel', 'quelle', 'fussnote'].forEach((k) => { if (b[k]) out.push({ bind: k, offen: gl(g[k], b[k], bd ? bd[k] : undefined) }); });
    const walk = (defs, bo, dobj, go, pre) => (defs || []).forEach((f) => {
      const bv = bo ? bo[f.k] : undefined, dv = dobj ? dobj[f.k] : undefined, gv = go ? go[f.k] : undefined, p = pre + f.k;
      if (f.typ === 'liste') (Array.isArray(bv) ? bv : []).forEach((it, i) => {
        const ab = out.length;
        walk(f.sub, it, Array.isArray(dv) ? dv[i] : null, Array.isArray(gv) ? gv[i] : null, p + '.' + i + '.');
        /* Zufallstreffer: Gleicht in einem Listeneintrag nur ein einzelnes Wort dem Beispiel (etwa der Phasenname „Verankern“) und ist
           die Mehrheit seiner Texte eigener Inhalt, steht dort kein Beispieltext mehr. */
        const teil = out.slice(ab), treffer = teil.filter((x) => x.offen);
        if (treffer.length && treffer.length * 2 < teil.length) treffer.forEach((x) => { if (!/\s/.test(String(x.wert == null ? '' : x.wert).trim())) x.offen = false; });
      });
      else if ((!f.typ || f.typ === 'text' || f.typ === 'area') && !/^(id|von|nach|hebe|einheit|dec)$/.test(f.k) && typeof bv === 'string' && bv.trim().length > 2) out.push({ bind: 'felder.' + p, offen: gl(gv, bv, dv), wert: gv });
    });
    walk(m.felder, b.felder || {}, bd ? bd.felder || {} : null, g.felder || {}, '');
    if (b.daten && g.daten) {
      let zahlen = 0, gleich = 0; const dd = bd && bd.daten;
      b.daten.zeilen.forEach((z, r) => z.forEach((v, c) => {
        const sb = b.daten.spalten[c], gv = (g.daten.zeilen[r] || [])[c]; if (!sb) return;
        const vd = dd && dd.zeilen && dd.zeilen[r] ? dd.zeilen[r][c] : undefined;
        if (sb.typ === 'zahl') { zahlen++; if (gv === v) gleich++; } else if (sb.typ === 'text' && typeof v === 'string' && v.trim()) { 
          const wo = g.daten.zeilen.findIndex((q) => gl(q[c], v, vd));
          /* „Q1 2026“ über eigenen Zahlen ist kein stehen gebliebener Beispieltext, ein Name wie „Phishing“ schon */
          const eigen = wo >= 0 && Z.zeitlich([v, v]) && !b.daten.spalten.some((s, i) => s.typ === 'zahl' && g.daten.zeilen[wo][i] === z[i]);
          out.push({ bind: 'daten.' + (wo < 0 ? r : wo) + '.' + c, offen: wo >= 0 && !eigen });
        }
      }));
      if (zahlen) out.push({ bind: '#zahlen', offen: gleich === zahlen });
    }
    return out;
  };
  Z.marken = (an) => {
    Z.mk.innerHTML = '';
    const g = A.g(); if (!an || Z.ed || Z.ohneMarken[g.id]) return;
    const off = new Set(Z.offen(g).filter((x) => x.offen).map((x) => x.bind)); if (!off.size) return;
    items().forEach((e) => {
      if (e.t !== 'text' || !e.bind || !off.has(e.bind)) return;
      const b = GS.bboxEl(e), lw = Math.min(b.w, e.lw || b.w), x = e.align === 'center' ? b.x + (b.w - lw) / 2 : e.align === 'right' ? b.x + b.w - lw : b.x;
      Z.mk.appendChild(svgEl('line', { x1: x, x2: x + lw, y1: b.y + b.h + 3, y2: b.y + b.h + 3, class: 'bz-marke' }));
    });
  };
  Z.statusZeigen = (an) => {
    const C = $('.bz-status'); if (!C) return;
    const g = A.g(), o = an || (g && darf()) ? Z.offen(g) : [], n = o.filter((x) => x.offen).length;
    const key = !n || Z.ohneMarken[g.id] ? '' : n + '/' + o.length + '|' + GS.sprache;
    if (C.getAttribute('data-k') === key) return;
    C.setAttribute('data-k', key);
    const w = { a: o.length - n, b: o.length }, aus = tt('Markierung für diese Grafik ausblenden');
    C.innerHTML = key ? '<button type="button" class="btn klein" data-act="bz-naechste" title="' + esc(tt('{a} von {b} Beispielstellen der Vorlage sind angepasst. Springt zur nächsten offenen Stelle.', w)) + '"><span class="bz-fort" aria-hidden="true"><i style="width:' + Math.round((o.length - n) / o.length * 100) + '%"></i></span>' + esc(tt('{a} von {b} · Nächste Stelle', w)) + '</button><button type="button" class="btn klein flach nur-ic" data-act="bz-marken-aus" title="' + esc(aus) + '" aria-label="' + esc(aus) + '">' + I('close') + '</button>' : '';
  };
  Z.naechsteOffene = () => {
    const g = A.g(), off = new Set(Z.offen(g).filter((x) => x.offen).map((x) => x.bind)), b = Z.reihenfolge().find((x) => off.has(x));
    if (b) return Z.editor(b);
    if (off.has('#zahlen')) { Z.an.blatt = true; Z.an.formen = false; Z.panele(); return A.toast(tt('Die Texte sind angepasst. In der Tabelle stehen noch die Beispielzahlen.')); }
    if (!off.size) return A.toast(tt('Alle Beispielstellen der Vorlage sind angepasst.'));
    A.tab = 'inhalt'; A.inspektorRendern(); A.toast(tt('Die übrigen Beispieltexte stehen im Reiter „Inhalt“.'));
  };

  /* ================================================================ Überlagerungen zeichnen */
  Z.deko = () => { if (Z._dk || !Z.plus) return; Z._dk = requestAnimationFrame(() => { Z._dk = 0; Z.dekoJetzt(); }); };
  Z.dekoJetzt = () => {
    const pl = A.player; if (!pl || !Z.plus) return;
    const g = A.g(), an = !!(darf() && g && pl.fr && pl.sz && !pl.playing && !pl.fr.kamera);
    const m = g && GS.MODULE[g.modul], plus = an && !Z.zieht && m && m.daten && g.daten && Z.ZIEHBAR[g.modul] && !pl.pp;
    Z.plus.hidden = !plus;
    if (plus) {
      const box = pl.sz.inhalt, bars = items().filter((e) => Z.wertGriff(e)), quer = bars.length && bars[0].ori === 'links';
      const p = quer ? px(box.x, box.y + box.h) : px(box.x + box.w, bars.length ? Math.max(...bars.map((b) => b.y + b.h)) : box.y + box.h);
      Z.plus.style.left = (quer ? p[0] : p[0] + 6) + 'px'; Z.plus.style.top = (quer ? p[1] + 4 : p[1] - 30) + 'px';
      const kc = katSpalte(g); Z.plus.title = tt('Anfügen: {l}', { l: Z.naechstesLabel(g.daten.zeilen.map((z) => String(z[kc]))) });
    }
    Z.leistePlatz(an); Z.marken(an); Z.statusZeigen(an);
    /* freizuhaltende Flächen: gestrichelt, nur in der Bearbeitung */
    if (pl.sz && pl.sz.sperre && darf() && !pl.playing && !Z.ed) pl.sz.sperre.forEach((r) => Z.mk.appendChild(svgEl('rect', { x: r.x, y: r.y, width: r.w, height: r.h, class: 'bz-sperre', style: 'fill:rgba(190,60,60,.10);stroke:rgba(190,60,60,.6);stroke-width:2;stroke-dasharray:10 8;pointer-events:none' })));
  };
  Z.hover = (e) => {
    const svg = A.player.ansicht.svg, b = e && Z.bindVon(e), w = e && Z.wertGriff(e);
    if (e && (b || w)) svg.style.cursor = w ? (w.achse === 'y' ? 'ns-resize' : 'ew-resize') : 'text';
    const key = e && (b || w) ? e.id : '';
    if (key === Z._hk) return; Z._hk = key;
    Z.hv.innerHTML = ''; $$('.bz-blatt .bz-an').forEach((n) => n.classList.remove('bz-an'));
    if (!key) return;
    const bb = GS.bboxEl(e); Z.hv.appendChild(svgEl('rect', { x: bb.x - 5, y: bb.y - 5, width: bb.w + 10, height: bb.h + 10, rx: 4, class: 'bz-hover' }));
    const z = zelle(b); if (z && Z.an.blatt) { const c = $('.bz-blatt td[data-r="' + z.r + '"][data-c="' + z.c + '"]'); if (c) { c.classList.add('bz-an'); c.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
  };

  /* ================================================================ 8: Datenblatt an der Bühne */
  const panelKopf = (titel, akt, extra) => '<div class="bz-pk"><b>' + esc(titel) + '</b>' + (extra || '') + '<span class="tb-luecke"></span><button type="button" class="btn klein flach nur-ic" data-act="' + akt + '" title="' + esc(tt('Schließen')) + '" aria-label="' + esc(tt('Schließen')) + '">' + I('close') + '</button></div>';
  Z.blattForm = (g) => (g && g.daten ? g.id + '|' + GS.sprache + GS.inhalt + '|' + g.daten.zeilen.length + 'x' + g.daten.spalten.map((s) => s.k + s.typ).join(',') : '');
  Z.blattRendern = () => {
    const P = Z.pBlatt; if (!P) return;
    const g = A.g(), m = g && GS.MODULE[g.modul];
    P.hidden = !(Z.an.blatt && darf()); if (P.hidden) return;
    if (!m || !m.daten || !g.daten) { P._f = ''; P.innerHTML = panelKopf(tt('Daten'), 'bz-blatt') + '<p class="leer">' + esc(tt('Diese Darstellung hat keine Datentabelle. Ihre Inhalte ändern Sie direkt in der Grafik oder im Reiter „Inhalt“.')) + '</p>'; return; }
    const d = g.daten, sp = d.spalten;
    P._f = Z.blattForm(g);
    P.innerHTML = panelKopf(tt('Daten'), 'bz-blatt', '<span class="bz-hinweis">' + esc([ttn(d.zeilen.length, '1 Zeile', '{n} Zeilen'), tt('Zelle und Element leuchten gegenseitig auf'), tt('Excel-Bereich mit {k}+V einfügen', { k: strg() })].join(' · ')) + '</span>') +
      '<div class="bz-tab"><table class="daten"><thead><tr><th></th>' + sp.map((s, c) => '<th scope="col"><input value="' + esc(s.label || s.k) + '" data-act-input="spalte-label" data-c="' + c + '" aria-label="' + esc(tt('Spaltenname')) + '"></th>').join('') + '<th></th></tr></thead><tbody>' +
      d.zeilen.map((z, r) => '<tr><td class="nr">' + (r + 1) + '</td>' + sp.map((s, c) => {
        const v = z[c], opt = s.typ === 'auswahl' ? (s.opt || ((m.daten.spalten || []).find((q) => q.k === s.k) || {}).opt) : null;
        return '<td data-r="' + r + '" data-c="' + c + '" class="' + (s.typ === 'zahl' ? 'zahl' : '') + '">' + (opt ? '<select data-act-change="zelle" data-r="' + r + '" data-c="' + c + '" aria-label="' + esc(tt('{s}, Zeile {n}', { s: s.label || s.k, n: r + 1 })) + '"><option value=""></option>' + opt.map((o) => '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(GS.tm(g.modul, o[1])) + '</option>').join('') + '</select>'
          : '<input value="' + esc(zt(v)) + '" data-act-input="zelle" data-r="' + r + '" data-c="' + c + '"' + (s.typ === 'zahl' ? ' inputmode="decimal"' : '') + ' aria-label="' + esc(tt('{s}, Zeile {n}', { s: s.label || s.k, n: r + 1 })) + '">') + '</td>';
      }).join('') + '<td><button type="button" class="eknopf" data-act="zeile-weg" data-r="' + r + '" title="' + esc(tt('Zeile entfernen')) + '" aria-label="' + esc(tt('Zeile {n} entfernen', { n: r + 1 })) + '">' + I('trash') + '</button></td></tr>').join('') +
      '</tbody></table></div><div class="bz-pf"><button type="button" class="btn klein" data-act="zeile-neu">' + I('plus') + esc(tk('Zeile')) + '</button>' + (m.daten.frei ? '<button type="button" class="btn klein" data-act="spalte-neu">' + I('plus') + esc(tk('Spalte')) + '</button>' : '') + '<button type="button" class="btn klein" data-act="daten-einfuegen">' + esc(tt('Aus Excel einfügen')) + '</button></div>';
  };
  /* Nach einer Änderung: bei gleicher Tabellenform nur die Werte nachziehen, damit der Fokus bleibt */
  Z.blattWerte = () => {
    const P = Z.pBlatt; if (!P || P.hidden) return;
    const g = A.g();
    if (!g || !g.daten || P._f !== Z.blattForm(g)) return Z.blattRendern();
    $$('td[data-r] input, td[data-r] select', P).forEach((n) => { if (n === document.activeElement) return; const v = (g.daten.zeilen[+n.getAttribute('data-r')] || [])[+n.getAttribute('data-c')]; const t = zt(v); if (n.value !== t) n.value = t; });
    $$('th input', P).forEach((n) => { if (n === document.activeElement) return; const s = g.daten.spalten[+n.getAttribute('data-c')]; if (s && n.value !== (s.label || s.k)) n.value = s.label || s.k; });
  };
  Z.hebe = (r, c) => {
    const pl = A.player; if (!pl.fr || pl.playing) return;
    const aus = () => { if (pl._hvKey === 'bz') { pl.hover = null; pl._hvKey = ''; pl.zeichne(pl.fr); } };
    if (r == null) return aus();
    const g = A.g(), its = items(), txt = ((g.daten.spalten[c] || {}).typ !== 'zahl'), ids = new Set();
    its.filter((e) => { const z = zelle(e.bind); return z && z.r === r && (txt || z.c === c); }).forEach((t) => { ids.add(t.id); if (t.kat != null) its.forEach((e) => { if (e.kat === t.kat && (txt || e.grp === t.grp)) ids.add(e.id); }); });
    if (!ids.size) return aus();
    pl.hover = ids; pl._hvKey = 'bz'; pl.zeichne(pl.fr);
  };

  /* ================================================================ 5: Dieselben Inhalte in anderer Form */
  /* Tabelle der Grafik in einheitlicher Form: erste Spalte Beschriftung, danach je Reihe eine Zahlenspalte */
  Z.tabelleAus = (g) => {
    const d = g && g.daten; if (!d || !d.zeilen || !d.zeilen.length) return null;
    const sp = d.spalten, tx = [], za = [];
    if (sp.some((s) => s.typ === 'periode' || s.k === 'periode')) return null;
    sp.forEach((s, i) => { if (s.typ === 'zahl') za.push(i); else if (s.typ === 'text') tx.push(i); });
    if (!tx.length || !za.length) return null;
    const voll = d.zeilen.filter((z) => z.some((v) => v !== '' && v != null));
    if (tx.length === 2 && za.length === 1 && sp.length === 3 && sp[2].typ === 'zahl') {
      const eind = (i) => Array.from(new Set(voll.map((z) => String(z[i])))), rn = eind(tx[0]), ln = eind(tx[1]);
      return { kreuz: true, katLabel: sp[tx[1]].label || sp[tx[1]].k, reihen: rn.map((r) => ({ label: r })), zeilen: ln.map((l) => [l].concat(rn.map((r) => { const z = voll.find((q) => String(q[tx[0]]) === r && String(q[tx[1]]) === l); return z ? z[za[0]] : ''; }))) };
    }
    return { katLabel: sp[tx[0]].label || sp[tx[0]].k, reihen: za.map((i) => ({ k: sp[i].k, label: sp[i].label || sp[i].k })), zeilen: voll.map((z) => [String(z[tx[0]])].concat(za.map((i) => z[i]))) };
  };
  /* Tabelle in das Datenschema eines Moduls übertragen; null, wenn das Schema nicht passt. Was dabei keinen Platz hat, steht in Z.fehlt */
  Z.fehlt = new WeakMap();
  Z.alsModul = (k, tab, basis) => {
    const m = GS.MODULE[k]; if (!m || !m.daten || m.daten.frei === 'beliebig') return null; let fehlt = (tab.ohne || []).slice();
    const req = m.daten.spalten || [], tx = req.filter((s) => s.typ === 'text'), za = req.filter((s) => s.typ === 'zahl'), n = tab.reihen.length;
    if (!n || !tab.zeilen.length || !req.length || req[0].typ !== 'text') return null;
    let spalten, zeilen;
    if (req.length === 1 && m.daten.frei === 'zahl') {
      if (n < (m.daten.min || 1)) return null;
      const used = new Set([req[0].k]);
      spalten = [Object.assign({}, req[0], { label: tab.katLabel || req[0].label })].concat(tab.reihen.map((r, j) => { let kk = r.k && !used.has(r.k) && r.k !== 'periode' ? r.k : 'r' + (j + 1); while (used.has(kk)) kk += 'x'; used.add(kk); return { k: kk, label: r.label, typ: 'zahl' }; }));
      zeilen = tab.zeilen.map((z) => z.slice());
    } else if (tx.length === 1 && za.length >= 1 && !m.daten.frei) {
      if (n < Math.min(za.length, 2)) return null;
      let j = 0; spalten = req.map((s) => (s.typ === 'text' ? Object.assign({}, s, { label: tab.katLabel || s.label }) : s.typ === 'zahl' && j < n ? Object.assign({}, s, { label: tab.reihen[j++].label }) : Object.assign({}, s)));
      /* nur eine Reihe Platz, aber zwei Beschriftungen je Wert: zusammengesetzte Namen statt nur der ersten Reihe */
      const lang = tab.lang && za.length === 1 ? tab.lang : null;
      zeilen = (lang || tab.zeilen).map((z) => { let q = 0; return req.map((s) => (s.typ === 'text' ? z[0] : s.typ === 'zahl' && q < (lang ? 1 : n) ? z[1 + q++] : '')); });
      if (lang) spalten.forEach((s) => { if (s.typ === 'text') s.label = tab.langLabel; else if (s.typ === 'zahl') s.label = tab.wertLabel; }); else fehlt = tab.reihen.slice(za.length).map((r) => r.label).concat(fehlt);
    } else if (req.length === 3 && tx.length === 2 && req[2].typ === 'zahl' && !m.daten.frei) {
      /* zwei Beschriftungen und ein Wert: Reihe, Zeile, Wert. Hat die Tabelle selbst zwei Textspalten, die sich so nicht aufteilen lassen,
         gehören sie an ihren Platz (Z.direkt) und nicht unter eine erfundene Gruppe */
      if (tab.ohneText && n < 2) return null;
      /* „Von, Menge“ ohne Ziel ist kein Fluss: Die Herkunft darf nicht als Ziel erscheinen */
      if (!tab.kreuz && Z.ROLLEN[0].includes(Z.nm(tx[0].label)) && Z.ROLLEN[0].includes(Z.nm(tab.katLabel))) return null;
      spalten = req.map((s) => Object.assign({}, s)); zeilen = [];
      tab.reihen.forEach((r, j) => tab.zeilen.forEach((z) => { if (!tab.kreuz || !GS.fehlt(z[1 + j])) zeilen.push([r.label, z[0], z[1 + j]]); }));
    } else return null;
    const ng = Z.mitDaten(k, { spalten, zeilen }, basis, tab.einheit, zeilen.map((z) => String(z[0]))); Z.fehlt.set(ng, fehlt); Z.schlusssumme(ng);
    return ng;
  };
  /* neue Grafik der Form k mit diesen Daten; Texte, Format, Elemente und Tempo kommen von der bisherigen Grafik */
  Z.mitDaten = (k, daten, basis, einheit, namen) => {
    const m = GS.MODULE[k], ng = GS.neueGrafik(k, false), hat = (f) => m.felder.some((x) => x.k === f), bf = basis.felder || {};
    ng.id = basis.id;
    ['titel', 'untertitel', 'quelle', 'fussnote', 'kennzeichnung', 'format', 'rahmen'].forEach((f) => { if (basis[f] != null) ng[f] = basis[f]; });
    if (k === basis.modul) { ng.felder = GS.clone(bf); ng.schrittplan = basis.schrittplan; }
    else ['einheit', 'dec', 'hebe'].forEach((f) => { if (hat(f) && bf[f] != null && bf[f] !== '') ng.felder[f] = bf[f]; });
    /* Tempo, Haltezeit und Interaktion gelten für jede Form; Bildunterschriften übernimmt Z.formWechseln, wenn die Schrittzahl passt */
    ['anim', 'interaktion'].forEach((f) => { if (basis[f]) ng[f] = Object.assign({}, ng[f], GS.clone(basis[f])); });
    if (ng.felder.hebe && !namen.includes(String(ng.felder.hebe))) ng.felder.hebe = '';
    if (einheit && hat('einheit')) ng.felder.einheit = einheit;
    ng.extras = GS.clone(basis.extras || []); ng.daten = daten;
    return ng;
  };
  /* Bezeichnungen vergleichen: ohne Groß- und Kleinschreibung und Satzzeichen; „Plankosten (PV)“ passt auch zu „Plankosten“ und „PV“ */
  Z.nm = (s) => String(s == null ? '' : s).toLowerCase().replace(/[\s.:_-]+/g, ' ').trim();
  Z.namen = (s) => { const v = String(s == null ? '' : s), k = Z.kopfEinheit(v), m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(v); return [v, k && k.name, m && m[1], m && m[2]].map(Z.nm).filter(Boolean); };
  /* Wörter, die in Tabellen dieselbe Rolle meinen; verglichen wird nur innerhalb einer Gruppe */
  Z.ROLLEN = [['von', 'quelle', 'source', 'from', 'herkunft', 'absender', 'origin'], ['nach', 'ziel', 'target', 'to', 'empfänger', 'destination'], ['ist', 'ist wert', 'istwert', 'actual', 'aktuell', 'current', 'istkosten', 'actual cost'], ['plan', 'soll', 'ziel', 'zielwert', 'target', 'goal', 'budget', 'planned', 'sollwert', 'planwert', 'plankosten', 'planned value'], ['nutzen', 'erlöse', 'erlös', 'ertrag', 'erträge', 'einnahmen', 'benefit', 'benefits', 'revenue'], ['investition', 'investitionen', 'invest', 'investment', 'capex'], ['betriebskosten', 'betrieb', 'kosten', 'costs', 'laufende kosten', 'opex', 'operating costs', 'running costs'], ['eröffnung', 'open', 'eröffnungskurs'], ['schluss', 'close', 'schlusskurs'], ['hoch', 'high', 'höchst'], ['tief', 'low', 'tiefst'], ['umsatz', 'volume', 'volumen'], ['wert vorher', 'vorher', 'vorjahr', 'vormonat', 'vorperiode', 'vorwoche', 'previous', 'previous year', 'prior year', 'last year']];
  /* Zahlenspalten, in denen ein Jahr oder eine Stunde ein Wert ist und keine Beschriftung */
  Z.ZEITPLATZ = /^(?:zeitpunkt|jahr|beginn|stunde|x-wert|tag relativ|einflussgröße)|sanierung im jahr|volle wirkung ab|waagerecht/i;
  /* Zustimmungsskala mit eigenen Bezeichnungen: Die Stufen gelten der Reihe nach, beginnt sie mit der Zustimmung, rückwärts. null, wenn es keine ist */
  Z.skala = (R, n) => { const c = GS.range(R.art.length).filter((i) => R.art[i] === 'zahl' && /stimm|trifft|agree|neutral|teils|weder|neither|unentschieden|zufrieden|satisf|wichtig|important/i.test(R.kopf[i])), gut = (i) => !/nicht|\bun(?!d|e)|\bdis|kaum|wenig/i.test(R.kopf[i]); return c.length !== n ? null : gut(c[0]) && !gut(c[n - 1]) ? c.reverse() : c; };
  /* Spalten einer Tabelle (R: kopf, zeilen, art je Spalte) den Spalten einer Form zuordnen: zuerst nach Überschrift, dann der Reihe nach je Art.
     Ergebnis: ort (je Formspalte die Tabellenspalte oder −1), mehr (freie Spalten), rest (ohne Platz), folgend (nur der Reihe nach zugeordnet), treffer */
  Z.zuordnung = (k, R, cur, eigen) => {
    const d = GS.MODULE[k].daten, req = d.spalten, frei = d.frei, ort = req.map(() => -1), rest = new Set(GS.range(R.art.length)), textlich = (s) => s.typ !== 'zahl', folgend = []; let treffer = 0;
    const passt = (s, c) => s.typ !== 'zahl' || R.art[c] !== 'text' || R.zeilen.filter((z) => GS.isNum(z[c])).length * 2 > R.zeilen.filter((z) => !GS.fehlt(z[c])).length;
    const setze = (i, c) => { ort[i] = c; rest.delete(c); };
    if (eigen && R.kopf) {
      const slot = req.map((s, i) => [s.label, GS.tm(k, s.label), s.k, (cur[i] || {}).label]), nah = [(a, b) => Z.nm(a) === Z.nm(b), (a, b) => { const x = Z.namen(b); return Z.namen(a).some((q) => x.includes(q)); }, (a, b) => { const x = Z.namen(a), y = Z.namen(b); return Z.ROLLEN.some((g) => x.some((q) => g.includes(q)) && y.some((q) => g.includes(q))); }, (a, b) => { const x = Z.nm(a), w = Z.nm(b).replace(/[()]/g, ' ').split(/ +/); return Z.ROLLEN.slice(2).some((g) => g.includes(x) && w.some((q) => g.includes(q))); }];
      const sk = k === 'likert' ? req.map((s, i) => i).filter((i) => req[i].typ === 'zahl') : [], stufen = sk.length && !sk.every((i) => R.kopf.some((h) => slot[i].some((n) => n && Z.nm(n) === Z.nm(h)))) ? Z.skala(R, sk.length) : null;
      if (stufen) stufen.forEach((c, q) => { setze(sk[q], c); treffer++; });
      nah.forEach((gl) => req.forEach((s, i) => { if (ort[i] >= 0) return; const c = [...rest].find((q) => R.kopf[q] && slot[i].some((n) => n && gl(n, R.kopf[q])) && passt(s, q)); if (c !== undefined) { setze(i, c); treffer++; } }));
    }
    /* Der Rest folgt der Reihenfolge. Ein Jahr neben einem Namen ist dort ein Wert, wo die Form Zeitpunkte als Zahl erwartet (Beginn, Sanierung im Jahr) */
    const pflicht = new Set(d.pflicht || []), hatText = req.some(textlich), offenText = req.filter((s, i) => textlich(s) && ort[i] < 0).length, rang = (c) => (R.art[c] === 'marke' && R.marke[c] === 'kennung' ? 1 : 0), da = (f) => [...rest].filter((c) => !['leer', 'summe'].includes(R.art[c]) && f(c));
    const jahrZahl = eigen && req.some((s, i) => s.typ === 'zahl' && ort[i] < 0 && Z.ZEITPLATZ.test(s.label)) && da((c) => R.art[c] === 'text').length >= offenText, zahlig = (c) => R.art[c] === 'zahl' || (R.art[c] === 'marke' && (!hatText || (jahrZahl && R.marke[c] === 'zeit')));
    const lege = (i, c) => { setze(i, c); folgend.push(i); }, offenZahl = () => req.map((s, i) => i).filter((i) => req[i].typ === 'zahl' && ort[i] < 0);
    const zt = da((c) => !zahlig(c)).sort((a, b) => rang(a) - rang(b) || a - b); req.forEach((s, i) => { if (textlich(s) && ort[i] < 0 && zt.length) lege(i, zt.shift()); });
    if (!req.some((s, i) => s.typ === 'zahl' && ort[i] >= 0)) offenZahl().forEach((i) => { const c = da(zahlig)[0]; if (c !== undefined) lege(i, c); });
    else {
      /* Haben Überschriften schon Zahlenspalten getroffen, füllt die Reihenfolge nur die Lücken davor, dazwischen und danach, und nur, wenn dort nicht
         mehr Spalten als Plätze sind. „Adj Close“ ist kein Umsatz, eine Ideallinie kein Umfang, eine Abweichung keine Grenze */
      const nie = (c) => !!R.kopf && (/^(?:adj|ideal)|erreichung/i.test(R.kopf[c]) || Z.VERGLEICH.test(R.kopf[c]) || Z.SUMME.test(R.kopf[c]));
      const luecken = () => {
        const p = req.map((s, i) => [i, ort[i]]).filter(([i, c]) => req[i].typ === 'zahl' && c >= 0), ab = p.length > 2 && p.every((x, i) => !i || x[1] < p[i - 1][1]), links = Math.min(...p.map((x) => x[1])), rechts = Math.max(...p.map((x) => x[1])), plan = [];
        for (let q = 0; q <= p.length; q++) {
          const a = p[q - 1], b = p[q], rueck = a && b ? b[1] < a[1] : ab, lo = a && b ? Math.min(a[1], b[1]) : !a === rueck ? rechts : -1, hi = a && b ? Math.max(a[1], b[1]) : !a === rueck ? Infinity : links;
          const plaetze = offenZahl().filter((i) => (!a || i > a[0]) && (!b || i < b[0])), sp = da(zahlig).filter((c) => !nie(c) && c > lo && c < hi && !plan.some((x) => x[1] === c)); if (rueck) sp.reverse();
          if (sp.length <= plaetze.length) sp.forEach((c, z) => plan.push([plaetze[z], c]));
        }
        return plan;
      };
      /* Pflichtspalten zuerst: Bleibt eine leer, bekommt sie die erste freie Spalte, und die Lücken werden neu bestimmt */
      const p1 = luecken(); offenZahl().filter((i) => pflicht.has(req[i].k) && !p1.some((x) => x[0] === i)).forEach((i) => { const c = da(zahlig)[0]; if (c !== undefined) lege(i, c); });
      luecken().forEach(([i, c]) => lege(i, c));
    }
    folgend.sort((a, b) => a - b);
    /* freie Spalten: weitere Zahlenspalten, bei freien Tabellen alles; Nummern und Jahre neben einem Namen sind keine Reihen */
    const mehr = frei ? [...rest].filter((c) => frei === 'beliebig' || R.art[c] === 'zahl' || (k === 'parallel' && R.marke[c] === 'zeit')) : []; mehr.forEach((c) => rest.delete(c));
    return { ort, mehr, rest: [...rest].filter((c) => R.art[c] !== 'leer' || (R.kopf && R.kopf[c])), folgend, treffer };
  };
  /* Eingefügte Tabelle unverändert in die Form k übernehmen. Auf der eigenen Form dürfen Spalten übrig bleiben, wenn Überschriften getroffen haben (der
     Dialog nennt sie); für andere Formen muss die Folge der Spaltenarten genau passen. null, wenn eine nötige Spalte fehlt */
  Z.direkt = (k, t, basis, eigen) => {
    const m = GS.MODULE[k], R = t && t.roh; if (!R || !m || !m.daten || !m.daten.spalten) return null;
    const req = m.daten.spalten, frei = m.daten.frei;
    if (!eigen && (frei || R.art.length !== req.length || req.some((s, i) => (s.typ === 'zahl') !== (R.art[i] === 'zahl') || (s.typ !== 'zahl' && s.typ !== 'text')))) return null;
    const cur = eigen && basis.daten ? basis.daten.spalten : [], Q = Z.zuordnung(k, R, cur, eigen), { ort, mehr, rest } = Q, nr = (i) => req.findIndex((s) => s.k === i), erste = req.findIndex((s) => s.typ === 'zahl'), zahlDa = req.some((s, i) => s.typ === 'zahl' && ort[i] >= 0);
    if (ort[0] < 0 || (m.daten.pflicht || []).some((p) => nr(p) >= 0 && ort[nr(p)] < 0) || (!(Q.treffer && Z.ersteBenennt(k)) && req.some((s, i) => s.typ === 'text' && i < erste && ort[i] < 0)) || (erste >= 0 && !zahlDa) || (frei === 'zahl' && !mehr.length && !zahlDa)) return null;
    const namen = req.map((s, i) => i).filter((i) => req[i].typ !== 'zahl' && ort[i] >= 0), offen = rest.filter((c) => !['leer', 'summe'].includes(R.art[c]));
    if (offen.length) {
      /* übrige Beschriftungen: nur weglassen, wenn die Zeilen ohne sie eindeutig bleiben; bei freien Reihen entscheidet die Kreuztabelle */
      if (!Q.treffer || (offen.some((c) => R.art[c] !== 'zahl') && (frei || (namen.length && !Z.mehrfachOk(k) && new Set(R.zeilen.map((z) => namen.map((i) => z[ort[i]]).join('\t'))).size < R.zeilen.length)))) return null;
    }
    /* Summenzeilen gehören nicht zwischen gewöhnliche Säulen oder Anteile; Formen mit eigener Rechenart (Wasserfall, Tabelle) behalten sie */
    const einfach = req.filter((s) => s.typ === 'text').length === 1 && req.filter((s) => s.typ === 'zahl').length <= 1 && frei !== 'beliebig' && !req.some((s) => s.typ === 'auswahl'), weg = einfach ? R.summen : [], zeilen = R.zeilen.filter((_, i) => !weg.includes(i));
    const folge = ort.concat(mehr), ng = Z.mitDaten(k, { spalten: [], zeilen: [] }, basis, t.einheit, []), N = GS.Inspektor;
    N.datenUebernehmen(ng, [folge.map((c, i) => (c < 0 ? '' : R.kopf ? R.kopf[c] : i >= req.length ? R.namen[c] : ''))].concat(zeilen.map((z) => folge.map((c) => (c < 0 ? '' : z[c])))), true, true);
    /* frei benannte Spalten behalten Kennung und Art, wenn die Grafik eine Spalte dieses Namens schon hat */
    ng.daten.spalten.forEach((s, i) => { if (i < req.length || !R.kopf) return; const a = cur.find((q, j) => j >= req.length && Z.nm(q.label || q.k) === Z.nm(R.kopf[folge[i]])); if (!a || (a.typ === 'zahl' && s.typ !== 'zahl' && R.art[folge[i]] === 'text')) return; if (a.typ !== s.typ) ng.daten.zeilen.forEach((z) => { z[i] = N.zellWert(ng, a, z[i]); }); ng.daten.spalten[i] = Object.assign({}, s, { k: a.k, typ: a.typ }, a.opt ? { opt: a.opt } : null); });
    const kat = ng.daten.zeilen.map((z) => String(z[0])); if (basis.felder && basis.felder.hebe && k === basis.modul && kat.includes(String(basis.felder.hebe))) ng.felder.hebe = basis.felder.hebe;
    const hin = [], lab = (s) => GS.tm(k, s.label || s.k);
    /* Rollen, die nur aus der Reihenfolge folgen, zum Nachprüfen nennen: „Erlöse als Investition“ */
    const mehrere = (typ) => req.filter((s) => (s.typ === 'zahl') === (typ === 'zahl')).length > 1, fz = eigen && R.kopf ? Q.folgend.filter((i) => R.kopf[ort[i]] && mehrere(req[i].typ)) : [];
    const ohneA = eigen && R.kopf && (Q.treffer || fz.length) && !(m.daten.pflicht || []).length ? req.filter((s, i) => s.typ === 'zahl' && ort[i] < 0 && !/optional|wahlweise/i.test(s.label || '')).map(lab) : [];
    if (fz.length || (ohneA.length && offen.length)) hin.push((fz.length ? tt('Der Reihe nach zugeordnet: {l}.', { l: Z.kurzliste(fz.map((i) => tt('{a} als „{b}“', { a: R.kopf[ort[i]], b: lab(req[i]) })), 5) }) + ' ' : '') + (ohneA.length ? tt('Ohne Angabe: {l}.', { l: Z.kurzliste(ohneA, 4) }) : ''));
    /* Angaben, die eine Auswahlspalte nicht kennt, bleiben stehen und werden genannt */
    ng.daten.spalten.forEach((s, i) => { const opt = s.typ === 'auswahl' ? N.optionenVon(ng, s) : null; if (!opt) return; const u = Array.from(new Set(ng.daten.zeilen.map((z) => z[i]).filter((v) => v !== '' && !opt.some((q) => q[0] === v)))); if (u.length) hin.push(tt('Unbekannt in „{s}“: {u}. Möglich sind: {o}.', { s: s.label || s.k, u: u.slice(0, 3).join(', '), o: opt.map((q) => GS.tm(k, q[1])).join(', ') })); });
    if (N.unlesbar) hin.push(N.unlesbarText(N.unlesbar));
    Z.fehlt.set(ng, rest.map((c) => R.namen[c]).concat(weg.map((i) => R.zeilen[i][ort[0]]))); if (hin.length) Z.hinweise.set(ng, hin); Z.schlusssumme(ng);
    return ng;
  };
  /* Formen wie Boxplot oder Verweildauer haben viele Zeilen je Beschriftung; erkennbar an ihrem Beispiel */
  Z.mehrfachOk = (k) => { const d = GS.MODULE[k].beispiel.daten; if (!d) return false; const tx = d.spalten.map((s, i) => (s.typ !== 'zahl' ? i : -1)).filter((i) => i >= 0), l = d.zeilen.map((z) => tx.map((i) => z[i]).join('\t')); return new Set(l).size < l.length; };
  /* Benennt die erste Spalte die Zeilen allein (Tornado), ist eine weitere Textspalte davor nur Zusatz und darf fehlen; bei Von und Nach nicht */
  Z.ersteBenennt = (k) => { const d = GS.MODULE[k].beispiel.daten, l = d ? d.zeilen.map((z) => String(z[0])) : []; return l.length > 1 && new Set(l).size === l.length; };
  /* Wasserfall ohne Angaben zur Art: Entspricht die letzte Zeile der Summe aller vorigen, ist sie das Ergebnis und keine weitere Erhöhung; eine
     Zeile „Zwischensumme“, die zum Stand bis dahin passt, ist ein Zwischenstand */
  Z.schlusssumme = (ng) => {
    if (ng.modul !== 'wasserfall') return; const sp = ng.daten.spalten, a = sp.findIndex((s) => s.k === 'art'), w = sp.findIndex((s) => s.k === 'wert'), z = ng.daten.zeilen, v = z.map((r) => GS.zahlLesen(r[w]));
    if (a < 0 || w < 0 || z.length < 3 || z.some((r) => r[a] !== '') || v.some((x) => x == null)) return; let s = 0; const nah = (x) => !!x && Math.abs(x - s) <= Math.abs(x) * 0.0005;
    z.forEach((r, i) => { if (i && Z.ZWISCHEN.test(String(r[0]).trim()) && nah(v[i])) r[a] = 'zwischen'; else if (i > 1 && i === z.length - 1 && nah(v[i])) r[a] = 'ende'; else s += v[i]; });
    if (z[z.length - 1][a] !== 'ende') return;
    z[0][a] = 'start'; Z.hinweise.set(ng, (Z.hinweise.get(ng) || []).concat(tt('„{a}“ steht als Ergebnis, weil der Wert der Summe der Schritte entspricht.', { a: z[z.length - 1][0] })));
  };
  /* Zeilen einer Tabelle mit Überschrift in die Spaltenfolge der Grafik bringen (Reiter „Daten“). Ohne Treffer, ohne Beschriftung oder ohne eine
     Pflichtspalte bleibt die Folge der Tabelle. weg: Spalten ohne Platz, die Meldung nennt sie */
  Z.nachKopf = (g, rows) => {
    const m = GS.modulVon(g.modul), so = { rows, weg: [] }; if (!m.daten || !m.daten.spalten || rows.length < 2) return so; const w = GS.max(rows.map((r) => r.length)), zl = rows.slice(1), kopf = GS.range(w).map((c) => String(rows[0][c] == null ? '' : rows[0][c]).trim()), voll = (c) => zl.some((r) => GS.isNum(r[c])) && zl.every((r) => GS.fehlt(r[c]) || GS.isNum(r[c]));
    const marke = GS.range(w).map((c) => (voll(c) ? Z.marke(zl.map((r) => r[c]), kopf[c], c === 0) : null)), R = { kopf, zeilen: zl, marke, art: GS.range(w).map((c) => (zl.every((r) => GS.fehlt(r[c])) ? 'leer' : !voll(c) ? 'text' : marke[c] ? 'marke' : 'zahl')) }, Q = Z.zuordnung(g.modul, R, (g.daten || {}).spalten || [], true);
    if (!Q.treffer || Q.ort[0] < 0 || (m.daten.frei && Q.rest.length) || m.daten.spalten.some((s, i) => Q.ort[i] < 0 && (m.daten.pflicht || []).includes(s.k))) return so;
    const f = Q.ort.concat(Q.mehr); return { rows: rows.map((r) => f.map((c) => (c < 0 || r[c] == null ? '' : r[c]))), weg: Q.rest.map((c) => kopf[c]).filter(Boolean) };
  };
  Z.hinweise = new WeakMap();
  /* Eingefügte Tabelle auf der Form der Grafik selbst. Stehen die Zeitpunkte in den Überschriften, hat Z.erkennen die Tabelle gedreht;
     Formen, deren eigene Spalten Zeitpunkte sind, behalten die Richtung */
  Z.eigene = (g, t) => {
    const sp = (g.daten && g.daten.spalten) || [], za = sp.filter((s) => s.typ === 'zahl').map((s) => s.label || s.k), tx = sp.findIndex((s) => s.typ === 'text');
    const quer = Z.zeitlich(za) && !(tx >= 0 && Z.zeitlich(g.daten.zeilen.map((z) => z[tx])));
    return (t.gedreht && !quer && Z.alsModul(g.modul, t, g)) || Z.direkt(g.modul, t, g, true) || Z.alsModul(g.modul, t, g) || (() => {
      /* Formen mit Zeitpunkten als Zahl (Regression, Streuung): Das Jahr ist dort ein Wert */
      const m = GS.modulVon(g.modul), w = t.alsWerte && m.daten && (m.daten.spalten || []).some((s) => s.typ === 'zahl' && Z.ZEITPLATZ.test(s.label)) ? t.alsWerte() : null; return w && w.art === 'tabelle' ? Z.direkt(g.modul, w, g, true) || Z.alsModul(g.modul, w, g) : null;
    })();
  };
  Z.taugt = async (ng) => {
    try { const sz = await GS.resolve(ng, { theme: A.p.meta.gestaltung, projekt: A.p }); return !sz.warn.some((w) => !GS.LUECKENTEXTE.has(w)) && sz.els.length > 4 && !sz.els.some((e) => e.t === 'text' && (e.overflow || (e.size < 19.5 && !e.hit))); } catch (e) { return false; }
  };
  /* Zeichnet die Form überhaupt etwas, auch wenn sie dazu Hinweise gibt? */
  Z.zeichnet = async (g) => { try { const sz = await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: A.p }); return sz.els.length > 4 && !sz.platzhalter; } catch (e) { return false; } };
  /* Meldungen der Form, etwa „Mindestens fünf Werte nötig“ */
  Z.meldungen = async (g) => { try { return (await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: A.p })).warn.slice(0, 2); } catch (e) { return []; } };
  Z._fc = new Map();
  /* ersatz: dieselbe Grafik mit den Rechengrößen des Beispiels, falls die Form ohne sie nichts zeichnen kann */
  Z.formen = async (g, tab0, max, ersatz) => {
    const tab = tab0 || Z.tabelleAus(g); if (!tab) return [];
    const key = A.p.meta.gestaltung + '|' + GS.inhalt + '|' + g.modul + '|' + (tab0 ? 'neu' : '') + GS.hash(JSON.stringify([tab, g.titel, g.untertitel, g.quelle, g.felder, g.format, ersatz ? ersatz.felder : 0]));
    if (Z._fc.has(key)) return Z._fc.get(key);
    const zeit = Z.zeitlich(tab.zeilen.map((z) => z[0]));
    const prio = (tab0 ? [g.modul] : []).concat(zeit ? ['linie', 'saeulen', 'flaeche', 'stufen', 'balken', 'index'] : ['balken', 'saeulen', 'donut', 'radialbalken', 'linie'], ['treemap', 'heatmap', 'spinne', 'neigung', 'hantel', 'punktmatrix', 'planist']);
    const keys = Array.from(new Set(prio.concat(GS.MODUL_ORDER))).filter((k) => GS.MODULE[k] && GS.MODULE[k].daten && (tab0 || k !== g.modul));
    const out = []; let versuche = 0;
    const dazu = async (k, ng, schwach) => out.push({ k, g: ng, svg: await A.thumb(ng, 260), schwach: !!schwach, fehlt: Z.fehlt.get(ng) || [], hinweise: (Z.hinweise.get(ng) || []).concat(k === g.modul ? await Z.meldungen(ng) : []) });
    for (const k of keys) {
      if (out.length >= (max || 8) || versuche >= 45) break;
      if (tab0 && k === g.modul) {
        /* eigene Form: zuerst ohne die Rechengrößen des Beispiels, sonst mit ihnen; der Dialog nennt sie */
        const a = Z.eigene(g, tab), b = a && ersatz ? Z.eigene(ersatz, tab) : null; versuche++;
        if (a && await Z.taugt(a)) await dazu(k, a); else if (b && await Z.taugt(b)) await dazu(k, b);
        else if (a && Z.direkt(k, tab, g, true)) { const da = await Z.zeichnet(a) ? a : b && await Z.zeichnet(b) ? b : null; await dazu(k, da || a, !da); }
        continue;
      }
      const ng = (tab0 && Z.direkt(k, tab, g, false)) || Z.alsModul(k, tab, g); if (!ng) continue;
      versuche++;
      if (await Z.taugt(ng)) await dazu(k, ng);
    }
    if (Z._fc.size > 30) Z._fc.clear();
    Z._fc.set(key, out);
    return out;
  };
  /* Wechsel der Form: Bildunterschriften (Titel, Text, Notiz, Haltezeit je Schritt) wandern mit, wenn die neue Form gleich viele
     Schritte hat; sonst und bei Anpassungen an einzelnen Elementen sagt die Meldung, was entfällt (Rückgängig holt es zurück). */
  Z.SCHRITT_FELDER = ['titel', 'text', 'notiz', 'halten'];
  Z.formWechseln = async (ng) => {
    if (!ng) return A.toast(tt('Diese Form passt nicht zu den Inhalten.'));
    const basis = A.g(), name = mname(ng.modul);
    ng = GS.clone(ng);
    const wert = (s, f) => s && s[f] != null && s[f] !== '';
    const alt = (basis && basis.schritte) || [], mitText = alt.some((s) => Z.SCHRITT_FELDER.some((f) => wert(s, f)));
    let schritteWeg = false;
    if (mitText) {
      const zahl = async (g) => { try { return (await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: A.p })).steps.length; } catch (e) { return -1; } };
      const nAlt = await zahl(basis), nNeu = await zahl(ng);
      if (A.g() !== basis) return;
      if (nAlt > 0 && nAlt === nNeu) ng.schritte = alt.map((s) => { const o = {}; Z.SCHRITT_FELDER.forEach((f) => { if (wert(s, f)) o[f] = s[f]; }); return o; });
      else schritteWeg = true;
    }
    const anpWeg = !!(basis && basis.anpassungen && Object.keys(basis.anpassungen).length);
    A.sel = null; Z.editorZu(true);
    A.commit(() => { A.ersetzeAktuelle(ng); }, { was: 'alles' });
    const msg = schritteWeg && anpWeg ? 'Jetzt als „{m}“. Bildunterschriften (andere Schrittzahl) und Anpassungen an einzelnen Elementen entfallen; Rückgängig holt sie zurück.'
      : schritteWeg ? 'Jetzt als „{m}“. Die Bildunterschriften passen nicht zur neuen Schrittzahl und entfallen; Rückgängig holt sie zurück.'
        : anpWeg ? 'Jetzt als „{m}“. Anpassungen an einzelnen Elementen entfallen; Rückgängig holt sie zurück.' : 'Jetzt als „{m}“';
    A.toast(tt(msg, { m: name }), tt('Rückgängig'), () => A.undo());
  };
  Z.formenRendern = async () => {
    const P = Z.pFormen; if (!P) return;
    P.hidden = !(Z.an.formen && darf()); if (P.hidden) return;
    const g = A.g(), tok = Z._ft = (Z._ft || 0) + 1;
    if (!P.firstChild) P.innerHTML = panelKopf(tt('Dieselben Inhalte in anderer Form'), 'bz-formen', '<span class="bz-hinweis">' + esc(tt('Ein Klick wechselt, Titel und Werte wandern mit')) + '</span>') + '<div class="bz-reihe"><p class="leer">' + esc(tt('Passende Formen werden gesucht …')) + '</p></div>';
    const fs = g ? await Z.formen(g) : []; if (tok !== Z._ft) return;
    const R = $('.bz-reihe', P);
    R.innerHTML = fs.length ? fs.map((f, i) => '<button type="button" class="bz-form" data-i="' + i + '" title="' + esc(GS.MODULE[f.k].kurz ? GS.tm(f.k, GS.MODULE[f.k].kurz) : '') + '"><span class="vorschau">' + f.svg + '</span><b>' + esc(mname(f.k)) + '</b></button>').join('') : '<p class="leer">' + esc(g && Z.tabelleAus(g) ? tt('Für diese Inhalte gibt es keine andere Form mit denselben Daten. Über „Neu“ finden Sie alle Darstellungen.') : tt('Andere Formen gibt es für Grafiken mit einer Tabelle aus Beschriftungen und Zahlen. Über „Neu“ finden Sie alle Darstellungen.')) + '</p>';
    $$('.bz-form', R).forEach((b) => (b.onclick = () => Z.formWechseln(fs[+b.getAttribute('data-i')].g)));
  };
  Z.panele = () => {
    Z.blattRendern(); Z.formenRendern();
    $$('[data-act="bz-blatt"]').forEach((b) => { b.classList.toggle('an', Z.an.blatt); b.setAttribute('aria-pressed', String(Z.an.blatt)); });
    $$('[data-act="bz-formen"]').forEach((b) => { b.classList.toggle('an', Z.an.formen); b.setAttribute('aria-pressed', String(Z.an.formen)); });
  };

  /* ================================================================ 4: Einfügen mit Vorschau */
  Z.erkennen = (txt, ohneMarken) => {
    txt = String(txt || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, ''); if (!txt.trim()) return null;
    const lines = txt.split('\n').map((l) => l.trim()).filter(Boolean), N = GS.Inspektor;
    const liste = (ls) => ({ art: 'liste', zeilen: ls.map((l) => String(l).replace(/^[\s•·*–-]+|^\d+[.)]\s+/, '').trim()).filter(Boolean) });
    let rows = null, einheit = '';
    if (txt.indexOf('\t') >= 0) rows = N.parseTabelle(txt);
    else {
      const pm = lines.map((l) => /^[\s•·*–-]*(?:\d+[.)]\s+)?(.+?)\s*[:;=|]?\s+([−–-]?\d[\d.,]*)\s*(%|[A-Za-zÄÖÜäöü€$.]+(?: [A-Za-zÄÖÜäöü€$.]+)?)?$/.exec(l));
      if (lines.length >= 2 && pm.every(Boolean)) { rows = pm.map((m) => [m[1].replace(/[:;=|]$/, '').trim(), m[2]]); const u = pm.map((m) => m[3] || ''); if (u[0] && u.every((x) => x === u[0])) einheit = u[0]; }
      else if (lines.length >= 2 && lines.every((l) => l.split(';').length > 1)) rows = N.parseTabelle(txt);
      /* nur Zahlen untereinander, wahlweise mit Überschrift: eine Zahlenspalte */
      else if (lines.length >= 3 && lines.slice(1).every((l) => GS.isNum(l))) rows = lines.map((l) => [l]);
      else return lines.length >= 2 ? liste(lines) : null;
    }
    if (!rows || rows.length < 1) return null;
    const num = (v) => GS.isNum(v), voll = (rs, c) => rs.some((r) => num(r[c])) && rs.every((r) => GS.fehlt(r[c]) || num(r[c]));
    let w = GS.max(rows.map((r) => r.length)); rows = rows.map((r) => { const x = r.map((v) => String(v == null ? '' : v).trim()); while (x.length < w) x.push(''); return x; });
    /* leere Spalten ohne Überschrift sind Abstand, keine Daten */
    const spaltenDa = GS.range(w).filter((c) => rows.some((r) => r[c] !== '')); rows = rows.map((r) => spaltenDa.map((c) => r[c])); w = spaltenDa.length; const cols = GS.range(w);
    /* Überschrift: ein Wort über einer reinen Zahlenspalte, auch wenn deren erster Wert fehlt oder daneben „+10 %“ als Überschrift steht */
    /* steht die Beschriftung hinten („2025, 2026, Region“), zählt sie für die Prüfung als erste Spalte */
    const vorn = (rs) => { const c0 = cols.filter((c) => !voll(rs.slice(1), c)), f = c0.concat(cols.filter((c) => !c0.includes(c))); return rs.map((r) => f.map((c) => r[c])); };
    const istKopf = (rs) => N.hatKopf(rs) || (rs.length > 1 && num(rs[0][0]) && N.hatKopf(vorn(rs))) || (rs.length > 1 && !num(rs[0][0]) && cols.some((c) => rs[0][c] && !num(rs[0][c]) && !GS.fehlt(rs[0][c]) && (!rs[0].some(num) || !/\d/.test(rs[0][c])) && voll(rs.slice(1), c)));
    /* Titelzeile über der eigentlichen Überschrift */
    /* „KW, 1, 2, 3“: Nummern als Überschriften unter einem Zeitwort */
    const zwort = (r) => String(r[0]).split(/[\\/]/).map((x) => x.trim()).find((x) => Z.ZEITGANZ.test(x)), nrKopf = (r) => r.length > 2 && !!zwort(r) && r.slice(1).every((v, i) => /^\d{1,2}$/.test(v) && +v === +r[1] + i);
    if (w > 1 && rows.length > 2 && rows[0].filter(Boolean).length === 1 && rows[1].filter(Boolean).length > 1 && istKopf(rows.slice(1))) rows = rows.slice(1);
    const nk = rows.length > 1 && nrKopf(rows[0]), kopf = nk || istKopf(rows) ? rows.shift() : null; if (nk) { const wo = zwort(kopf); for (let c = 1; c < w; c++) kopf[c] = (/^kalenderwoche$/i.test(wo) ? 'KW' : wo) + ' ' + kopf[c]; }
    const alle = cols.filter((c) => voll(rows, c)), fm = N.formate(rows); if (!alle.length) return liste(rows.map((r) => r.filter(Boolean).join(' ')));
    /* Jahre, Nummern und Postleitzahlen sind Beschriftungen, keine Messwerte */
    const marke = cols.map((c) => (alle.includes(c) && !ohneMarken ? Z.marke(rows.map((r) => r[c]), kopf && kopf[c], c === 0) : null)); if (alle.every((c) => marke[c])) marke[alle[alle.length - 1]] = null;
    /* „Person, Woche, Stunden“: Hinter einem Namen, der jede Zeile eindeutig benennt, sind Wochen, Monate und Tage Messwerte; nur Jahreszahlen nicht */
    cols.forEach((c) => { if (marke[c] === 'zeit' && rows.every((r) => GS.fehlt(r[c]) || +r[c] < 1000) && cols.some((q) => q < c && !alle.includes(q) && rows.some((r) => r[q]) && new Set(rows.map((r) => r[q])).size === rows.length)) marke[c] = null; });
    const leer = cols.filter((c) => rows.every((r) => GS.fehlt(r[c]))), texte = cols.filter((c) => !alle.includes(c) && !leer.includes(c)), zeit = cols.filter((c) => marke[c] === 'zeit'), kenn = cols.filter((c) => marke[c] === 'kennung');
    const wert = (r, c) => (num(r[c]) ? GS.zahlLesen(r[c], fm[c]) : ''), nah = (a, b) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 0.0005);
    /* Summenspalten: „Gesamt“ als Summe der übrigen oder neben Zeitpunkten, dort auch „Veränderung“; Summenzeilen: „Summe“ als Summe der übrigen Zeilen */
    let zc = alle.filter((c) => !marke[c]); const T0 = texte.concat(zeit), grobSp = kopf ? Z.grob(zc.map((c) => kopf[c])) : [], summe = !kopf ? [] : zc.filter((c) => { const o = zc.filter((x) => x !== c), n = o.filter((x) => !Z.SUMME.test(kopf[x]) && !Z.VERGLEICH.test(kopf[x])); if (n.length < 2) return false; if (grobSp[zc.indexOf(c)]) return true; return Z.SUMME.test(kopf[c]) ? Z.zeitlich(n.map((x) => kopf[x])) || rows.every((r) => nah(GS.sum(n.map((x) => wert(r, x))), +wert(r, c))) : Z.VERGLEICH.test(kopf[c]) && Z.zeitlich(n.map((x) => kopf[x])); }); zc = zc.filter((c) => !summe.includes(c));
    const zwi = rows.map((r) => T0.some((c) => Z.ZWISCHEN.test(r[c]))), grobZ = T0.map((c) => Z.grob(rows.map((r) => r[c]))).reduce((a, b) => a.map((x, i) => x || b[i]), rows.map(() => false));
    const summen = rows.length < 3 ? [] : GS.range(rows.length).filter((i) => zwi[i] || grobZ[i] || T0.some((c) => Z.SUMME.test(rows[i][c])) && zc.every((c) => { const s = GS.sum(rows.filter((_, q) => q !== i && !zwi[q]).map((r) => +wert(r, c))); return GS.fehlt(rows[i][c]) || nah(s, +wert(rows[i], c)); }));
    const name = (c) => (kopf && kopf[c === w ? mc : c]) || (zc.includes(c) ? (zc.length === 1 ? GS.tg('Wert') : GS.tg('Reihe {n}', { n: zc.indexOf(c) + 1 })) : GS.tg('Spalte {n}', { n: c + 1 }));
    if (!einheit) einheit = Z.einheitAus(kopf, rows, zc);
    const roh = { kopf, zeilen: rows, marke, summen, namen: cols.map(name), art: cols.map((c) => (summe.includes(c) ? 'summe' : zc.includes(c) ? 'zahl' : marke[c] ? 'marke' : leer.includes(c) ? 'leer' : 'text')) };
    let T = T0.sort((p, q) => p - q), zz = rows.filter((_, i) => !summen.includes(i)), ohne = []; const eindeutig = () => new Set(zz.map((r) => T.map((c) => r[c]).join('\t'))).size === zz.length;
    /* Jahr und Monat (Quartal, Woche) in zwei Spalten ergeben zusammen einen Zeitpunkt: „Jan 2025“ */
    const jc = T.find((c) => kopf && Z.ZEITGANZ.test(kopf[c]) && zz.every((r) => /^(?:19|20)\d{2}$/.test(r[c]))), mc = jc === undefined ? undefined : T.find((c) => c !== jc && zz.every((r) => Z.zeitMit(r[c], kopf[c], 2025)));
    if (mc !== undefined) { zz = zz.map((r) => r.concat(Z.zeitMit(r[mc], kopf[mc], r[jc]))); const zf = Z.zeitfolge(zz.map((r) => r[w])); zz = zf.map((i) => zz[i]); T = [w].concat(T.filter((c) => c !== jc && c !== mc)); marke[w] = 'zeit'; }
    /* Nummern benennen die Zeilen, wenn sonst nichts sie unterscheidet */
    if (kenn.length && (!T.length || !eindeutig())) { T.push(kenn.shift()); T.sort((p, q) => (q === w) - (p === w) || p - q); }
    const mehrfach = (c) => new Set(zz.map((r) => r[c])).size < zz.length, reihe = (c) => ({ label: name(c) }); let t = null;
    /* zwei Beschriftungen und eine Zahl, die erste wiederholt sich: Kreuztabelle, die Zeit liegt auf der Achse */
    if (T.length === 2 && zc.length === 1 && mehrfach(T[0]) && new Set(zz.map((r) => r[T[0]] + '\t' + r[T[1]])).size === zz.length) {
      const zt0 = marke[T[0]] === 'zeit' || (marke[T[1]] !== 'zeit' && Z.zeitlich(zz.map((r) => r[T[0]]))), kc = zt0 ? T[0] : T[1], rc = zt0 ? T[1] : T[0], eind = (c) => Array.from(new Set(zz.map((r) => r[c]))), rn = eind(rc), kn = eind(kc);
      if (rn.length <= 12 && zz.length * 2 >= rn.length * kn.length) t = { art: 'tabelle', kreuz: true, einheit, katLabel: name(kc), reihen: rn.map((l) => ({ label: l })), zeilen: kn.map((l) => [l].concat(rn.map((q) => { const z = zz.find((r) => r[kc] === l && r[rc] === q); return z ? wert(z, zc[0]) : ''; }))), lang: zz.map((r) => [r[T[0]] + ', ' + r[T[1]], wert(r, zc[0])]), langLabel: name(T[0]) + ', ' + name(T[1]), wertLabel: name(zc[0]) };
    }
    if (!t) {
      /* eine Beschriftung genügt, wenn sie jede Zeile eindeutig benennt; es gilt die erste von links, sonst sind sie zusammengesetzt */
      const ein1 = T.filter((c) => !mehrfach(c))[0], lab = T.length < 2 ? T : ein1 != null ? [ein1] : T; ohne = T.filter((c) => !lab.includes(c)).map(name);
      t = { art: 'tabelle', einheit, katLabel: (lab.length && kopf ? lab.map((c) => kopf[c === w ? mc : c]).filter(Boolean).join(', ') : '') || GS.tg('Kategorie'), reihen: zc.map(reihe), zeilen: zz.map((r, i) => [lab.length ? lab.map((c) => r[c]).join(', ') : String(i + 1)].concat(zc.map((c) => wert(r, c)))) };
      /* Zeit in den Spaltenköpfen: Tabelle drehen, damit die Zeit auf der Achse liegt */
      if (kopf && zc.length >= 3 && (zc.length > zz.length || zz.length <= 6) && Z.zeitlich(zc.map((c) => kopf[c])) && !Z.zeitlich(t.zeilen.map((z) => z[0]))) t = { art: 'tabelle', gedreht: true, einheit, katLabel: GS.tg('Zeitpunkt'), reihen: t.zeilen.map((z) => ({ label: z[0] })), zeilen: zc.map((c, j) => [kopf[c]].concat(t.zeilen.map((z) => z[1 + j]))) };
    }
    if (marke.some(Boolean) && !ohneMarken) t.alsWerte = () => Z.erkennen(txt, true);
    t.ohneText = ohne.length > 0; t.ohne = ohne.concat(kenn.map(name), summe.map(name), leer.filter((c) => kopf && kopf[c]).map(name), summen.map((i) => rows[i][T[0] == null ? 0 : T.find((c) => Z.SUMME.test(rows[i][c])) || T[0]])); t.roh = roh;
    return t;
  };
  Z.ZWISCHEN = /^(?:zwischensumme|teilsumme|sub-? ?total)$/i;
  Z.SUMME = /^(?:(?:end|gesamt|zwischen|teil)?summe|gesamt(?:ergebnis|wert)?|insgesamt|(?:grand |sub)?total|sum|overall)$/i;
  Z.VERGLEICH = /^(?:veränderung|änderung|abweichung|differenz|change|delta|variance|growth|wachstum|durchschnitt|schnitt|mittel(?:wert)?|average|avg)\b|^[Δø]/i;
  /* Zahlenspalte, die nur benennt: 'zeit' (Jahre, Monate, Wochen) oder 'kennung' (Nummer, Postleitzahl), sonst null. Überschrift und Werte müssen
     zusammenpassen: „Vorjahr“, „Jahr 1“, „KW 1“ oder „Kosten pro Jahr“ stehen über Messwerten, „Jahr“ über 2024 nicht */
  Z.ZEITGANZ = /^(?:(?:(?:geschäfts|berichts|kalender|haushalts|fiskal)?jahr|(?:fiscal |calendar )?year|fy|gj)|monat|month|quartal|quarter|kw|kalenderwoche|(?:calendar )?week|woche|tag|day|stunde|hour|uhrzeit|periode|period|zeitpunkt|zeit|time|datum|date)$/i;
  Z.KENNUNG = /^(?:(?:lfd\.?|laufende)\s*)?(?:nr|id|pos|position|nummer|#)\.?$|^no\.$|^(?:plz|postleitzahl|zip(?:[ -]?code)?|postal ?code|postcode|konto|kostenstelle|cost cent(?:er|re)|account)$|\S(?:nummer|nr\.?)$|\S[-_ .]+(?:id|nr\.?|number|no\.|code)$/i;
  Z.KEINJAHR = /vorjahr|letzt\w*\s+jahr|(?:last|prior|previous)\s+(?:year|month|quarter|week)|(?:^|\s)(?:pro|je|per|im|an?|each|every)\s+(?:jahr|monat|woche|tag|year|month|week|day)|\/\s*(?:jahr|year)/i;
  Z.JAHRWORT = /(?:^|[\s-])(?:[a-zäöüß]*jahr(?:gang|eszahl)?|[a-z]*year|fy|gj)(?:$|[\s-])/i;
  Z.marke = (werte, kopf, erste) => {
    const v = werte.map((x) => String(x == null ? '' : x).trim()).filter((x) => !GS.fehlt(x)), k = String(kopf || '').replace(/\s*\([^)]*\)\s*$/, '').trim(), jede = (r) => v.every((x) => r.test(x)), eindeutig = new Set(v).size === v.length; if (!v.length) return null;
    if (jede(/^(?:0?[1-9]|1[0-2])\.(?:19|20)\d{2}$/) && (Z.ZEITGANZ.test(k) || v.some((x) => /^0/.test(x)))) return 'zeit';
    if (!jede(/^\d+$/)) return null; if (v.some((x) => /^0\d+$/.test(x))) return Z.ZEITGANZ.test(k) ? 'zeit' : 'kennung';
    if (jede(/^(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])$/)) return 'zeit'; const jahre = jede(/^(?:1[89]|2[01])\d{2}$/);
    if (!k) return erste && jahre && eindeutig ? 'zeit' : null; if (Z.KEINJAHR.test(k)) return null;
    /* „Baujahr“ und „Year built“ sind Jahre, „Jahresumsatz“ nicht */
    if (jahre && Z.JAHRWORT.test(k)) return 'zeit';
    /* Ränge von 1 bis zur Zahl der Zeilen */
    if (/^(?:rang|platz|platzierung|rank|ranking|place)$/i.test(k)) return v.every((x) => +x >= 1 && +x <= werte.length) ? 'kennung' : null;
    /* „Zeit“ über 45, 30, 12 ist eine Dauer, vor allem mit Einheit in Klammern oder hinter einem Namen */
    if (/^(?:zeit|time|datum|date)$/i.test(k) && (!erste || /\(/.test(kopf))) return null;
    if (Z.ZEITGANZ.test(k)) { const g = /monat|month/i.test(k) ? 12 : /quart/i.test(k) ? 4 : /kw|woche|week/i.test(k) ? 53 : /^(?:stunde|hour|uhrzeit)$/i.test(k) ? 24 : /^(?:tag|day)$/i.test(k) ? 366 : Infinity; return v.every((x) => +x <= g) ? 'zeit' : null; }
    /* 1, 2, 3 in der ersten Spalte (Sterne, Alter, Stufe) zählt die Zeilen durch */
    if (erste && v.length > 2 && v.every((x, i) => !i || +x - v[i - 1] === +v[1] - v[0]) && Math.abs(v[1] - v[0]) === 1) return 'kennung';
    /* wiederholte Kostenstellen und Kundennummern sind keine Werte; eine kurze wiederholte „Nr.“ kann einer sein */
    return Z.KENNUNG.test(k) && !/^(?:total|anzahl|average|gesamt|avg)/i.test(k) && (eindeutig || (k.length > 3 && v[0].length > 2 && v.every((x) => x.length === v[0].length))) ? 'kennung' : null;
  };
  /* Einheit am Ende einer Überschrift: „Umsatz in Mio. Euro“, „Quote (%)“, „Umsatz, Tsd. Euro“, „Umsatz Mio. €“; nur bekannte Einheiten, sonst null */
  Z.EINHEITEN = (() => {
    const geld = '(?:€|EUR|Euro|\\$|USD|US-Dollar|£|GBP|CHF|Franken)', gr = '(?:Tsd\\.?|Tausend|Mio\\.?|Mrd\\.?|thousand|million|billion)';
    const betrag = gr + '\\s*' + geld + '|T(?:EUR|€)|k€|M€|' + geld + '\\s?(?:k|m|bn|tn|thousand|million|billion)';
    return new RegExp('^(.*?\\S)(?:\\s+(?=(?:' + betrag + ')$)|\\s+in\\s+|\\s*,\\s*|\\s*[([]\\s*(?:in\\s+)?)(' + betrag + '|' + geld + '|' + gr + '(?:\\s+[A-Za-zÄÖÜäöüß]+)?|%|‰|Prozent|percent|Stück|Stk\\.?|pieces|h|Std\\.?|Stunden|hours|Min\\.?|Minuten|minutes|Sekunden|seconds|Tagen?|days|Wochen|weeks|Monaten?|months|Jahren?|years|kg|t|Tonnen|tonnes|tons|km|m²|qm|km²|Liter|kWh|MWh|GWh|TWh|kW|MW|GW|°C|PT|FTE|VZÄ)\\s*[)\\]]?$', 'i');
  })();
  Z.kopfEinheit = (s) => { const m = Z.EINHEITEN.exec(String(s == null ? '' : s).trim()); return m ? { name: m[1].trim(), einheit: /^(?:prozent|percent)$/i.test(m[2]) ? '%' : m[2].replace(/^(Jahre|Tage|Monate)n$/, '$1') } : null; };
  /* gemeinsame Einheit der Zahlenspalten: aus allen Überschriften gleich oder an jeder Zahl gleich, sonst '' */
  Z.einheitAus = (kopf, rows, zc) => {
    const k = zc.map((c) => (Z.kopfEinheit(kopf && kopf[c]) || {}).einheit || ''); if (k[0] && k.every((x) => x === k[0])) return k[0]; if (k.some(Boolean)) return '';
    const z = [].concat(...zc.map((c) => rows.map((r) => r[c]).filter((v) => !GS.fehlt(v)).map((v) => { const s = String(v).trim(), m = /(%|‰|€|\$|£|EUR|USD|GBP|CHF)$/i.exec(s) || /^[+−-]?\s*(€|\$|£|EUR|USD|GBP|CHF)/i.exec(s); return m ? m[1] : ''; })));
    return z.length && z[0] && z.every((x) => x === z[0]) ? z[0] : '';
  };
  Z.listeAus = (g, zeilen) => {
    const m = GS.modulVon(g.modul), f = (m.felder || []).find((x) => x.typ === 'liste'); if (!f) return null;
    const sub = f.sub || [], tk = (sub.find((s) => (!s.typ || s.typ === 'text' || s.typ === 'area') && !/^(id|von|nach)$/.test(s.k)) || {}).k; if (!tk) return null;
    const alt = Array.isArray(g.felder[f.k]) ? g.felder[f.k] : [], ng = GS.clone(g);
    ng.felder[f.k] = zeilen.map((t, i) => { const o = GS.clone(alt[i] || alt[alt.length - 1] || {}); if (i >= alt.length && sub.some((s) => s.k === 'id')) o.id = 'n' + (i + 1); o[tk] = t; return o; });
    return { g: ng, feld: f.label ? GS.tm(g.modul, f.label) : f.k };
  };
  /* Eigene Zahlen auf einer Beispielgrafik: Titel, Quelle, Schritte und Hervorhebung gehören zum Beispiel und wandern nicht mit */
  Z.ohneBeispieltexte = (g) => Object.assign(GS.clone(g), { titel: '', untertitel: '', quelle: '', fussnote: '', alt: '', kennzeichnung: '', schritte: [], extras: [], anpassungen: {}, felder: Object.assign({}, g.felder, g.felder && g.felder.hebe ? { hebe: '' } : null) });
  /* Steht in der Grafik noch das Beispiel der Form? Nicht jedes heißt „Beispielwerte“: Business Case und Tornado tragen „Annahme“, andere nichts.
     Tabelle oder Titel müssen dem Beispiel gleichen; nurTabelle: allein die Tabelle */
  Z.istBeispiel = (g, nurTabelle) => {
    const m = g && GS.MODULE[g.modul]; if (!m || !m.beispiel) return false; const j = (z) => JSON.stringify((z || []).map((r) => r.map((v) => (v == null ? '' : v))));
    return [GS.beispielVon(g.modul), m.beispiel].some((b) => b && ((g.daten && b.daten && g.daten.zeilen.length && j(g.daten.zeilen) === j(b.daten.zeilen)) || (!nurTabelle && !!b.titel && g.titel === b.titel)));
  };
  /* Auch Einheit, Achsentitel, Ziele, Budgets und andere Angaben des Beispiels gehören nicht zu eigenen Zahlen: zurück auf die Vorgabe der
     Form. Eine Vorgabe mit Größenordnung („Mio. Euro“) entfällt ebenfalls. nurEinheit: allein das Feld „einheit“ */
  Z.GROESSE = /Tsd|Mio|Mrd|^k\s|\b(?:EUR|USD|GBP|CHF)\s?(?:k|m|bn|tn)\b|^(?:k|m|bn|tn)$|thousand|million|billion/i;
  Z.ohneBeispielangaben = (g, nurEinheit) => {
    const m = GS.modulVon(g.modul), bs = [GS.beispielVon(g.modul), m.beispiel].map((b) => (b && b.felder) || {}), std = (m.key && GS.neueGrafik(g.modul, false).felder) || {}, f = Object.assign({}, g.felder), j = JSON.stringify;
    (m.felder || []).forEach((d) => {
      const k = d.k, v = f[k]; if (d.typ === 'auswahl' || d.typ === 'bool' || k === 'dec' || (nurEinheit && k !== 'einheit') || v == null || v === '') return;
      if (bs.some((b) => b[k] !== undefined && j(b[k]) === j(v))) f[k] = std[k] === undefined ? (d.typ === 'liste' ? [] : '') : GS.clone(std[k]);
      if (/einheit/i.test(k) && j(f[k]) === j(std[k]) && Z.GROESSE.test(String(f[k]))) f[k] = '';
    });
    return Object.assign(GS.clone(g), { felder: f });
  };
  /* Zahlenangaben einer Form, die eine Rechnung oder ein Urteil bestimmen und nicht aus der Tabelle stammen, als Text „Preis je Stück 49“.
     Angaben nur zur Darstellung (Klassen, Höhenstufen, Startwert des Zufalls …) zählen nicht dazu */
  Z.DARSTELLUNG = new Set(['dec', 'topn', 'top', 'klassen', 'stufen', 'fokus', 'paare', 'lauf', 'basis', 'basiswert', 'baender', 'winkel', 'sonstigeAb', 'prognoseAb', 'glaettung', 'spalten', 'xMin', 'xMax', 'maxK', 'gruppen', 'einzeln', 'spuren', 'startwert', 'wiederholungen', 'varianten', 'partner', 'schnittKurz', 'schnittLang', 'extreme', 'plaetze', 'bruecken', 'groesse', 'anzahl']);
  Z.vorgaben = (g, einheit) => {
    const m = GS.modulVon(g.modul), bs = [GS.beispielVon(g.modul), m.beispiel].map((b) => (b && b.felder) || {});
    return (m.felder || []).filter((d) => { const v = (g.felder || {})[d.k]; if (d.k === 'einheit' && d.typ === 'text') return !!v && v === d.std && v !== einheit && !(g.daten && g.daten.spalten.some((s) => String(s.label || '').includes(v))); return d.typ === 'zahl' && !Z.DARSTELLUNG.has(d.k) && GS.zahlLesen(v) != null && (String(v) === String(d.std) || bs.some((b) => String(b[d.k]) === String(v))); }).map((d) => GS.tm(g.modul, d.label) + '\u00a0' + (d.typ === 'zahl' ? GS.fmt(GS.num(g.felder[d.k])) : GS.tm(g.modul, g.felder[d.k])));
  };
  Z.kurzliste = (l, n) => l.slice(0, n).join(', ') + (l.length > n ? ' ' + tt('und {n} weitere', { n: GS.fmt(l.length - n, 0) }) : '');
  Z.einfuegen = async (txt) => {
    const alt = A.g(), t = Z.erkennen(txt), bsp = !!(alt && t && t.art === 'tabelle' && (alt.kennzeichnung === 'beispiel' || Z.istBeispiel(alt))), ersatz = bsp ? Z.ohneBeispielangaben(Z.ohneBeispieltexte(alt), true) : null, g = bsp ? Z.ohneBeispielangaben(Z.ohneBeispieltexte(alt)) : alt;
    if (!g || !t) return A.toast(tt('In der Zwischenablage steht nichts, das sich als Tabelle oder Liste lesen lässt.'));
    const box = el('div', 'bz-einf');
    let wahl = [], akt = 0, neuAnlegen = bsp;
    if (t.art === 'liste') {
      const l = Z.listeAus(g, t.zeilen);
      if (!l) return A.toast(ttn(t.zeilen.length, '1 Stichpunkt erkannt, aber diese Darstellung hat keine Liste. Wählen Sie über „Neu“ eine Darstellung mit Liste.', '{n} Stichpunkte erkannt, aber diese Darstellung hat keine Liste. Wählen Sie über „Neu“ eine Darstellung mit Liste.'));
      wahl = [{ k: g.modul, g: l.g, svg: await A.thumb(l.g, 260), ok: await Z.taugt(l.g) }];
      box.innerHTML = '<p><b>' + esc(ttn(t.zeilen.length, '1 Stichpunkt erkannt.', '{n} Stichpunkte erkannt.')) + '</b> ' + esc(tt('Sie ersetzen die Einträge unter „{f}“; Symbole und Verbindungen der bisherigen Einträge bleiben, soweit vorhanden.', { f: l.feld })) + '</p>';
    } else {
      wahl = await Z.formen(g, t, 6, ersatz);
      if (!wahl.length) return A.toast(tt('Tabelle erkannt, aber keine Darstellung passt zu {r} und {z}.', { r: ttn(t.reihen.length, '1 Reihe', '{n} Reihen'), z: ttn(t.zeilen.length, '1 Zeile', '{n} Zeilen') }));
      const namen = t.reihen.map((r) => r.label).slice(0, 4).join(', ') + (t.reihen.length > 4 ? ' …' : '');
      box.innerHTML = '<p><b>' + esc(tt('Tabelle erkannt:')) + '</b> ' + esc(tt(t.einheit ? '{z} unter „{k}“, {r} ({l}), Einheit {e}. So sähe es aus:' : '{z} unter „{k}“, {r} ({l}). So sähe es aus:', { z: ttn(t.zeilen.length, '1 Zeile', '{n} Zeilen'), k: t.katLabel, r: t.reihen.length === 1 ? tt('eine Reihe') : ttn(t.reihen.length, '1 Reihe', '{n} Reihen'), l: namen, e: t.einheit })) + '</p>';
    }
    /* vorausgewählt ist die erste Darstellung, die mit diesen Zahlen etwas zeigt */
    akt = Math.max(0, wahl.findIndex((f) => !f.schwach));
    const R = el('div', 'bz-reihe gross'); box.appendChild(R);
    /* Was die gewählte Darstellung weglässt, nicht kennt oder nicht aus der Tabelle nimmt */
    const H = el('div', 'bz-dazu'); H.setAttribute('role', 'status'); box.appendChild(H);
    const angaben = (f) => (t.art === 'tabelle' && (bsp || f.k !== g.modul) ? Z.vorgaben(f.g, t.einheit) : []);
    const dazu = () => { const f = wahl[akt], l = f.schwach ? [] : (f.hinweise || []).slice(), v = angaben(f), leer = wahl.find((x) => x.schwach); if (leer) l.push(tt('„Diese Darstellung“ bleibt leer: {l}', { l: leer.hinweise.join(' ') || tt('Die Zahlen passen nicht zu ihr.') })); if (f.fehlt && f.fehlt.length) l.unshift(tt('Nicht enthalten: {l}.', { l: Z.kurzliste(f.fehlt, 5).replace(/\.$/, '') })); if (v.length) l.push(tt('Nicht aus Ihrer Tabelle: {l}. Ändern lassen sich diese Angaben im Reiter „Inhalt“.', { l: Z.kurzliste(v, 4) })); H.innerHTML = l.map((x) => '<p>' + I('info') + '<span>' + esc(x) + '</span></p>').join(''); };
    const opt = el('div', 'feld zeile', '<input type="checkbox" class="schalter" id="bz-neu"' + (bsp ? ' checked' : '') + '><label for="bz-neu">' + esc(tt('Als neue Grafik dahinter anlegen statt diese zu ersetzen')) + '</label>'); box.appendChild(opt);
    const zeig = () => { R.innerHTML = wahl.map((f, i) => '<button type="button" class="bz-form' + (i === akt ? ' aktiv' : '') + '" data-i="' + i + '"' + (i === akt ? ' data-fokus' : '') + ' aria-pressed="' + (i === akt) + '"><span class="vorschau">' + f.svg + '</span><b>' + esc(f.k === g.modul ? tt('Diese Darstellung') : mname(f.k)) + '</b></button>').join(''); $$('.bz-form', R).forEach((b) => (b.onclick = () => { akt = +b.getAttribute('data-i'); zeig(); $('[data-fokus]', R).focus(); })); dazu(); };
    zeig();
    $('#bz-neu', box).onchange = (ev) => { neuAnlegen = ev.target.checked; };
    A.dialog({ titel: tk('Einfügen'), inhalt: box, breit: true, knoepfe: [[tt('Abbrechen'), null], [tt('Übernehmen'), () => {
      const ng = GS.clone(wahl[akt].g), v = angaben(wahl[akt]);
      if (neuAnlegen) { ng.id = GS.uid('g'); Object.assign(ng, Z.ohneBeispieltexte(ng)); ng.titel = Z.titelVorschlaege(ng)[0] || ''; const i = A.p.grafiken.findIndex((x) => x.id === A.cur); A.commit(() => A.p.grafiken.splice(i + 1, 0, ng), { was: 'liste' }); A.waehle(ng.id); }
      else { A.sel = null; if (bsp) ng.titel = Z.titelVorschlaege(ng)[0] || ''; A.commit(() => { A.ersetzeAktuelle(ng); }, { was: 'alles' }); }
      A.toast(v.length ? tt('Eingefügt. Prüfen Sie im Reiter „Inhalt“: {l}.', { l: Z.kurzliste(v, 3) }) : neuAnlegen || bsp ? tt('Eingefügt') : tt('Eingefügt. Prüfen Sie, ob Titel und Quelle noch passen.'), tt('Rückgängig'), () => A.undo());
    }, true]] });
  };
  Z.dateiEinfuegen = async (f) => {
    const N = GS.Inspektor;
    if (GS.Datei.istFassung(f)) return GS.Datei.einarbeiten(f);
    try {
      if (/\.xls[xm]$/i.test(f.name)) { const bl = await N.xlsxLesen(await f.arrayBuffer()), b = bl.find((x) => x.zeilen.length) || bl[0]; return Z.einfuegen(N.alsTabText(b.zeilen)); }
      if (/\.(csv|txt|tsv)$/i.test(f.name) || /^text\//.test(f.type)) { const txt = N.textAusBytes(await f.arrayBuffer()), r = N.parseTabelle(txt); return Z.einfuegen(r.length > 1 && r[0].length > 1 ? N.alsTabText(r) : txt); }
      A.toast(tt('Dieses Dateiformat lässt sich nicht einfügen. Möglich sind Excel, CSV, Text und Dateien aus vizfoo.'));
    } catch (e) { A.toast(tt('Datei nicht lesbar: {f}', { f: e.message })); }
  };

  /* ================================================================ 9: Befehlszeile */
  /* Befehle; Werte aus der Eingabe werden sofort festgehalten, nicht erst beim Ausführen */
  /* allgemeine Wörter für „Zeile“: allein kein Name einer neuen Zeile; vor einer Beschriftung („add row Q1 2027“) fallen sie weg */
  Z.ALLGEMEIN = /^(?:(?:a|an|one|new|another|the|next)\s+)?(?:new\s+)?(?:rows?|lines?|entry|entries|items?|data)$|^(?:(?:eine?|neue?|weitere?|die|nächste)\s+)?(?:neue\s+)?(?:zeilen?|einträge?|eintrag|daten)$/i;
  Z.VORWORT = /^(?:(?:a|an|one|new|another|the|next)\s+)?(?:new\s+)?(?:row|line|entry|item)\s*:?\s+(?=\S)|^(?:(?:eine?|neue?|weitere?|die|nächste)\s+)?(?:neue\s+)?(?:zeile|eintrag)\s*:?\s+(?=\S)/i;
  Z.befehle = (q) => {
    const g = A.g(), m = g && GS.modulVon(g.modul), out = [], add = (t, s, f, k) => out.push({ t, s: s || '', f, k: (k || '') });
    const hat = (f) => !!(m && (m.felder || []).some((x) => x.k === f)), bearb = darf() && g;
    let mm;
    if (bearb) {
      if ((mm = /^(?:einheit|unit)\s+(.+)$/i.exec(q)) && hat('einheit')) { const e = mm[1].trim(); add(tt('Einheit „{e}“ setzen', { e }), '', () => A.commit(() => { g.felder.einheit = e; }, { sofort: true }), q); }
      if ((mm = /^(?:titel|title)\s+(.{3,})$/i.exec(q))) { const t = mm[1].trim(); add(tt('Titel setzen: {t}', { t }), '', () => A.commit(() => { g.titel = t; }, { sofort: true }), q); }
      if (g.daten && m.daten) {
        const d = g.daten, kc = katSpalte(g), ls = kc >= 0 ? d.zeilen.map((z) => String(z[kc] == null ? '' : z[kc])) : []; let allg = false;
        /* „Add row“ oder „Zeile anfügen“ meint den allgemeinen Befehl, keine Zeile mit der Beschriftung „row“ oder „Zeile“ */
        if (kc >= 0 && ((mm = /^(.+?)\s+(?:anf(?:ü|ue)gen|hinzuf(?:ü|ue)gen|add|append)$/i.exec(q)) || (mm = /^(?:add|append)\s+(.+)$/i.exec(q)))) { const l = mm[1].trim().replace(Z.VORWORT, '').trim(); if (l && !Z.ALLGEMEIN.test(l)) add(tt('Zeile „{l}“ anfügen', { l }), tt('mit den Werten der letzten Zeile'), () => Z.zeileNeu(l), q); else allg = true; }
        if (kc >= 0 && (mm = /^(.+?)\s*=\s*([−–-]?[\d.,]+)$/.exec(q))) {
          /* längste passende Beschriftung zuerst, damit „AB = 3“ nicht in Zeile „A“ landet */
          const li = mm[1].trim().toLowerCase(), wtxt = mm[2], wert = GS.num(wtxt); let r = -1;
          ls.forEach((l, i) => { if (l && li.indexOf(l.toLowerCase()) === 0 && (r < 0 || l.length > ls[r].length)) r = i; });
          const rest = r >= 0 ? li.slice(ls[r].length).replace(/^[\s,:;]+/, '').trim() : '';
          const zs = d.spalten.map((s, c) => ({ s, c })).filter((x) => x.s.typ === 'zahl'), sp = zs.find((x) => rest && String(x.s.label || x.s.k).toLowerCase().indexOf(rest) === 0) || (rest ? null : zs[0]);
          if (r >= 0 && sp) add(tt('{z} auf {v} setzen', { z: ls[r] + (zs.length > 1 ? ', ' + (sp.s.label || sp.s.k) : ''), v: wtxt }), '', () => A.commit(() => { d.zeilen[r][sp.c] = wert; }, { sofort: true }), q);
        }
        /* allgemeiner Befehl; nach „neue Zeile anfügen“ steht er oben und passt zu allen eingegebenen Wörtern */
        if (kc >= 0) add(tt('Zeile anfügen: {l}', { l: Z.naechstesLabel(ls) }), tt('mit den Werten der letzten Zeile'), () => Z.zeileNeu(), allg ? q : tt('neu plus hinzufügen'));
        if (hat('hebe')) { ls.forEach((l) => add(tt('„{k}“ hervorheben', { k: l }), '', () => A.commit(() => { g.felder.hebe = l; }, { sofort: true }), tt('betonen'))); if (g.felder.hebe) add(tt('Hervorhebung aufheben'), '', () => A.commit(() => { g.felder.hebe = ''; }, { sofort: true })); }
      }
      [['titel', 'Titel ändern'], ['untertitel', 'Untertitel ändern'], ['quelle', 'Quelle ändern']].forEach(([k, t]) => add(tt(t), tt('direkt in der Grafik'), () => Z.editor(k) || (A.tab = 'inhalt', A.inspektorRendern()), tt('text bearbeiten')));
      Z.titelVorschlaege(g).forEach((t) => add(tt('Titel aus den Daten: {t}', { t }), tt('Vorschlag übernehmen'), () => A.commit(() => { g.titel = t; }, { sofort: true }), tt('vorschlag aussage')));
      (m.felder || []).filter((f) => f.typ === 'bool').forEach((f) => { const an = g.felder[f.k] === true || g.felder[f.k] === 'true', lab = GS.tm(g.modul, f.label || f.k); add(an ? tt('{f} ausschalten', { f: lab }) : tt('{f} einschalten', { f: lab }), '', () => A.commit(() => { g.felder[f.k] = !an; }, { sofort: true })); });
      if (Z.offen(g).some((x) => x.offen)) add(tt('Nächste offene Stelle der Vorlage'), tt('Beispielinhalt ersetzen'), () => Z.naechsteOffene(), tt('platzhalter beispiel'));
      const tab = Z.tabelleAus(g);
      if (tab) {
        const bekannt = new Set(), qs = q.toLowerCase();
        (Z._fc.size ? Array.from(Z._fc.values()).pop() : []).forEach((f) => { if (f.g.id === g.id && f.k !== g.modul) { bekannt.add(f.k); add(tt('Als „{m}“ zeigen', { m: mname(f.k) }), tt('dieselben Inhalte in anderer Form'), () => Z.formWechseln(Z.alsModul(f.k, tab, g)), tt('form darstellung wechseln') + ' ' + f.k); } });
        if (q.length >= 3) GS.MODUL_ORDER.forEach((k) => { if (k === g.modul || bekannt.has(k) || (GS.MODULE[k].name + ' ' + mname(k)).toLowerCase().indexOf(qs) < 0) return; const ng = Z.alsModul(k, tab, g); if (ng) add(tt('Als „{m}“ zeigen', { m: mname(k) }), tt('dieselben Inhalte in anderer Form'), async () => ((await Z.taugt(ng)) ? Z.formWechseln(ng) : A.toast(tt('Die Inhalte passen nicht sauber in „{m}“.', { m: mname(k) }))), k + ' ' + GS.MODULE[k].name); });
      }
      /* Datenblatt nur bei einer Datentabelle, andere Formen nur bei einer übertragbaren Tabelle; Ausblenden geht immer */
      if (Z.an.blatt || (m.daten && g.daten)) add(Z.an.blatt ? tt('Datenblatt ausblenden') : tt('Datenblatt einblenden'), tt('Tabelle unter der Grafik'), () => A.aktion('bz-blatt'), tt('tabelle daten excel'));
      if (Z.an.formen || tab) add(Z.an.formen ? tt('Andere Formen ausblenden') : tt('Andere Formen zeigen'), tt('dieselben Inhalte in anderer Darstellung'), () => A.aktion('bz-formen'), tt('form darstellung wechseln'));
      add(tt('Neue Grafik'), tt('aus der Modulbibliothek'), () => A.galerie(), tt('anlegen modul'));
      add(tt('Rückgängig'), '', () => A.undo(), 'undo'); add(tt('Wiederholen'), '', () => A.redo(), 'redo');
      add(tt('Prüfung öffnen'), '', () => { A.tab = 'pruefung'; A.inspektorRendern(); }, tt('befunde'));
    }
    add(tt('Präsentieren'), '', () => A.praesentieren(), tt('vorführen vollbild'));
    if (A.studio()) { add(tt('Exportieren'), tt('PowerPoint, PDF, Bild, Video'), () => GS.Export.dialog(), 'pptx png pdf'); add(tt('Speichern'), '', () => A.speichern(false)); GS.Fassungen.befehle().concat(GS.Datei.befehle()).forEach((b) => add(...b)); }
    A.p.grafiken.forEach((x, i) => { if (x.id !== A.cur) add(tt('Gehe zu {n}: {t}', { n: i + 1, t: x.titel || mname(x.modul) }), mname(x.modul), () => A.waehle(x.id), tt('grafik wechseln')); });
    const ws = q.toLowerCase().split(/\s+/).filter(Boolean);
    return out.filter((b) => { const t = (b.t + ' ' + b.s + ' ' + b.k).toLowerCase(); return ws.every((x) => t.indexOf(x) >= 0); }).sort((a, b) => (ws.length ? (b.k === q) - (a.k === q) || (b.t.toLowerCase().indexOf(ws[0]) === 0) - (a.t.toLowerCase().indexOf(ws[0]) === 0) : 0));
  };
  /* Befehlszeile: Pfeiltasten, Tab und Bild auf/ab wählen, Enter führt aus, Esc schließt; Beispiele lassen sich anklicken */
  Z.palette = () => {
    if ($('.bz-pal-hg')) return;
    Z.editorZu(true);
    const bsp = [tt('Q1 2027 anfügen'), tt('Q4 2026 Hoch = 160'), tt('Einheit Mio. Euro'), tt('Titel …')];
    const hg = el('div', 'bz-pal-hg', '<div class="bz-pal" role="dialog" aria-modal="true" aria-label="' + esc(tt('Befehle')) + '"><input type="text" role="combobox" aria-expanded="true" aria-controls="bz-pal-liste" aria-autocomplete="list" placeholder="' + esc(tt('Befehl oder Inhalt eingeben')) + '" aria-label="' + esc(tt('Befehl')) + '" autocomplete="off" spellcheck="false"><div class="bz-pal-liste" id="bz-pal-liste" role="listbox" aria-label="' + esc(tt('Befehle')) + '"></div><div class="bz-pal-fuss">' + esc(tt('Beispiele:')) + ' ' + bsp.map((x) => '<kbd role="button" tabindex="-1" data-bsp="' + esc(x) + '">' + esc(x) + '</kbd>').join(' ') + '</div></div>');
    document.body.appendChild(hg);
    const inp = $('input', hg), box = $('.bz-pal-liste', hg), vorher = document.activeElement;
    let liste = [], akt = 0;
    const zu = () => { hg.remove(); if (vorher && vorher.focus && document.contains(vorher)) vorher.focus(); };
    const zeig = () => {
      liste = Z.befehle(inp.value.trim()).slice(0, 14); akt = Math.max(0, Math.min(akt, liste.length - 1));
      box.innerHTML = liste.map((b, i) => '<button type="button" role="option" id="bz-pal-o' + i + '" tabindex="-1" aria-selected="' + (i === akt) + '" class="' + (i === akt ? 'aktiv' : '') + '" data-i="' + i + '"><span>' + esc(b.t) + '</span>' + (b.s ? '<small>' + esc(b.s) + '</small>' : '') + '</button>').join('') || '<p class="leer">' + esc(tt('Kein passender Befehl.')) + '</p>';
      if (liste.length) inp.setAttribute('aria-activedescendant', 'bz-pal-o' + akt); else inp.removeAttribute('aria-activedescendant');
      const a = $('.aktiv', box); if (a) a.scrollIntoView({ block: 'nearest' });
    };
    const los = (i) => { const b = liste[i]; if (!b) return; zu(); b.f(); };
    const geh = (d) => { if (!liste.length) return; akt = Math.abs(d) === 1 ? (akt + d + liste.length) % liste.length : GS.clamp(akt + d, 0, liste.length - 1); zeig(); };
    inp.addEventListener('input', () => { akt = 0; zeig(); });
    inp.addEventListener('keydown', (ev) => {
      if (ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === 'ArrowDown' || (ev.key === 'Tab' && !ev.shiftKey)) { ev.preventDefault(); geh(1); }
      else if (ev.key === 'ArrowUp' || (ev.key === 'Tab' && ev.shiftKey)) { ev.preventDefault(); geh(-1); }
      else if (ev.key === 'PageDown') { ev.preventDefault(); geh(5); }
      else if (ev.key === 'PageUp') { ev.preventDefault(); geh(-5); }
      else if (ev.key === 'Enter') { ev.preventDefault(); los(akt); }
      else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); zu(); }
    });
    box.addEventListener('click', (ev) => { const b = ev.target.closest('[data-i]'); if (b) los(+b.getAttribute('data-i')); });
    $$('[data-bsp]', hg).forEach((k) => k.addEventListener('click', () => { const t = k.getAttribute('data-bsp'); inp.value = /…$/.test(t) ? t.replace(/\s*…$/, ' ') : t; akt = 0; zeig(); inp.focus(); }));
    hg.addEventListener('pointerdown', (ev) => { if (ev.target === hg) zu(); });
    zeig(); inp.focus();
    const g = A.g(); if (g && darf() && Z.tabelleAus(g)) Z.formen(g).then(() => { if (document.contains(hg) && !inp.value) zeig(); });
  };

  /* ================================================================ Anschluss an die Anwendung */
  A.autoElement = false;
  const klick0 = A.buehneKlick, zieh0 = A.ziehenStart, direkt0 = A.direktBearbeiten, zeichne0 = A.auswahlZeichnen, akt0 = A.aktualisieren, waehle0 = A.waehle, leiste0 = A.buehneLeisteRendern, aktion0 = A.aktion, shell0 = A.shell;
  A.buehneKlick = (e, ev) => {
    if (!darf() || A.zuordnen != null) return klick0(e, ev);
    if (Z._gezogen && Date.now() < Z._gezogen) { Z._gezogen = 0; return true; }
    if (e && !ev.altKey && e.t === 'text' && !(e.legende != null || e.schieber)) { const b = Z.bindVon(e); if (b && Z.editor(b)) return true; }
    const r = klick0(e, ev); Z.deko(); return r;
  };
  A.ziehenStart = (e, ev) => {
    /* Teil eines ziehbaren Elements (etwa die Nummer im Kreis der Risiko-Heatmap): wie das Element selbst ziehen */
    if (e && !e.ziehen && !ev.altKey && A.player) { const w = A.wurzel(e.id), r = w !== e.id ? A.player.frameEl(w) : null; if (r && r.ziehen) e = r; }
    if (e && !ev.altKey && ev.button === 0 && darf() && A.zuordnen == null && !Z.ed) { const w = Z.wertGriff(e); if (w) return Z.wertZiehen(e, w, ev); }
    return zieh0(e, ev);
  };
  A.direktBearbeiten = (e, ev) => { const b = darf() && e ? Z.bindVon(e) : null; if (b && Z.editor(b)) return; return direkt0(e, ev); };
  A.auswahlZeichnen = () => { zeichne0(); Z.deko(); };
  Z.nachAenderung = () => { Z.spracheNachziehen(); Z.blattWerte(); if (Z.an.formen) { clearTimeout(Z._fr); Z._fr = setTimeout(Z.formenRendern, 350); } Z.deko(); };
  A.aktualisieren = (was, o) => { akt0(was, o); clearTimeout(Z._na); Z._na = setTimeout(Z.nachAenderung, (o && o.sofort) || was === 'alles' ? 80 : 240); };
  A.waehle = (id, x) => { Z.editorZu(true); waehle0(id, x); clearTimeout(Z._na); Z._na = setTimeout(Z.nachAenderung, 80); };
  /* nach einem Sprachwechsel: zwischengespeicherte Texte und Vorschaubilder verwerfen, Bereiche neu zeichnen */
  Z.spracheNachziehen = () => {
    const s = GS.sprache + '|' + GS.inhalt; if (Z._spr === s) return; const erst = !Z._spr; Z._spr = s;
    if (Z.plus) Z.plus.setAttribute('aria-label', tt('Zeile anfügen'));
    if (Z.bl) { Z.bl.setAttribute('aria-label', tt('Ausgewähltes Element')); Z.bl._k = ''; }
    if (erst) return;
    Z._fc.clear(); if (Z.pBlatt) Z.pBlatt._f = ''; if (Z.pFormen) Z.pFormen.innerHTML = '';
    const C = $('.bz-status'); if (C) C.removeAttribute('data-k');
    setTimeout(Z.panele, 0);
  };
  A.buehneLeisteRendern = () => {
    leiste0();
    Z.spracheNachziehen();
    const b = $('.buehne-leiste'), luecke = b && $('.tb-luecke', b); if (!b || b.hidden || !luecke || !A.darfBearbeiten() || !A.stufeVoll()) return;
    const kn = (act, txt, titel, an) => { const k = el('button', 'btn klein flach' + (an ? ' an' : ''), esc(txt)); k.type = 'button'; k.setAttribute('data-act', act); k.title = titel; if (an != null) k.setAttribute('aria-pressed', String(!!an)); return k; };
    const vor = luecke.nextSibling;
    b.insertBefore(kn('bz-blatt', tt('Daten'), tt('Datenblatt unter der Grafik ein- oder ausblenden'), Z.an.blatt), vor);
    b.insertBefore(kn('bz-formen', tt('Andere Form'), tt('Dieselben Inhalte in anderer Darstellung zeigen'), Z.an.formen), vor);
    b.insertBefore(kn('bz-palette', strg() === '⌘' ? '⌘+K' : tt('Strg+K'), tt('Befehlszeile öffnen')), vor);
    b.classList.add('bz-kompakt');
    Z.deko();
  };
  A.aktion = (act, b, ev) => {
    switch (act) {
      /* immer nur ein Bereich unter der Bühne, damit die Grafik groß bleibt */
      case 'bz-blatt': Z.an.blatt = !Z.an.blatt; if (Z.an.blatt) Z.an.formen = false; return Z.panele();
      case 'bz-formen': Z.an.formen = !Z.an.formen; if (Z.an.formen) Z.an.blatt = false; return Z.panele();
      case 'bz-palette': return Z.palette();
      case 'bz-naechste': return Z.naechsteOffene();
      case 'bz-marken-aus': Z.ohneMarken[A.cur] = true; return Z.dekoJetzt();
    }
    return aktion0(act, b, ev);
  };
  A.shell = () => { shell0(); Z.einrichten(); };
  const hilfe0 = A.hilfe;
  A.hilfe = () => {
    const d = hilfe0(), inh = d && $('.dlg-inhalt', d); if (!inh) return d;
    inh.insertAdjacentHTML('afterbegin', '<h3>' + esc(tt('Direkt in der Grafik arbeiten')) + '</h3><table class="daten"><tbody>' + [
      ['Text oder Zahl anklicken', 'an Ort und Stelle tippen; Tab springt weiter, Enter übernimmt, Esc verwirft'],
      ['Säule oder Balken ziehen', 'längs ändert den Wert (mit Umschalt feiner), quer die Reihenfolge'],
      ['Plus an der Achse', 'nächste Zeile anfügen und gleich beschriften'],
      ['Element anklicken', 'Leiste mit Hervorheben, Duplizieren, Entfernen und Schritt; eine Ziffer überschreibt den Wert'],
      ['{k}+V auf der Bühne', 'Excel-Bereich oder Stichpunkte einfügen, mit Vorschau; Dateien lassen sich auf die Bühne ziehen'],
      ['„Daten“ und „Andere Form“', 'Tabelle unter der Grafik; dieselben Inhalte in anderer Darstellung'],
      ['{k}+K', 'Befehlszeile, zum Beispiel „Q1 2027 anfügen“ oder „Einheit Mio. Euro“']
    ].map((z) => '<tr><td><b>' + esc(tt(z[0], { k: strg() })) + '</b></td><td>' + esc(tt(z[1])) + '</td></tr>').join('') + '</tbody></table>');
    return d;
  };
  Z.einrichten = () => {
    const pl = A.player, svg = pl.ansicht.svg, mitte = $('.mitte'), leiste = $('.leiste');
    Z.mk = svgEl('g', { class: 'bz-mk', 'pointer-events': 'none' }); Z.hv = svgEl('g', { class: 'bz-hv', 'pointer-events': 'none' });
    svg.appendChild(Z.mk); svg.appendChild(Z.hv);
    svg.addEventListener('pointermove', (ev) => { if (!darf() || Z.zieht || Z.ed || pl.playing) return Z.hover(null); Z.hover(pl.elementAus(ev.target)); });
    svg.addEventListener('pointerleave', () => Z.hover(null));
    Z.plus = el('button', 'bz-plus', I('plus') || '+'); Z.plus.type = 'button'; Z.plus.hidden = true; Z.plus.setAttribute('aria-label', tt('Zeile anfügen')); Z.plus.onclick = () => Z.zeileNeu();
    Z.bl = el('div', 'bz-leiste'); Z.bl.hidden = true; Z.bl.setAttribute('role', 'toolbar'); Z.bl.setAttribute('aria-label', tt('Ausgewähltes Element'));
    Z.bl.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    Z.bl.addEventListener('click', (ev) => { const b = ev.target.closest('[data-bz]'); if (b) Z.leisteAktion(b.getAttribute('data-bz'), b); });
    pl.flaeche.appendChild(Z.plus); pl.flaeche.appendChild(Z.bl);
    /* Fortschritt der Vorlage im Rand über der Grafik, damit die Bühnenleiste einzeilig bleibt */
    pl.host.appendChild(el('div', 'bz-status'));
    Z.pFormen = el('div', 'bz-panel bz-formen'); Z.pBlatt = el('div', 'bz-panel bz-blatt'); Z.pFormen.hidden = Z.pBlatt.hidden = true;
    if (mitte && leiste) { mitte.insertBefore(Z.pFormen, leiste); mitte.insertBefore(Z.pBlatt, leiste); }
    Z.pBlatt.addEventListener('paste', (ev) => GS.Inspektor.einfuegenTabelle(ev, A.g()));
    const zelleVon = (ev) => { const td = ev.target.closest && ev.target.closest('td[data-r]'); return td ? [+td.getAttribute('data-r'), +td.getAttribute('data-c')] : null; };
    Z.pBlatt.addEventListener('mouseover', (ev) => { const z = zelleVon(ev); if (z) Z.hebe(z[0], z[1]); else Z.hebe(null); });
    Z.pBlatt.addEventListener('mouseleave', () => Z.hebe(null));
    Z.pBlatt.addEventListener('focusin', (ev) => { const z = zelleVon(ev); if (z) Z.hebe(z[0], z[1]); });
    Z.pBlatt.addEventListener('focusout', () => Z.hebe(null));
    new ResizeObserver(() => { Z.deko(); if (Z.ed) Z.edPlatz(); }).observe(pl.host);
    pl.host.addEventListener('dragover', (ev) => { if (darf() && ev.dataTransfer && Array.from(ev.dataTransfer.types || []).includes('Files')) { ev.preventDefault(); pl.host.classList.add('bz-ablegen'); } });
    pl.host.addEventListener('dragleave', () => pl.host.classList.remove('bz-ablegen'));
    pl.host.addEventListener('drop', (ev) => { pl.host.classList.remove('bz-ablegen'); const f = darf() && ev.dataTransfer && ev.dataTransfer.files[0]; if (!f) return; ev.preventDefault(); Z.dateiEinfuegen(f); });
    document.addEventListener('paste', (ev) => {
      const t = ev.target, tag = ((t && t.tagName) || '').toLowerCase();
      if (!darf() || tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable) || $('.dlg-hg') || $('.bz-pal-hg')) return;
      const txt = (ev.clipboardData || window.clipboardData).getData('text'); if (!txt || !txt.trim()) return;
      ev.preventDefault(); Z.einfuegen(txt);
    });
    document.addEventListener('keydown', (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && !ev.altKey && ev.key.toLowerCase() === 'k') { if (!A.player || $('.praes') || $('.dlg-hg')) return; ev.preventDefault(); ev.stopPropagation(); Z.palette(); return; }
      if (!darf() || Z.ed || !A.sel || ev.ctrlKey || ev.metaKey || ev.altKey || $('.dlg-hg') || $('.bz-pal-hg') || $('.menu')) return;
      const tag = (ev.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || ev.target.isContentEditable) return;
      const e = A.selEl(), b = e && Z.bindVon(e); if (!b) return;
      if (ev.key === 'Enter' || ev.key === 'F2') { ev.preventDefault(); ev.stopPropagation(); Z.editor(b); }
      else if (/^[\d,.\-−]$/.test(ev.key) && istZahl(A.g(), b)) { ev.preventDefault(); ev.stopPropagation(); Z.editor(b, { zeichen: ev.key }); }
    }, true);
    A.buehneLeisteRendern();
  };

  /* Prüfung: stehen gebliebene Beispieltexte melden. Solange die Grafik als Beispiel gekennzeichnet ist, genügt ein Hinweis. */
  if (GS.Pruefung && GS.Pruefung.grafik) {
    const pruef0 = GS.Pruefung.grafik;
    GS.Pruefung.grafik = async (g, gi, proj) => {
      /* Felder, die eine Spalte benennen (Kennung), dürfen wie im Beispiel heißen */
      const kennung = (b) => { const mm = /^felder\.([^.]+)$/.exec(b || ''), d = mm && ((GS.MODULE[g.modul] || {}).felder || []).find((f) => f.k === mm[1]); return !!(d && /\(Kennung\)/.test(d.label || '')); };
      const res = await pruef0(g, gi, proj), off = Z.offen(g).filter((x) => x.offen && x.bind !== '#zahlen' && !kennung(x.bind));
      if (off.length) { const vorlage = off.length === 1 ? 'An einer Stelle steht noch der Beispieltext der Vorlage: ersetzen oder löschen.' : 'An {n} Stellen steht noch der Beispieltext der Vorlage: ersetzen oder löschen.'; res.push({ sev: g.kennzeichnung === 'beispiel' ? 'hinweis' : 'warnung', msg: GS.t(vorlage, { n: GS.fmt(off.length, 0) }), vorlage, werte: { n: off.length }, gid: g.id, gi, pfad: off[0].bind, regel: 'beispieltext' }); }
      return res;
    };
  }
})();
