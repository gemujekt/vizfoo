/* vizfoo · Sprachen
   Deutsch ist die Quellsprache im Code. Andere Sprachen (zurzeit Englisch) kommen aus Wörterbüchern in src/i18n/.
   Schlüssel ist immer der deutsche Text; fehlt eine Übersetzung, erscheint der deutsche Text.

   Zwei Ebenen, die meist gleich sind, aber getrennt eingestellt werden können:
   - Oberfläche (GS.sprache): Menüs, Dialoge, Meldungen, Prüfbefunde, Bezeichnungen der Module.
       GS.t(text, werte)          Text der Oberfläche
       GS.tn(n, eins, mehr, w)    mit Einzahl und Mehrzahl, {n} wird formatiert
       GS.tm(modul, text, werte)  Bezeichnungen eines Moduls (Name, Kurztext, Felder, Pläne)
   - Inhalt der Grafiken (GS.inhalt, aus meta.sprache des Projekts): Beispielinhalte, in Grafiken erzeugte Beschriftungen,
     Zahlenformat (1.234,5 oder 1,234.5).
       GS.tg(text, werte)         in der Grafik erzeugter Text
       GS.tmg(modul, text, werte) dasselbe mit dem Wörterbuch des Moduls
       B.t(text, werte)           im Aufbau eines Moduls (Builder kennt das Modul)
   Platzhalter: {name} wird nur ersetzt, wenn werte.name angegeben ist; geschweifte Klammern ohne Wert bleiben stehen.

   Wörterbücher:
       GS.I18N.add('en', { 'Neue Grafik': 'New graphic', … })              allgemein
       GS.I18N.module('en', { saeulen: { 'Säulen gruppiert …': '…' } })   je Modul (Bezeichnungen, Beispielinhalte, Texte im Aufbau) */
'use strict';

GS.SPRACHEN = [['de', 'Deutsch', 'DE'], ['en', 'English', 'EN']];
GS.I18N = { w: { en: {} }, m: { en: {} }, fehlend: new Map(), _bsp: {}, _std: {} };
GS.I18N.gueltig = (l) => GS.SPRACHEN.some((s) => s[0] === l);
GS.I18N.add = (lang, map) => {
  const w = (GS.I18N.w[lang] = GS.I18N.w[lang] || {});
  Object.keys(map || {}).forEach((k) => { if (map[k]) w[k] = map[k]; });
  GS.I18N._bsp = {}; GS.I18N._std = {};
};
GS.I18N.module = (lang, maps) => {
  const m = (GS.I18N.m[lang] = GS.I18N.m[lang] || {});
  Object.keys(maps || {}).forEach((key) => { const z = (m[key] = m[key] || {}); Object.keys(maps[key] || {}).forEach((s) => { if (maps[key][s]) z[s] = maps[key][s]; }); });
  GS.I18N._bsp = {}; GS.I18N._std = {};
};

/* Oberflächensprache: ?lang=de|en in der Adresse (Links aus README und Website, wird nicht gemerkt), sonst im Studio die Wahl
   im Browser (localStorage), sonst Vorgabe der Edition, sonst die Sprache des Browsers (de* Deutsch, alles andere Englisch).
   Die Empfängerfassung folgt der Sprache des Projekts (setzt die Anwendung beim Start). */
