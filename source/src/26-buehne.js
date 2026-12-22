/* vizfoo · Bühne zuerst (Prototyp): Inhalte direkt in der Grafik ändern.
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
  Z.zeitlich = (ls) => ls.length > 1 && ls.filter((l) => /^(Q[1-4]\b|H[12]\b|KW ?\d+|(19|20)\d{2}\b|(Jan|Feb|Mär|Mrz|Mar|Apr|Mai|May|Jun|Jul|Aug|Sep|Okt|Oct|Nov|Dez|Dec)|\d{1,2}\.\d{1,2}\.|\d{1,2}\/\d{1,2}\/|\d{4}-\d{2})/i.test(String(l).trim())).length >= ls.length * 0.6;
  Z.titelVorschlaege = (g) => {
    const tab = Z.tabelleAus(g); if (!tab || tab.zeilen.length < 2 || !tab.reihen.length) return [];
    const out = [], ein = String((g.felder || {}).einheit || ''), ls = tab.zeilen.map((z) => String(z[0])), n = ls.length;
    const fz = (v) => GS.mitEinheit(GS.fmt(v, GS.decFor([v])), ein);
    if (Z.zeitlich(ls)) tab.reihen.slice(0, 2).forEach((s, j) => {
      const a = GS.num(tab.zeilen[0][j + 1]), b = GS.num(tab.zeilen[n - 1][j + 1]); if (!a) return;
      /* Titel stehen in der Grafik: Sprache der Grafiken */
      const p = (b - a) / Math.abs(a) * 100, w = { r: s.label, a: ls[0], b: ls[n - 1], v: fz(b), p: GS.fmt(Math.abs(p), 0) };
      out.push(GS.tg(Math.abs(p) < 1 ? '{r} bleibt von {a} bis {b} nahezu unverändert bei {v}' : p > 0 ? '{r} steigt von {a} bis {b} um {p} Prozent auf {v}' : '{r} sinkt von {a} bis {b} um {p} Prozent auf {v}', w));
    });
    else {
      const r = tab.zeilen.map((z) => ({ l: String(z[0]), v: GS.num(z[1]) })).sort((p, q) => q.v - p.v), sum = GS.sum(r.map((x) => x.v));
      out.push(GS.tg('{a} liegt mit {va} vor {b} mit {vb}', { a: r[0].l, va: fz(r[0].v), b: r[1].l, vb: fz(r[1].v) }));
      if (r.every((x) => x.v >= 0) && sum > 0) out.push(GS.tg('{a} macht {p} Prozent von {r} aus', { a: r[0].l, p: GS.fmt(r[0].v / sum * 100, 0), r: tab.reihen[0].label }));
    }
    return out;
  };

  /* ================================================================ 2: Werte ziehen, Reihenfolge, Plus */
  Z.ordnenErlaubt = (g) => { const m = GS.MODULE[g.modul], f = (m.felder || []).find((x) => x.k === 'sortieren'); if (!f) return true; const v = g.felder.sortieren == null ? f.std : g.felder.sortieren; return !(v === true || v === 'true'); };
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
    const g = A.g(), m = GS.MODULE[g.modul], bind = Z.bindVon(e), z = zelle(bind), kc = katSpalte(g);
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
      return { katLabel: sp[tx[1]].label || sp[tx[1]].k, reihen: rn.map((r) => ({ label: r })), zeilen: ln.map((l) => [l].concat(rn.map((r) => { const z = voll.find((q) => String(q[tx[0]]) === r && String(q[tx[1]]) === l); return z ? z[za[0]] : ''; }))) };
    }
    return { katLabel: sp[tx[0]].label || sp[tx[0]].k, reihen: za.map((i) => ({ k: sp[i].k, label: sp[i].label || sp[i].k })), zeilen: voll.map((z) => [String(z[tx[0]])].concat(za.map((i) => z[i]))) };
  };
  /* Tabelle in das Datenschema eines Moduls übertragen; null, wenn das Schema nicht passt */
  Z.alsModul = (k, tab, basis) => {
    const m = GS.MODULE[k]; if (!m || !m.daten || m.daten.frei === 'beliebig') return null;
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
      zeilen = tab.zeilen.map((z) => { let q = 0; return req.map((s) => (s.typ === 'text' ? z[0] : s.typ === 'zahl' && q < n ? z[1 + q++] : '')); });
    } else if (req.length === 3 && tx.length === 2 && req[2].typ === 'zahl' && !m.daten.frei) {
      spalten = req.map((s) => Object.assign({}, s)); zeilen = [];
      tab.reihen.forEach((r, j) => tab.zeilen.forEach((z) => zeilen.push([r.label, z[0], z[1 + j]])));
    } else return null;
    const ng = GS.neueGrafik(k, false), hat = (f) => m.felder.some((x) => x.k === f), bf = basis.felder || {};
    ng.id = basis.id;
    ['titel', 'untertitel', 'quelle', 'fussnote', 'kennzeichnung', 'format', 'rahmen'].forEach((f) => { if (basis[f] != null) ng[f] = basis[f]; });
    if (k === basis.modul) { ng.felder = GS.clone(bf); ng.schrittplan = basis.schrittplan; }
    else ['einheit', 'dec', 'hebe'].forEach((f) => { if (hat(f) && bf[f] != null && bf[f] !== '') ng.felder[f] = bf[f]; });
    /* Tempo, Haltezeit und Interaktion gelten für jede Form; Bildunterschriften übernimmt Z.formWechseln, wenn die Schrittzahl passt */
    ['anim', 'interaktion'].forEach((f) => { if (basis[f]) ng[f] = Object.assign({}, ng[f], GS.clone(basis[f])); });
    if (ng.felder.hebe && !tab.zeilen.some((z) => String(z[0]) === String(ng.felder.hebe))) ng.felder.hebe = '';
    if (tab.einheit && hat('einheit')) ng.felder.einheit = tab.einheit;
    ng.extras = GS.clone(basis.extras || []); ng.daten = { spalten, zeilen };
    return ng;
  };
  Z.taugt = async (ng) => {
    try { const sz = await GS.resolve(ng, { theme: A.p.meta.gestaltung, projekt: A.p }); return !sz.warn.some((w) => !GS.LUECKENTEXTE.has(w)) && sz.els.length > 4 && !sz.els.some((e) => e.t === 'text' && (e.overflow || (e.size < 19.5 && !e.hit))); } catch (e) { return false; }
  };
  Z._fc = new Map();
  Z.formen = async (g, tab0, max) => {
    const tab = tab0 || Z.tabelleAus(g); if (!tab) return [];
    const key = A.p.meta.gestaltung + '|' + GS.inhalt + '|' + g.modul + '|' + (tab0 ? 'neu' : '') + GS.hash(JSON.stringify([tab, g.titel, g.untertitel, g.quelle, g.felder, g.format]));
    if (Z._fc.has(key)) return Z._fc.get(key);
    const zeit = Z.zeitlich(tab.zeilen.map((z) => z[0]));
    const prio = (tab0 ? [g.modul] : []).concat(zeit ? ['linie', 'saeulen', 'flaeche', 'stufen', 'balken', 'index'] : ['balken', 'saeulen', 'donut', 'radialbalken', 'linie'], ['treemap', 'heatmap', 'spinne', 'neigung', 'hantel', 'punktmatrix', 'planist']);
    const keys = Array.from(new Set(prio.concat(GS.MODUL_ORDER))).filter((k) => GS.MODULE[k] && GS.MODULE[k].daten && (tab0 || k !== g.modul));
    const out = []; let versuche = 0;
    for (const k of keys) {
      if (out.length >= (max || 8) || versuche >= 45) break;
      const ng = Z.alsModul(k, tab, g); if (!ng) continue;
      versuche++;
      if (await Z.taugt(ng)) out.push({ k, g: ng, svg: await A.thumb(ng, 260) });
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
  Z.erkennen = (txt) => {
    txt = String(txt || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, ''); if (!txt.trim()) return null;
    const lines = txt.split('\n').map((l) => l.trim()).filter(Boolean), N = GS.Inspektor;
    const liste = (ls) => ({ art: 'liste', zeilen: ls.map((l) => String(l).replace(/^[\s•·*–-]+|^\d+[.)]\s+/, '').trim()).filter(Boolean) });
    let rows = null, einheit = '';
    if (txt.indexOf('\t') >= 0) rows = N.parseTabelle(txt);
    else {
      const pm = lines.map((l) => /^[\s•·*–-]*(?:\d+[.)]\s+)?(.+?)\s*[:;=|]?\s+([−–-]?\d[\d.,]*)\s*(%|[A-Za-zÄÖÜäöü€$.]+(?: [A-Za-zÄÖÜäöü€$.]+)?)?$/.exec(l));
      if (lines.length >= 2 && pm.every(Boolean)) { rows = pm.map((m) => [m[1].replace(/[:;=|]$/, '').trim(), m[2]]); const u = pm.map((m) => m[3] || ''); if (u[0] && u.every((x) => x === u[0])) einheit = u[0]; }
      else if (lines.length >= 2 && lines.every((l) => l.split(';').length > 1)) rows = N.parseTabelle(txt);
      else return lines.length >= 2 ? liste(lines) : null;
    }
    if (!rows || rows.length < 1) return null;
    const w = GS.max(rows.map((r) => r.length)); rows = rows.map((r) => { const x = r.map((v) => String(v == null ? '' : v).trim()); while (x.length < w) x.push(''); return x; });
    const num = (v) => GS.isNum(v);
    let kopf = null;
    if (N.hatKopf(rows) || (rows.length > 1 && !rows[0].some(num) && rows[1].some(num))) kopf = rows.shift();
    const cols = GS.range(w), zc = cols.filter((c) => rows.some((r) => num(r[c])) && rows.every((r) => GS.fehlt(r[c]) || num(r[c]))), fm = N.formate(rows), ti = cols.find((c) => !zc.includes(c));
    if (!zc.length) return liste(rows.map((r) => r.filter(Boolean).join(' ')));
    if (zc.every((c) => rows.every((r) => GS.fehlt(r[c]) || /%\s*$/.test(r[c])))) einheit = '%';
    const lab = (r, i) => (ti == null ? String(i + 1) : r[ti]);
    let t = { art: 'tabelle', einheit, katLabel: (kopf && ti != null && kopf[ti]) || GS.tg('Kategorie'), reihen: zc.map((c, j) => ({ label: (kopf && kopf[c]) || (zc.length === 1 ? GS.tg('Wert') : GS.tg('Reihe {n}', { n: j + 1 })) })), zeilen: rows.map((r, i) => [lab(r, i)].concat(zc.map((c) => (num(r[c]) ? GS.zahlLesen(r[c], fm[c]) : '')))) };
    /* Zeit in den Spaltenköpfen: Tabelle drehen, damit die Zeit auf der Achse liegt */
    if (kopf && zc.length >= 3 && (zc.length > rows.length || rows.length <= 6) && Z.zeitlich(zc.map((c) => kopf[c])) && !Z.zeitlich(t.zeilen.map((z) => z[0]))) t = { art: 'tabelle', einheit, katLabel: GS.tg('Zeitpunkt'), reihen: t.zeilen.map((z) => ({ label: z[0] })), zeilen: zc.map((c, j) => [kopf[c]].concat(t.zeilen.map((z) => z[1 + j]))) };
    return t;
  };
  Z.listeAus = (g, zeilen) => {
    const m = GS.MODULE[g.modul], f = (m.felder || []).find((x) => x.typ === 'liste'); if (!f) return null;
    const sub = f.sub || [], tk = (sub.find((s) => (!s.typ || s.typ === 'text' || s.typ === 'area') && !/^(id|von|nach)$/.test(s.k)) || {}).k; if (!tk) return null;
    const alt = Array.isArray(g.felder[f.k]) ? g.felder[f.k] : [], ng = GS.clone(g);
    ng.felder[f.k] = zeilen.map((t, i) => { const o = GS.clone(alt[i] || alt[alt.length - 1] || {}); if (i >= alt.length && sub.some((s) => s.k === 'id')) o.id = 'n' + (i + 1); o[tk] = t; return o; });
    return { g: ng, feld: f.label ? GS.tm(g.modul, f.label) : f.k };
  };
  /* Eigene Zahlen auf einer Beispielgrafik: Titel, Quelle, Schritte und Hervorhebung gehören zum Beispiel und wandern nicht mit */
  Z.ohneBeispieltexte = (g) => Object.assign(GS.clone(g), { titel: '', untertitel: '', quelle: '', fussnote: '', alt: '', kennzeichnung: '', schritte: [], extras: [], anpassungen: {}, felder: Object.assign({}, g.felder, g.felder && g.felder.hebe ? { hebe: '' } : null) });
  Z.einfuegen = async (txt) => {
    const alt = A.g(), t = Z.erkennen(txt), bsp = !!(alt && alt.kennzeichnung === 'beispiel' && t && t.art === 'tabelle'), g = bsp ? Z.ohneBeispieltexte(alt) : alt;
    if (!g || !t) return A.toast(tt('In der Zwischenablage steht nichts, das sich als Tabelle oder Liste lesen lässt.'));
    const box = el('div', 'bz-einf');
    let wahl = [], akt = 0, neuAnlegen = bsp;
    if (t.art === 'liste') {
      const l = Z.listeAus(g, t.zeilen);
      if (!l) return A.toast(ttn(t.zeilen.length, '1 Stichpunkt erkannt, aber diese Darstellung hat keine Liste. Wählen Sie über „Neu“ eine Darstellung mit Liste.', '{n} Stichpunkte erkannt, aber diese Darstellung hat keine Liste. Wählen Sie über „Neu“ eine Darstellung mit Liste.'));
      wahl = [{ k: g.modul, g: l.g, svg: await A.thumb(l.g, 260), ok: await Z.taugt(l.g) }];
      box.innerHTML = '<p><b>' + esc(ttn(t.zeilen.length, '1 Stichpunkt erkannt.', '{n} Stichpunkte erkannt.')) + '</b> ' + esc(tt('Sie ersetzen die Einträge unter „{f}“; Symbole und Verbindungen der bisherigen Einträge bleiben, soweit vorhanden.', { f: l.feld })) + '</p>';
    } else {
      wahl = await Z.formen(g, t, 6);
      if (!wahl.length) return A.toast(tt('Tabelle erkannt, aber keine Darstellung passt zu {r} und {z}.', { r: ttn(t.reihen.length, '1 Reihe', '{n} Reihen'), z: ttn(t.zeilen.length, '1 Zeile', '{n} Zeilen') }));
      const namen = t.reihen.map((r) => r.label).slice(0, 4).join(', ') + (t.reihen.length > 4 ? ' …' : '');
      box.innerHTML = '<p><b>' + esc(tt('Tabelle erkannt:')) + '</b> ' + esc(tt(t.einheit ? '{z} unter „{k}“, {r} ({l}), Einheit {e}. So sähe es aus:' : '{z} unter „{k}“, {r} ({l}). So sähe es aus:', { z: ttn(t.zeilen.length, '1 Zeile', '{n} Zeilen'), k: t.katLabel, r: t.reihen.length === 1 ? tt('eine Reihe') : ttn(t.reihen.length, '1 Reihe', '{n} Reihen'), l: namen, e: t.einheit })) + '</p>';
    }
    const R = el('div', 'bz-reihe gross'); box.appendChild(R);
    const opt = el('div', 'feld zeile', '<input type="checkbox" class="schalter" id="bz-neu"' + (bsp ? ' checked' : '') + '><label for="bz-neu">' + esc(tt('Als neue Grafik dahinter anlegen statt diese zu ersetzen')) + '</label>'); box.appendChild(opt);
    const zeig = () => { R.innerHTML = wahl.map((f, i) => '<button type="button" class="bz-form' + (i === akt ? ' aktiv' : '') + '" data-i="' + i + '" aria-pressed="' + (i === akt) + '"><span class="vorschau">' + f.svg + '</span><b>' + esc(f.k === g.modul ? tt('Diese Darstellung') : mname(f.k)) + '</b></button>').join(''); $$('.bz-form', R).forEach((b) => (b.onclick = () => { akt = +b.getAttribute('data-i'); zeig(); })); };
    zeig();
    $('#bz-neu', box).onchange = (ev) => { neuAnlegen = ev.target.checked; };
    A.dialog({ titel: tk('Einfügen'), inhalt: box, breit: true, knoepfe: [[tt('Abbrechen'), null], [tt('Übernehmen'), () => {
      const ng = GS.clone(wahl[akt].g);
      if (neuAnlegen) { ng.id = GS.uid('g'); Object.assign(ng, Z.ohneBeispieltexte(ng)); ng.titel = Z.titelVorschlaege(ng)[0] || ''; const i = A.p.grafiken.findIndex((x) => x.id === A.cur); A.commit(() => A.p.grafiken.splice(i + 1, 0, ng), { was: 'liste' }); A.waehle(ng.id); }
      else { A.sel = null; if (bsp) ng.titel = Z.titelVorschlaege(ng)[0] || ''; A.commit(() => { A.ersetzeAktuelle(ng); }, { was: 'alles' }); }
      A.toast(neuAnlegen || bsp ? tt('Eingefügt') : tt('Eingefügt. Prüfen Sie, ob Titel und Quelle noch passen.'), tt('Rückgängig'), () => A.undo());
    }, true]] });
  };
  Z.dateiEinfuegen = async (f) => {
    const N = GS.Inspektor;
    try {
      if (/\.xls[xm]$/i.test(f.name)) { const bl = await N.xlsxLesen(await f.arrayBuffer()), b = bl.find((x) => x.zeilen.length) || bl[0]; return Z.einfuegen(N.alsTabText(b.zeilen)); }
      if (/\.(csv|txt|tsv)$/i.test(f.name) || /^text\//.test(f.type)) { const txt = N.textAusBytes(await f.arrayBuffer()), r = N.parseTabelle(txt); return Z.einfuegen(r.length > 1 && r[0].length > 1 ? N.alsTabText(r) : txt); }
      A.toast(tt('Dieses Dateiformat lässt sich nicht einfügen. Möglich sind Excel, CSV und Text.'));
    } catch (e) { A.toast(tt('Datei nicht lesbar: {f}', { f: e.message })); }
  };

  /* ================================================================ 9: Befehlszeile */
  /* Befehle; Werte aus der Eingabe werden sofort festgehalten, nicht erst beim Ausführen */
  /* allgemeine Wörter für „Zeile“: allein kein Name einer neuen Zeile; vor einer Beschriftung („add row Q1 2027“) fallen sie weg */
  Z.ALLGEMEIN = /^(?:(?:a|an|one|new|another|the|next)\s+)?(?:new\s+)?(?:rows?|lines?|entry|entries|items?|data)$|^(?:(?:eine?|neue?|weitere?|die|nächste)\s+)?(?:neue\s+)?(?:zeilen?|einträge?|eintrag|daten)$/i;
  Z.VORWORT = /^(?:(?:a|an|one|new|another|the|next)\s+)?(?:new\s+)?(?:row|line|entry|item)\s*:?\s+(?=\S)|^(?:(?:eine?|neue?|weitere?|die|nächste)\s+)?(?:neue\s+)?(?:zeile|eintrag)\s*:?\s+(?=\S)/i;
  Z.befehle = (q) => {
    const g = A.g(), m = g && GS.MODULE[g.modul], out = [], add = (t, s, f, k) => out.push({ t, s: s || '', f, k: (k || '') });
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
    if (A.studio()) { add(tt('Exportieren'), tt('PowerPoint, PDF, Bild, Video'), () => GS.Export.dialog(), 'pptx png pdf'); add(tt('Speichern'), '', () => A.speichern(false)); }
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