GS.SPRACHE_SPEICHER = 'vizfoo-sprache';
GS._spracheGemerkt = false;   /* true, wenn die Sprache aus der Wahl im Browser stammt (sonst darf die Anwendung der Projektsprache folgen) */
GS.sprache = (() => {
  try { const q = new URLSearchParams(location.search).get('lang'); if (GS.I18N.gueltig(q)) return q; } catch (e) { /* ohne Adresse */ }
  try { const v = window.localStorage && (localStorage.getItem(GS.SPRACHE_SPEICHER) || localStorage.getItem(GS.FRUEHER + '-sprache')); if (GS.I18N.gueltig(v)) { GS._spracheGemerkt = true; return v; } } catch (e) { /* ohne Speicher */ }
  const v = GS.EDITION.vorgaben && GS.EDITION.vorgaben.sprache; if (GS.I18N.gueltig(v)) return v;
  try { const n = String((navigator.languages && navigator.languages[0]) || navigator.language || ''); if (n) return /^de\b/i.test(n) ? 'de' : 'en'; } catch (e) { /* ohne Browserangabe */ }
  return 'de';
})();
GS.spracheSetzen = (l, merken) => {
  if (!GS.I18N.gueltig(l)) return;
  GS.sprache = l;
  try { document.documentElement.lang = l; } catch (e) { /* ohne Dokument */ }
  if (merken !== false) { try { localStorage.setItem(GS.SPRACHE_SPEICHER, l); GS._spracheGemerkt = true; } catch (e) { /* ohne Speicher */ } }
};
/* Inhaltssprache: aus dem Projekt der Anwendung (meta.sprache), für Werkzeuge und Tests fest einstellbar */
GS._inhaltFest = null;
Object.defineProperty(GS, 'inhalt', {
  configurable: true,
  get() { if (GS._inhaltFest) return GS._inhaltFest; const p = GS.App && GS.App.p; const l = p && p.meta && p.meta.sprache; return GS.I18N.gueltig(l) ? l : 'de'; }
});
GS.inhaltFest = (l) => { GS._inhaltFest = GS.I18N.gueltig(l) ? l : null; };

/* ---------------------------------------------------------------- Nachschlagen */
GS.I18N._ip = (s, p) => (p ? String(s).replace(/\{(\w+)\}/g, (a, k) => (p[k] !== undefined && p[k] !== null ? String(p[k]) : a)) : s);
GS.I18N.protokoll = true;
GS.I18N.roh = (lang, s, key, still) => {
  if (typeof s !== 'string' || !s || !lang || lang === 'de' || !/[A-Za-zÄÖÜäöüß]/.test(s)) return s;
  const m = key && GS.I18N.m[lang] && GS.I18N.m[lang][key];
  let v = m && m[s]; if (v && typeof v === 'string') return v;
  v = (GS.I18N.w[lang] || {})[s]; if (v && typeof v === 'string') return v;
  if (!still && GS.I18N.protokoll) { const k = lang + '\u0001' + (key || '') + '\u0001' + s; GS.I18N.fehlend.set(k, (GS.I18N.fehlend.get(k) || 0) + 1); }
  return s;
};
GS.I18N.hat = (lang, s, key) => lang === 'de' || GS.I18N.roh(lang, s, key, true) !== s;
GS.I18N.fehlendListe = (lang, key) => [...GS.I18N.fehlend.entries()].map(([k, n]) => { const a = k.split('\u0001'); return { lang: a[0], key: a[1], s: a[2], n }; }).filter((x) => (!lang || x.lang === lang) && (key == null || x.key === key));
GS.t = (s, p) => GS.I18N._ip(GS.I18N.roh(GS.sprache, s), p);
GS.tm = (key, s, p) => GS.I18N._ip(GS.I18N.roh(GS.sprache, s, key), p);
GS.tg = (s, p) => GS.I18N._ip(GS.I18N.roh(GS.inhalt, s), p);
GS.tmg = (key, s, p) => GS.I18N._ip(GS.I18N.roh(GS.inhalt, s, key), p);
/* Zahl in einer bestimmten Sprache (Zähler in Texten der Oberfläche folgen der Oberfläche, nicht dem Projekt) */
GS.fmtL = (n, dec, lang) => { const alt = GS._inhaltFest; GS._inhaltFest = GS.I18N.gueltig(lang) ? lang : alt; try { return GS.fmt(n, dec); } finally { GS._inhaltFest = alt; } };
GS.tn = (n, eins, mehr, p) => GS.t(n === 1 ? eins : mehr, Object.assign({ n: GS.fmtL(n, 0, GS.sprache) }, p || {}));
GS.tgn = (n, eins, mehr, p) => GS.tg(n === 1 ? eins : mehr, Object.assign({ n: GS.fmt(n, 0) }, p || {}));
/* Text in einer bestimmten Sprache (für Aufträge an den Assistenten, Exporte in fester Sprache) */
GS.tl = (lang, s, p, key) => GS.I18N._ip(GS.I18N.roh(lang, s, key), p);

/* ---------------------------------------------------------------- Texte einer Grafik durchlaufen
   fn(text) liefert den neuen Text. Nur echte Texte: Titelzeilen, Felder vom Typ Text, Absatz und Begriffe (auch in Listen),
   Spaltenbeschriftungen, Werte in Text- und Periodenspalten, Bildunterschriften der Schritte, Texte der freien Szene
   (auch eingebettete Diagramme). Auswahlwerte, Symbole, Zahlen, Wahrheitswerte und Kennungen der Szene bleiben unverändert.
   Verweise zwischen Texten (Kategorie hervorheben, von/nach über Namen) bleiben gültig, weil gleiche Texte gleich übersetzt werden. */
GS.I18N.TEXTTYPEN = { text: 1, area: 1, strs: 1 };
GS.I18N.texte = (key, o, fn) => {
  if (!o || typeof o !== 'object') return o;
  const m = GS.MODULE[key];
  const tx = (v) => (typeof v === 'string' && v.trim() ? fn(v) : v);
  ['titel', 'untertitel', 'quelle', 'fussnote', 'alt'].forEach((k) => { if (typeof o[k] === 'string') o[k] = tx(o[k]); });
  const walk = (defs, f) => {
    if (!f || typeof f !== 'object') return;
    (defs || []).forEach((d) => {
      const v = f[d.k]; if (v == null) return;
      if (d.typ === 'liste') { if (Array.isArray(v)) v.forEach((it) => walk(d.sub, it)); return; }
      if (d.typ && !GS.I18N.TEXTTYPEN[d.typ]) return;
      if (typeof v === 'string') f[d.k] = tx(v);
      else if (Array.isArray(v)) f[d.k] = v.map(tx);
    });
  };
  if (m) walk(m.felder, o.felder);
  const d = o.daten;
  if (d && Array.isArray(d.spalten)) {
    d.spalten.forEach((s) => { if (s && typeof s.label === 'string') s.label = tx(s.label); });
    (d.zeilen || []).forEach((z) => { if (Array.isArray(z)) z.forEach((v, i) => { const s = d.spalten[i]; if (s && (!s.typ || s.typ === 'text' || s.typ === 'periode')) z[i] = tx(v); }); });
  }
  if (Array.isArray(o.schritte)) o.schritte.forEach((s) => { if (s && typeof s === 'object') ['titel', 'text', 'notiz'].forEach((k) => { s[k] = tx(s[k]); }); });
  const sz = o.szene;
  if (sz && typeof sz === 'object') {
    (sz.elemente || []).forEach((e) => {
      if (!e || typeof e !== 'object') return;
      ['text', 'untertext', 'praefix', 'suffix', 'titel', 'label'].forEach((k) => { if (typeof e[k] === 'string') e[k] = tx(e[k]); });
      if (e.modul && GS.MODULE[e.modul]) GS.I18N.texte(e.modul, { felder: e.felder, daten: e.daten }, fn);
    });
    (sz.schritte || []).forEach((s) => { if (s && typeof s === 'object') ['titel', 'text'].forEach((k) => { s[k] = tx(s[k]); }); });
  }
  return o;
};
/* Liste aller Texte in fester Reihenfolge (für Werkzeuge und den Abgleich zweier Sprachfassungen) */
GS.I18N.liste = (key, o) => { const out = []; GS.I18N.texte(key, GS.clone(o), (s) => { out.push(s); return s; }); return out; };

/* Texte ohne Buchstaben (Zahlen, Prozent, Datum) stehen nicht im Wörterbuch; im Englischen folgen sie dem englischen Format:
   „96 %“ → „96%“, „4,2“ → „4.2“, „1.200“ → „1,200“, „30.11.2026“ → „11/30/2026“. Nur für Beispiele und Vorgaben, nie für eigene Inhalte. */
GS.I18N.zahlText = (s, lang) => {
  if (lang !== 'en' || typeof s !== 'string' || !s || /[A-Za-zÄÖÜäöüß]/.test(s) || !/\d/.test(s)) return s;
  const d = /^\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*$/.exec(s); if (d) return +d[2] + '/' + +d[1] + '/' + d[3];
  return s.replace(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+,\d+/g, (t) => t.replace(/\./g, '\u0001').replace(',', '.').replace(/\u0001/g, ',')).replace(/(\d)[ \u00A0]+(%|‰)/g, '$1$2');
};
GS.I18N.beispielText = (lang, s, key) => { const v = GS.I18N.roh(lang, s, key); return v === s ? GS.I18N.zahlText(s, lang) : v; };
/* Beispiel eines Moduls in einer Sprache (zwischengespeichert); Deutsch ist das Original */
GS.beispielVon = (key, lang) => {
  lang = lang || GS.inhalt; const m = GS.MODULE[key]; if (!m || !m.beispiel) return null;
  if (lang === 'de') return m.beispiel;
  const c = (GS.I18N._bsp[lang] = GS.I18N._bsp[lang] || {});
  if (!c[key]) c[key] = GS.I18N.texte(key, GS.clone(m.beispiel), (s) => GS.I18N.beispielText(lang, s, key));
  return c[key];
};
/* Texte einer Grafik in eine andere Sprache bringen, ohne eigene Inhalte anzutasten. Übersetzt werden nur Texte, die die Anwendung
   selbst als Inhalt angelegt hat und die noch wörtlich so dastehen:
   - Beispiel und Vorgaben des Moduls (GS.I18N.paare),
   - weitere Inhaltsquellen (GS.I18N.inhaltQuelle), etwa das Beispielprojekt, je Modul in beiden Sprachen nebeneinandergelegt,
   - Einträge der Wörterbücher, die ausdrücklich für Inhalte freigegeben sind (GS.I18N.inhaltErlauben): im allgemeinen Wörterbuch
     Standardschritte, Platzhalter der Anwendung und Einheiten des Glossars, im Wörterbuch eines Moduls einzelne Vorlagentexte.
   Sonst gelten die Wörterbücher für Inhalte nicht: Sie enthalten auch Bezeichnungen der Oberfläche und Beschriftungen, die das Modul
   beim Zeichnen erzeugt („Ziel“ als Feld oder Legende). Ein eigener Untertitel „Ziel“ bleibt deshalb stehen. */
GS.I18N.INHALT = new Set(['Ausgangslage', 'Gesamtbild', 'Hinweis', 'Text', 'Neu', 'Kategorie', 'Wert', 'Zeitpunkt',
  'Mio. Euro', 'Tsd. Euro', 'Mrd. Euro', 'Euro', 'Pkt.', 'Prozentpunkte']);
GS.I18N.INHALT_MODUL = {};
GS.I18N.QUELLEN = [];
/* texte: deutsche Schlüssel; key: Modul (dann aus dessen Wörterbuch), sonst allgemein */
GS.I18N.inhaltErlauben = (texte, key) => {
  const z = key ? (GS.I18N.INHALT_MODUL[key] = GS.I18N.INHALT_MODUL[key] || new Set()) : GS.I18N.INHALT;
  (texte || []).forEach((t) => { if (typeof t === 'string' && t) z.add(t); }); GS.I18N._std = {};
};
/* fn(lang) liefert Inhalte in einer Sprache als [{ key, texte: [...] }], in jeder Sprache in derselben Reihenfolge und Struktur */
GS.I18N.inhaltQuelle = (fn) => { if (typeof fn === 'function') GS.I18N.QUELLEN.push(fn); GS.I18N._std = {}; };
GS.I18N.quellPaare = (von, nach) => {
  const id = '#q|' + von + '|' + nach, c = GS.I18N._std; if (c[id]) return c[id];
  const map = new Map();
  GS.I18N.QUELLEN.forEach((fn) => {
    let a = null, b = null; try { a = fn(von); b = fn(nach); } catch (e) { a = b = null; }
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return;
    a.forEach((x, i) => {
      const y = b[i]; if (!x || !y || x.key !== y.key || !Array.isArray(x.texte) || !Array.isArray(y.texte) || x.texte.length !== y.texte.length) return;
      const z = map.get(x.key || '') || new Map(); map.set(x.key || '', z);
      x.texte.forEach((s, j) => { const t = y.texte[j]; if (typeof s === 'string' && s && typeof t === 'string' && t && s !== t && !z.has(s)) z.set(s, t); });
    });
  });
  return (c[id] = map);
};
/* Eintrag für einen Inhaltstext: freigegebene Einträge des Modulwörterbuchs, sonst des allgemeinen Wörterbuchs */
GS.I18N.inhaltRoh = (lang, de, key) => {
  const fm = key && GS.I18N.INHALT_MODUL[key], m = fm && fm.has(de) && GS.I18N.m[lang] && GS.I18N.m[lang][key], v = m && m[de]; if (v) return v;
  return GS.I18N.INHALT.has(de) ? (GS.I18N.w[lang] || {})[de] || null : null;
};
GS.I18N.paare = (key, von, nach) => {
  const id = key + '|' + von + '|' + nach, c = GS.I18N._std; if (c[id]) return c[id];
  const map = new Map(), m = GS.MODULE[key];
  if (m) {
    const zip = (a, b) => a.forEach((s, i) => { if (b[i] != null && b[i] !== s && !map.has(s)) map.set(s, b[i]); });
    if (m.beispiel) zip(GS.I18N.liste(key, GS.beispielVon(key, von)), GS.I18N.liste(key, GS.beispielVon(key, nach)));
    const std = (l) => { const alt = GS._inhaltFest; GS.inhaltFest(l); try { return GS.I18N.liste(key, GS.neueGrafik(key, false)); } finally { GS._inhaltFest = alt; } };
    zip(std(von), std(nach));
  }
  return (c[id] = map);
};
/* Rückübersetzung der freigegebenen Wörterbucheinträge nur, wo sie eindeutig ist: ein englischer Wert mit mehreren deutschen Schlüsseln
   (Starting point ⇐ Ausgangslage, Ausgangspunkt) wird im Modulwörterbuch vorrangig, im allgemeinen Wörterbuch gar nicht zurückübersetzt */
GS.I18N.umkehr = (lang, key) => {
  const id = '~' + lang + '|' + (key || ''), c = GS.I18N._std; if (c[id]) return c[id];
  const r = new Map(), mehrdeutig = new Set();
  const frei = (w, erlaubt) => { const o = {}; if (w && erlaubt) erlaubt.forEach((de) => { if (w[de]) o[de] = w[de]; }); return o; };
  const doppelt = (w) => { const l = new Map(), d = new Set(); Object.keys(w || {}).forEach((de) => { const en = w[de]; if (l.has(en) && l.get(en) !== de) d.add(en); else l.set(en, de); }); return d; };
  const add = (w, vorrang) => { Object.keys(w).forEach((de) => { const en = w[de]; if (vorrang || !r.has(en)) { if (!vorrang && r.has(en) && r.get(en) !== de) mehrdeutig.add(en); r.set(en, de); } }); };
  const mw = key ? (GS.I18N.m[lang] || {})[key] : null, aw = GS.I18N.w[lang] || {};
  if (mw) add(frei(mw, GS.I18N.INHALT_MODUL[key]), true);
  const modul = new Set(r.keys());
  add(frei(aw, GS.I18N.INHALT), false);
  doppelt(aw).forEach((en) => mehrdeutig.add(en));
  mehrdeutig.forEach((en) => { if (!modul.has(en)) r.delete(en); });
  return (c[id] = r);
};
GS.I18N.text = (s, von, nach, key) => {
  if (typeof s !== 'string' || !s || von === nach) return s;
  if (key) { const p = GS.I18N.paare(key, von, nach).get(s); if (p != null) return p; }
  const q = GS.I18N.quellPaare(von, nach).get(key || ''); if (q && q.has(s)) return q.get(s);
  let de = s;
  if (von !== 'de') { de = GS.I18N.umkehr(von, key).get(s); if (de == null) return s; }
  if (nach === 'de') return de;
  const v = GS.I18N.inhaltRoh(nach, de, key);
  return v == null ? s : v;
};
/* Inhaltsquelle Beispielprojekt: Projekttitel und Texte jeder Grafik (mit Zusatzelementen), je Modul */
GS.I18N.inhaltQuelle((lang) => {
  const A = GS.App; if (!A || typeof A.beispielProjekt !== 'function' || !GS.Beispiele) return [];
  /* alle mitgelieferten Beispielprojekte */
  return [].concat(...GS.Beispiele.liste.map((b) => {
    const p = A.beispielProjekt(lang, b.id);
    return [{ key: '', texte: [p.meta.titel] }].concat(p.grafiken.map((g) => ({ key: g.modul, texte: GS.I18N.liste(g.modul, g).concat((g.extras || []).map((e) => (e && e.text) || '')) })));
  }));
});
/* merk: Merkliste des Projekts (meta.sprachMerk). Jede Übersetzung von → nach wird als Ziel → Quelle gemerkt; beim Zurückwechseln
   gilt zuerst die Merkliste, so kehrt jeder Text genau in seine frühere Fassung zurück (auch bei mehrdeutigen Wörterbuchwerten). */
GS.I18N.mitMerk = (merk, von, nach) => {
  const hin = merk ? (merk[von + '>' + nach] = merk[von + '>' + nach] || {}) : null, zurueck = merk ? merk[nach + '>' + von] : null;
  /* je Modul getrennt gemerkt: derselbe englische Text kann in zwei Modulen aus verschiedenen deutschen Texten stammen */
  return (s, key) => {
    const k = key || '', z = zurueck && zurueck[k];
    if (z && typeof s === 'string' && Object.prototype.hasOwnProperty.call(z, s)) return z[s];
    const t = GS.I18N.text(s, von, nach, key);
    if (hin && t !== s && typeof t === 'string') { const h = (hin[k] = hin[k] || {}); if (!Object.prototype.hasOwnProperty.call(h, t)) h[t] = s; }
    return t;
  };
};
GS.I18N.grafikUebersetzen = (g, von, nach, merk) => {
  if (!g || von === nach) return g;
  const tr = typeof merk === 'function' ? merk : GS.I18N.mitMerk(merk, von, nach);
  GS.I18N.texte(g.modul, g, (s) => tr(s, g.modul));
  (g.extras || []).forEach((e) => { if (e && typeof e.text === 'string') e.text = tr(e.text, g.modul); });
  /* Teile einer Folie sind eingebettete Grafiken */
  if (Array.isArray(g.teile)) g.teile.forEach((t) => GS.I18N.grafikUebersetzen(t, von, nach, tr));
  return g;
};
GS.I18N.projektUebersetzen = (p, von, nach) => {
  if (!p || von === nach) return p;
  const merk = p.meta ? (p.meta.sprachMerk = p.meta.sprachMerk && typeof p.meta.sprachMerk === 'object' ? p.meta.sprachMerk : {}) : null;
  const tr = GS.I18N.mitMerk(merk, von, nach);
  if (p.meta && typeof p.meta.titel === 'string') p.meta.titel = tr(p.meta.titel);
  (p.grafiken || []).forEach((g) => GS.I18N.grafikUebersetzen(g, von, nach, tr));
  ((p.meta && p.meta.bausteine) || []).forEach((b) => { if (b && b.grafik) GS.I18N.grafikUebersetzen(b.grafik, von, nach, tr); });
  return p;
};

/* Anzeigename einer Gestaltung: eigene Fassung der Edition (gestaltungen[].en = { name, kurz }) oder Wörterbuch */
GS.themeName = (T, kurz) => {
  if (!T) return '';
  const e = GS.sprache !== 'de' && T[GS.sprache] && typeof T[GS.sprache] === 'object' ? T[GS.sprache] : null;
  if (e && (kurz ? e.kurz || e.name : e.name)) return kurz ? e.kurz || e.name : e.name;
  return GS.t(kurz ? T.kurz || T.name : T.name);
};
