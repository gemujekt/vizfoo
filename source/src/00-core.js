/* vizfoo · Kern: Hilfsfunktionen, Gestaltungen, Symbole, Textmessung
   Alle Geometrie in Pixeln der Fläche (16:9 = 1920 × 1080). */
'use strict';

const GS = window.GS = window.GS || {};
GS.VERSION = '2.9.0';

/* ---------------------------------------------------------------- Hilfen */
GS.uid = (p) => (p || 'g') + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
GS.clone = (o) => JSON.parse(JSON.stringify(o));
/* Nachschlagewerk ohne geerbte Namen: Wird es mit Text aus einer Datei befragt, findet „constructor“ oder „toString“ nichts */
GS.nachschlagewerk = (o) => Object.assign(Object.create(null), o);
/* Text ohne HTML-Tags; wiederholt, bis nichts mehr zu entfernen ist (verschachtelte Reste wie "<<b>b>") */
GS.ohneTags = (s) => { let t = String(s == null ? '' : s), alt; do { alt = t; t = t.replace(/<[^>]*>/g, ''); } while (t !== alt); return t; };
GS.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
GS.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
GS.lerp = (a, b, t) => a + (b - a) * t;
GS.sum = (a) => a.reduce((s, v) => s + (+v || 0), 0);
GS.max = (a) => (a.length ? Math.max.apply(null, a) : 0);
GS.min = (a) => (a.length ? Math.min.apply(null, a) : 0);
/* Zahlenreihe 0 bis n − 1; höchstens eine Million, damit eine riesige Zahl aus einer Datei nicht den Speicher füllt */
GS.range = (n) => Array.from({ length: Math.max(0, Math.min(Math.trunc(n) || 0, 1e6)) }, (_, i) => i);
GS.round = (v, d) => { const f = Math.pow(10, d == null ? 2 : d); return Math.round(v * f) / f; };
GS.hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
GS.slug = (s) => String(s || 'grafik').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'grafik';
GS.dateiname = (s, ext) => {
  const t = String(s || 'Grafik').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Grafik';
  return t + ext;
};
/* deterministischer Zufall (für Streuung, Kraftlayout, Ausbreitung) */
GS.rng = (seed) => { let s = (typeof seed === 'number' ? seed : parseInt(GS.hash(seed), 36)) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 1e9) / 1e9; }; };

/* ---------------------------------------------------------------- Zahlen und fehlende Werte
   GS.fehlt(v)            leere Zelle oder ein übliches Zeichen dafür (–, n/a, k. A., #NV)
   GS.zahlLesen(v, fmt)   Zahl oder null, wenn der Text keine eindeutige Zahl ist (Datum, Uhrzeit, Bereich, Wort); fmt 'de' oder 'en' sagt, wie
                          mehrdeutige Schreibweisen gelesen werden (1.234 und 1,234), ohne Angabe gilt die Sprache der Grafiken
   GS.zahlFormat(werte, sonst)  Schreibweise einer Spalte: Ein eindeutiger Wert (0.125) klärt die mehrdeutigen (1.250); sonst gilt „sonst“
   GS.num(v)              Zahl; nicht Lesbares ergibt 0. Wo eine Lücke etwas anderes bedeutet als 0, vorher GS.fehlt oder GS.zahlLesen fragen. */
GS.FEHLT = /^(?:[-−–—]+|n\/?a|n\.\s?a\.?|k\.?\s?a\.?|#nv|#n\/a|#wert!|#value!|null|nan|leer)$/i;
GS.fehlt = (v) => v == null || (typeof v === 'number' ? !isFinite(v) : typeof v === 'string' && (v.trim() === '' || GS.FEHLT.test(v.trim())));
/* Zahltext in Vorzeichen, Ziffernblock, Exponent und Rest zerlegen; null, wenn er nicht mit einer Zahl beginnt */
GS._zahlTeile = (v) => {
  let s = String(v).trim().replace(/[\s\u00a0\u2009\u202f]+/g, ' ').replace(/[−–]/g, '-'), neg = false;
  const kl = /^\((.+)\)$/.exec(s); if (kl) { neg = true; s = kl[1].trim(); }
  s = s.replace(/^([+-]?)\s*(?:€|\$|£|EUR|USD|GBP|CHF)\s*(?=[+-]?[\d.,])/i, '$1').replace(/^([+-])\s+(?=\d)/, '$1');
  const m = /^([+-]?)((?:\d+(?:[ '’]\d{3})+(?!\d)|\d+)?(?:[.,]\d+)*)([.,]?)(?:[eE]([+-]?\d+))?(.*)$/.exec(s);
  if (!m || !/\d/.test(m[2])) return null;
  if (m[1] === '-') neg = !neg;
  return { neg, ziffern: m[2].replace(/[ '’]/g, ''), ende: m[3], exp: m[4] ? +m[4] : 0, rest: m[5].trim() };
};
/* Dezimalzeichen eines Ziffernblocks: '.', ',', '' (keins), 'x' (ungültig) oder '?' (1.234 oder 1,234: hängt von der Sprache ab) */
GS._dezimal = (z) => {
  const p = (z.match(/\./g) || []).length, k = (z.match(/,/g) || []).length; if (!p && !k) return '';
  const gruppen = (t, c) => new RegExp('^\\d{1,3}(?:\\' + c + '\\d{3})+$').test(t);
  if (p && k) { const d = z.lastIndexOf('.') > z.lastIndexOf(',') ? '.' : ',', t = d === '.' ? ',' : '.', i = z.lastIndexOf(d); return z.indexOf(d) === i && gruppen(z.slice(0, i), t) ? d : 'x'; }
  const c = p ? '.' : ','; if (p + k > 1) return gruppen(z, c) ? (c === '.' ? ',' : '.') : 'x';
  return /^[1-9]\d{0,2}[.,]\d{3}$/.test(z) ? '?' : c;
};
GS.zahlLesen = (v, fmt) => {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (GS.fehlt(v) || typeof v !== 'string') return null;
  const t = GS._zahlTeile(v); if (!t) return null;
  /* hinter der Zahl nur eine Einheit oder ein Wort: „12.03.2024“, „12:30“, „10-20“ und „2024-03-12“ sind keine Zahl */
  if (t.rest ? !/^[%‰€$£°µ²³/A-Za-zÄÖÜäöüß]/.test(t.rest) || /^\/\s*\d/.test(t.rest) : t.ende) return null;
  let d = GS._dezimal(t.ziffern); if (d === 'x') return null;
  if (d === '?') d = (fmt || GS.inhalt) === 'en' ? '.' : ',';
  const n = parseFloat((d === ',' ? t.ziffern.replace(/\./g, '').replace(',', '.') : t.ziffern.replace(/,/g, '')) + 'e' + t.exp);
  return isFinite(n) ? (t.neg && n ? -n : n) : null;
};
GS.zahlFormat = (werte, sonst) => {
  let punkt = 0, komma = 0;
  (werte || []).forEach((v) => { if (typeof v !== 'string' || GS.zahlLesen(v) == null) return; const d = GS._dezimal(GS._zahlTeile(v).ziffern); if (d === '.') punkt++; else if (d === ',') komma++; });
  return punkt && !komma ? 'en' : komma && !punkt ? 'de' : sonst || (GS.inhalt === 'en' ? 'en' : 'de');
};
GS.LUECKENTEXTE = new Set();
GS.num = (v) => { const n = GS.zahlLesen(v); return n == null ? 0 : n; };
/* gültige Zahl ohne Einheit oder Wort dahinter (Prozent und Währung sind erlaubt) */
GS.isNum = (v) => { if (typeof v === 'number') return isFinite(v); if (GS.zahlLesen(v) == null) return false; return /^(?:[%€$£]|EUR|USD|GBP|CHF)?$/i.test(GS._zahlTeile(v).rest); };
GS.fmt = (n, dec) => {
  n = +n || 0;
  /* toFixed wirft über 100 Stellen; mehr als zehn zeigt keine Grafik */
  if (dec != null) dec = GS.clamp(Math.trunc(+dec) || 0, 0, 10);
  if (dec == null) dec = Math.abs(n % 1) > 1e-9 ? (Math.abs(n) < 10 ? GS.decFor([n]) : (Math.abs(n % 1) > 0.05 ? 1 : 0)) : 0;
  const neg = n < 0 && Math.abs(n) >= Math.pow(10, -dec) / 2; n = Math.abs(n);
  const s = n.toFixed(dec).split('.'), en = GS.inhalt === 'en';
  s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : '.');
  return (neg ? '−' : '') + s.join(en ? '.' : ',');
};
GS.fmtS = (n, dec) => (n > 0 ? '+' : '') + GS.fmt(n, dec);
/* Einheit hinter einer Zahl: im Deutschen mit Leerzeichen (12,5 %), im Englischen Prozent ohne (12.5%) */
GS.einheitSuffix = (einheit) => (!einheit ? '' : (einheit === '%' || einheit === '‰') && GS.inhalt === 'en' ? einheit : ' ' + einheit);
/* Einheit als Vor- und Nachsatz. Im Englischen stehen Währungen vor der Zahl und Größenordnungen direkt dahinter:
   „EUR m“ → „EUR 18.6m“, „EUR“ → „EUR 1,450“, „m“ → „19.7m“, „%“ → „12.5%“. Im Deutschen immer Leerzeichen und Einheit dahinter.
   Zählanimationen (zahl: { praefix, suffix }) und GS.mitEinheit nutzen dieselbe Regel; GS.einheitSuffix bleibt für reine Nachsätze. */
GS.einheitTeile = (einheit) => {
  const e = String(einheit == null ? '' : einheit).trim();
  if (!e) return { praefix: '', suffix: '' };
  if (GS.inhalt === 'en') {
    /* Währung (mit geschütztem Leerzeichen), optional Größenordnung und Zusatz: „EUR m per year“ → „EUR 4.2m per year“ */
    const m = /^(EUR|USD|GBP|CHF|€|\$|£)\s?(k|m|bn|tn)?(\s.+)?$/.exec(e);
    /* kurz: Nachsatz ohne Zusatz (für den Anfangswert einer Spanne: „EUR 1.0m to EUR 1.8m per year“) */
    if (m) return { praefix: m[1] + (/^[€$£]$/.test(m[1]) ? '' : '\u00A0'), suffix: (m[2] || '') + (m[3] || ''), kurz: m[2] || '', waehrung: true };
    const g = /^(k|m|bn|tn)(\s.+)?$/.exec(e); if (g) return { praefix: '', suffix: g[1] + (g[2] || ''), kurz: g[1] };
    if (e === '%' || e === '‰') return { praefix: '', suffix: e };
  }
  return { praefix: '', suffix: ' ' + e };
};
/* Vorzeichen gehört vor eine vorangestellte Währung: „−EUR 0.8m“, „+EUR 834k“ */
GS.waehrungVorsatz = (p) => /^(EUR|USD|GBP|CHF)[ \u00A0]$|^[€$£]$/.test(String(p || ''));
GS.mitEinheit = (txt, einheit) => {
  if (!einheit) return txt;
  const t = GS.einheitTeile(einheit), s = String(txt), v = t.waehrung ? /^[+−-]/.exec(s) : null;
  return v ? v[0] + t.praefix + s.slice(1) + t.suffix : t.praefix + s + t.suffix;
};
GS.wert = (n, o) => { o = o || {}; return (o.praefix || '') + GS.mitEinheit(o.vorzeichen ? GS.fmtS(n, o.dec) : GS.fmt(n, o.dec), o.einheit) ; };
GS.strs = (s) => Array.isArray(s) ? s.map((x) => String(x).trim()).filter(Boolean) : String(s == null ? '' : s).split(/\n|;/).map((x) => x.replace(/^\s*[-–•]\s*/, '').trim()).filter(Boolean);
GS.nums = (s) => Array.isArray(s) ? s.map(GS.num) : String(s == null ? '' : s).split(/[;|]/).map((x) => x.trim()).filter((x) => x !== '').map(GS.num).map((x) => GS.clamp(x, -1e15, 1e15));

/* Stärke eines Zusammenhangs (Korrelationskoeffizient r), einheitlich für alle Module: |r| < 0,3 schwach, < 0,7 mittel, sonst stark */
GS.korrStaerke = (r) => { const a = Math.abs(+r || 0); return a < 0.3 ? 'schwach' : a < 0.7 ? 'mittel' : 'stark'; };

/* Pfadzugriff "felder.knoten.2.text" */
GS.get = (o, p) => { const a = String(p).split('.'); for (const k of a) { if (o == null) return undefined; o = o[k]; } return o; };
GS.set = (o, p, v) => {
  const a = String(p).split('.');
  for (let i = 0; i < a.length - 1; i++) { if (o[a[i]] == null) o[a[i]] = /^\d+$/.test(a[i + 1]) ? [] : {}; o = o[a[i]]; }
  o[a[a.length - 1]] = v;
};

/* ---------------------------------------------------------------- Farben */
GS.rgb = (h) => { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
GS.hex = (r) => '#' + r.map((v) => GS.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
GS.lum = (h) => { const c = GS.rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
GS.kontrast = (a, b) => { const x = GS.lum(a), y = GS.lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
GS.mix = (a, b, t) => { const x = GS.rgb(a), y = GS.rgb(b); return GS.hex(x.map((v, i) => v + (y[i] - v) * t)); };
GS.auf = (bg, T) => { const a = T.dark ? T.c.bg : T.c.text, b = T.dark ? T.c.text : '#FFFFFF'; return GS.kontrast(bg, a) >= GS.kontrast(bg, b) ? a : b; };
/* Textfarbe aus einer Reihenfarbe mit ausreichendem Kontrast (mindestens 4,5 : 1) */
GS.textFarbe = (c, T, bg) => { bg = bg || T.c.bg; if (!c) return T.c.text; let f = 0, o = c; while (GS.kontrast(o, bg) < 4.5 && f < 1) { f += 0.1; o = GS.mix(c, T.c.text, f); } return o; };
GS.isHex = (s) => /^#[0-9a-f]{6}$/i.test(String(s));

/* ---------------------------------------------------------------- Edition
   Alles Markenspezifische (Gestaltungen, Schriften, Symbolsätze, Logo, Texte, Vorgaben) kommt aus den
   Edition-Daten, die der Build als <script id="data-edition"> einbettet. Der Kern kennt keine Marke. */
GS.EDITION = (() => { try { const el = document.getElementById('data-edition'); return el && el.textContent.trim() ? JSON.parse(el.textContent) : null; } catch (e) { return null; } })() || {};
GS.EDITION.gestaltungen = GS.EDITION.gestaltungen || [];
GS.EDITION.schriften = GS.EDITION.schriften || {};
GS.EDITION.symbole = GS.EDITION.symbole || { saetze: [], begriffe: {} };
GS.EDITION.texte = GS.EDITION.texte || {};
GS.EDITION.vorgaben = GS.EDITION.vorgaben || {};
/* Text der Edition mit Rückfall */
/* Texte der Edition je Sprache: texte.en.<schlüssel> für Englisch; ohne eigene Fassung der übersetzte Standardtext.
   Der Name der KI-Brücke („assistent“) ist ein Eigenname und bleibt in jeder Sprache gleich. */
GS.etext = (k, std) => {
  const T = GS.EDITION.texte, l = GS.sprache;
  if (l && l !== 'de') {
    const e = T[l] && typeof T[l] === 'object' ? T[l][k] : undefined; if (e != null) return e;
    if (k === 'assistent' && T[k] != null) return T[k];
    if (k === 'produktImSatz') return GS.NAME;
    return std == null || !GS.t ? std : GS.t(std);
  }
  return T[k] != null ? T[k] : std;
};
/* Produkt, Anzeigename der Edition und Dateiformat der Projekte (eine Edition darf ein eigenes Format führen) */
GS.PRODUKT = 'vizfoo';
GS.NAME = GS.EDITION.name || GS.PRODUKT;
GS.FORMAT = GS.EDITION.format || 'vizfoo';
GS.SCHEMA = GS.FORMAT + '/1';
/* Name der KI-Brücke (Aufträge an einen Assistenten, Übernahme der Antwort); _H für HTML */
GS.ASSISTENT = GS.etext('assistent', 'p&c');
GS.ASSISTENT_H = GS.esc(GS.ASSISTENT);
/* Früherer Name des Kerns (bis 2.5.0): Projekte, Designdateien und gespeicherte Einstellungen von damals bleiben lesbar;
   zugleich Startwert der Zufallsfolgen für Beispieldaten, damit Beispiele und Referenzbilder unverändert bleiben */
GS.FRUEHER = 'vizpat';
GS.formatBekannt = (f) => f === GS.FORMAT || f === 'vizfoo' || f === GS.FRUEHER;
/* Name im Satz, z. B. „vizfoo“ oder „das Studio“; gross = Satzanfang. Der Produktname selbst bleibt, wie die Edition ihn schreibt
   (vizfoo auch am Satzanfang klein); nur eine Umschreibung wie „das Studio“ beginnt am Satzanfang groß. */
GS.grossAmSatzanfang = (t) => (t === GS.NAME ? t : t.charAt(0).toUpperCase() + t.slice(1));
GS.imSatz = (gross) => { const t = GS.etext('produktImSatz', GS.NAME); return gross ? GS.grossAmSatzanfang(t) : t; };

/* ---------------------------------------------------------------- Gestaltungen */
GS.FS = { titel: 52, untertitel: 30, text: 28, label: 24, klein: 20, zahl: 60, gross: 96 };
/* Schrift aus der Beschreibung der Edition: Schnitte absteigend nach Mindestgewicht ("ab") */
GS.SCHRIFT_STD = { css: 'Arial, sans-serif', pdfErsatz: 'helvetica', lh: 1.2, metrik: { asc: 0.905, desc: 0.212 }, schnitte: [{ ab: 600, css: 700, office: 'Arial', officeFett: true }, { ab: 0, css: 400, office: 'Arial' }] };
GS.schrift = (s) => {
  s = s || GS.SCHRIFT_STD;
  const sn = (s.schnitte || GS.SCHRIFT_STD.schnitte).slice().sort((x, y) => y.ab - x.ab);
  const schnitt = (w) => sn.find((x) => (w || 400) >= x.ab) || sn[sn.length - 1];
  return {
    css: s.css, pdf: s.pdfErsatz || s.pdf || 'helvetica', pdfEingebettet: s.pdf || null, lh: s.lh || 1.2, metrik: s.metrik || GS.SCHRIFT_STD.metrik,
    face: (w) => schnitt(w).office, w: (w) => schnitt(w).css, bold: (w) => !!schnitt(w).officeFett
  };
};
/* neutrale Grautöne für helle Gestaltungen (Bänder, ausgegraute Flächen); aus den Farbrollen abgeleitet, wenn die Edition sie nicht festlegt */
GS.grauAus = (t) => ({ g100: t.c.panel3, g150: GS.mix(t.c.panel3, t.c.line, 0.4), g200: t.c.context, g300: t.c.line, g400: GS.mix(t.c.line, t.c.lineStrong, 0.35), g800: t.c.muted, g1000: t.c.text });
/* Gestaltung zur Laufzeit: Schrift aus dem Schlüssel der Edition oder aus einer eigenen Beschreibung (schriftDef) */
GS.themeAus = (t) => {
  const T = GS.clone(t); T.c = GS.nachschlagewerk(T.c); T.status = GS.nachschlagewerk(T.status);
  T.font = GS.schrift(t.schriftDef || GS.EDITION.schriften[t.schrift]);
  T.grau = Object.assign(GS.grauAus(T), t.grau || {});
  return T;
};
GS.THEMES = GS.nachschlagewerk();
GS.EDITION.gestaltungen.forEach((t) => { const T = GS.themeAus(t); GS.THEMES[T.id] = T; });
GS.STANDARD = GS.THEMES[GS.EDITION.vorgaben.gestaltung] ? GS.EDITION.vorgaben.gestaltung : Object.keys(GS.THEMES)[0];
/* Eigene Designs liegen im Projekt (meta.designs: [{ id, name, rezept, theme }]); die Quelle setzt die Anwendung */
GS.designQuelle = () => [];
GS._eigene = new WeakMap();
GS.eigenesTheme = (id) => {
  if (!id || typeof id !== 'string') return null;
  const d = (GS.designQuelle() || []).find((x) => x && x.id === id && x.theme && x.theme.c);
  if (!d) return null;
  let T = GS._eigene.get(d.theme);
  if (!T) { T = GS.themeAus(d.theme); T.id = id; T.eigen = true; T.name = T.kurz = d.name || T.name || 'Eigenes Design'; GS._eigene.set(d.theme, T); }
  return T;
};
GS.theme = (id) => GS.THEMES[id] || GS.eigenesTheme(id) || GS.THEMES[GS.STANDARD];

/* Farbrollen, die in Szenen und Anpassungen erlaubt sind */
GS.ROLLEN = [
  ['primary', 'Leitfarbe'], ['accent', 'Akzent'], ['text', 'Text'], ['muted', 'Text gedämpft'], ['line', 'Linie hell'], ['lineStrong', 'Linie kräftig'],
  ['flaeche', 'Fläche'], ['panel2', 'Fläche hell'], ['bg', 'Hintergrund'], ['pos', 'Positiv'], ['neg', 'Negativ'], ['grenze', 'Grenze'],
  ['reihe1', 'Reihe 1'], ['reihe2', 'Reihe 2'], ['reihe3', 'Reihe 3'], ['reihe4', 'Reihe 4'], ['reihe5', 'Reihe 5'], ['reihe6', 'Reihe 6'],
  ['gut', 'Status gut'], ['warnung', 'Status Warnung'], ['kritisch', 'Status kritisch'], ['offen', 'Status offen'], ['keine', 'keine']
];
GS.farbe = (T, r, fallback) => {
  if (r == null || r === '') return fallback == null ? null : fallback;
  if (r === 'keine' || r === 'none') return null;
  if (GS.isHex(r)) return r.toUpperCase();
  if (T.c[r]) return T.c[r];
  let m = /^reihe(\d+)$/.exec(r); if (m) return T.series[(+m[1] - 1) % T.series.length];
  m = /^stufe(\d+)$/.exec(r); if (m) return T.seq[GS.clamp(+m[1], 0, T.seq.length - 1)];
  if (T.status[r]) return T.status[r];
  return fallback == null ? null : fallback;
};

/* ---------------------------------------------------------------- Flächenformate */
GS.FORMATE = GS.nachschlagewerk({
  '16:9': { w: 1920, h: 1080, name: '16:9 (1920 × 1080)' },
  '4:3': { w: 1440, h: 1080, name: '4:3 (1440 × 1080)' },
  '1:1': { w: 1080, h: 1080, name: '1:1 (1080 × 1080)' },
  '9:16': { w: 1080, h: 1920, name: '9:16 hochkant (1080 × 1920)' },
  'A4': { w: 1754, h: 1240, name: 'A4 quer (1754 × 1240)' },
  /* Folienanteile: Die Grafik füllt nur einen Teil einer 16:9-Folie, daneben bleibt Platz für eigene Inhalte. Die Fläche ist der
     Anteil in Folienpixeln (Schriftgrößen bleiben wie auf der ganzen Folie); `platz` nennt die möglichen Plätze, der erste ist Vorgabe. */
  'halb': { w: 960, h: 1080, name: 'Halbe Folie (960 × 1080)', folie: '16:9', platz: ['links', 'rechts'] },
  'zweidrittel': { w: 1280, h: 1080, name: 'Zwei Drittel der Folie (1280 × 1080)', folie: '16:9', platz: ['links', 'rechts'] },
  'drittel': { w: 640, h: 1080, name: 'Ein Drittel der Folie (640 × 1080)', folie: '16:9', platz: ['links', 'mitte', 'rechts'] },
  'halb-quer': { w: 1920, h: 540, name: 'Halbe Folie quer (1920 × 540)', folie: '16:9', platz: ['oben', 'unten'] },
  'viertel': { w: 960, h: 540, name: 'Viertel der Folie (960 × 540)', folie: '16:9', platz: ['oben-links', 'oben-rechts', 'unten-links', 'unten-rechts'] }
});
/* Maßstab eines Folienanteils: Die Grafik wird auf einer größeren Fläche aufgebaut und beim Platzieren auf der Folie verkleinert,
   so passt mehr Inhalt in den Anteil (die Schrift wird auf der Folie entsprechend kleiner). Nur bei Folienanteilen, sonst 1. */
GS.MASSSTAB = [1, 0.85, 0.75, 0.6, 0.5];
GS.massstab = (g) => { const f = GS.FORMATE[g && g.format]; return f && f.folie && GS.MASSSTAB.includes(+g.massstab) ? +g.massstab : 1; };
GS.formatGr = (g) => { const f = GS.FORMATE[g.format] || GS.FORMATE['16:9'], s = GS.massstab(g); return { w: Math.round(f.w / s), h: Math.round(f.h / s) }; };
/* Plätze eines Folienanteils; die Bezeichnungen werden beim Anzeigen übersetzt (GS.t) */
GS.PLATZ = { links: 'Links', mitte: 'Mitte', rechts: 'Rechts', oben: 'Oben', unten: 'Unten', 'oben-links': 'Oben links', 'oben-rechts': 'Oben rechts', 'unten-links': 'Unten links', 'unten-rechts': 'Unten rechts' };
/* Lage eines Folienanteils auf seiner Folie: { W, H (Folie), x, y, w, h (Anteil), platz, s (Maßstab) } oder null bei Formaten, die die ganze Fläche füllen */
GS.folienPlatz = (g) => {
  const f = GS.FORMATE[g && g.format]; if (!f || !f.folie) return null;
  const F = GS.FORMATE[f.folie], platz = f.platz.includes(g.platz) ? g.platz : f.platz[0];
  const x = /rechts/.test(platz) ? F.w - f.w : platz === 'mitte' ? (F.w - f.w) / 2 : 0, y = /unten/.test(platz) ? F.h - f.h : 0;
  return { W: F.w, H: F.h, x, y, w: f.w, h: f.h, platz, s: GS.massstab(g) };
};

/* ---------------------------------------------------------------- Symbole */
/* Symbolsätze der Edition. Ein Satz hat eine Art ("flaeche": farbige Flächensymbole mit Platzhalterfarben,
   "linie": Strichsymbole mit currentColor) und ordnet Begriffe (cloud, server, …) seinen Schlüsseln zu.
   Referenzen: Begriff ("cloud"), "<satz>:<schluessel>" oder nur "<schluessel>". */
GS.SATZ = GS.nachschlagewerk();
GS.SATZ_ORDER = [];
GS._umkehr = GS.nachschlagewerk();
(GS.EDITION.symbole.saetze || []).forEach((s) => {
  GS.SATZ[s.id] = Object.assign({}, s, { begriffe: GS.nachschlagewerk(s.begriffe) }); GS.SATZ_ORDER.push(s.id);
  const u = (GS._umkehr[s.id] = GS.nachschlagewerk()); Object.keys(s.begriffe || {}).forEach((b) => { if (u[s.begriffe[b]] == null) u[s.begriffe[b]] = b; });
});
GS.BEGRIFFE = Object.keys(GS.EDITION.symbole.begriffe || {});
GS._begriffSet = new Set(GS.BEGRIFFE);
GS.icons = {};
GS.loadIcons = () => {
  let j = null; const el = document.getElementById('data-symbole');
  try { j = el && el.textContent.trim() ? JSON.parse(el.textContent) : null; } catch (e) { j = null; }
  GS.icons = j || {};
  GS.SATZ_ORDER.forEach((id) => { const s = GS.icons[id] = GS.icons[id] || {}; s.svg = GS.nachschlagewerk(s.svg); s.meta = GS.nachschlagewerk(s.meta); });
};
GS.svgVon = (set, key) => { const s = GS.icons[set]; return s && s.svg && key != null ? s.svg[key] || null : null; };
GS.begriffVon = (set, key) => (GS._umkehr[set] || {})[key];
GS.schluesselFuer = (set, begriff) => ((GS.SATZ[set] || {}).begriffe || {})[begriff];
/* ref → {set, key, svg} in der Gestaltung T */
GS.iconRef = (ref, T) => {
  if (!ref) return null;
  ref = String(ref).trim();
  const ts = T && T.symbolsatz;
  let set = null, key = null;
  const m = /^([A-Za-z0-9_-]+):(.+)$/.exec(ref);
  if (m && GS.SATZ[m[1]]) { set = m[1]; key = m[2]; }
  else if (GS._begriffSet.has(ref)) {
    set = ts; key = GS.schluesselFuer(ts, ref);
    if (key == null) { const alt = GS.SATZ_ORDER.find((id) => GS.schluesselFuer(id, ref) != null); if (alt) { set = alt; key = GS.schluesselFuer(alt, ref); } }
  } else {
    key = ref;
    set = GS.SATZ_ORDER.find((id) => GS.svgVon(id, ref)) || GS.SATZ_ORDER.find((id) => GS.begriffVon(id, ref) != null) || ts;
  }
  /* ersetzbare Sätze folgen der Gestaltung, wenn deren Satz denselben Begriff kennt */
  if (set !== ts && GS.SATZ[set] && GS.SATZ[set].ersetzbar) {
    const b = GS.begriffVon(set, key), k2 = b != null ? GS.schluesselFuer(ts, b) : null;
    if (k2 != null && GS.svgVon(ts, k2)) { set = ts; key = k2; }
  }
  let s = GS.svgVon(set, key); if (s) return { set, key, svg: s };
  if (set !== ts) { const b = GS.begriffVon(set, key), k2 = b != null ? GS.schluesselFuer(ts, b) : null; s = k2 != null ? GS.svgVon(ts, k2) : null; if (s) return { set: ts, key: k2, svg: s }; }
  for (const id of GS.SATZ_ORDER) { s = GS.svgVon(id, key); if (s) return { set: id, key, svg: s }; }
  return null;
};
/* bekannt in T oder, ohne T, in irgendeiner Gestaltung */
GS.iconBekannt = (ref, T) => (T ? !!GS.iconRef(ref, T) : Object.keys(GS.THEMES).some((k) => !!GS.iconRef(ref, GS.THEMES[k])));
/* Farbcode, der unverändert in ein SVG gesetzt werden darf: #hex, currentColor, transparent, ein Farbname aus Buchstaben oder var(--name); sonst null */
GS.farbcode = (v) => (typeof v === 'string' && /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|[a-z]{3,20}|var\(--[a-z0-9-]{1,40}\))$/i.test(v) ? v : null);
/* Einfärbung: Strichsymbole in der Farbe; Flächensymbole: Leit-Platzhalter → farbe, Akzent-Platzhalter → akzent */
GS.iconColored = (r, T, farbe, akzent) => {
  let s = r.svg; const info = GS.SATZ[r.set] || {};
  /* die Farben können aus einer Datei stammen (Feld, Anpassung, eigenes Design) und stehen gleich im SVG-Text */
  const rolle = (k) => GS.farbcode(T.c[k]) || 'currentColor';
  farbe = GS.farbcode(farbe); akzent = GS.farbcode(akzent);
  if (info.art === 'linie') {
    s = s.replace(/currentColor/g, farbe || rolle('primary'));
    if (info.strich) s = s.replace(/stroke-width="2"/, 'stroke-width="' + info.strich + '"');
  } else {
    const ph = info.platzhalter || {}, L = ph.leit, Ak = ph.akzent;
    const f = farbe || (T.dark ? rolle('text') : L || rolle('primary'));
    const a = akzent || (farbe && farbe !== L && farbe !== T.c.primary ? farbe : (T.dark ? rolle('primary') : Ak || rolle('accent')));
    if (L) s = s.replace(new RegExp(L, 'gi'), '§F§');
    if (Ak) s = s.replace(new RegExp(Ak, 'gi'), '§A§');
    s = s.replace(/§F§/g, f).replace(/§A§/g, a);
  }
  return s;
};
/* innerer Teil (ohne äußeres svg) + viewBox für Einbettung */
GS.iconParts = (ref, T, farbe, akzent) => {
  const r = GS.iconRef(ref, T); if (!r) return null;
  const info = GS.SATZ[r.set] || {}, linie = info.art === 'linie';
  const s = GS.iconColored(r, T, farbe, akzent);
  const vb = (/viewBox="([^"]+)"/.exec(s) || [])[1] || info.viewBox || (linie ? '0 0 24 24' : '0 0 72 72');
  const inner = s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const rootAttr = linie ? ' fill="none" stroke="' + GS.esc(GS.farbcode(farbe) || GS.farbcode(T.c.primary) || 'currentColor') + '" stroke-width="' + (info.strich || '2') + '" stroke-linecap="round" stroke-linejoin="round"' : '';
  return { vb, inner, rootAttr, svg: s, set: r.set };
};
GS.iconDataUri = (ref, T, farbe, px) => {
  const p = GS.iconParts(ref, T, farbe); if (!p) return null;
  const s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + (px || 256) + '" height="' + (px || 256) + '" viewBox="' + p.vb + '"' + p.rootAttr + '>' + p.inner + '</svg>';
  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(s)));
};
/* Symbole der Oberfläche: Satz, Zuordnung (Name → Schlüssel) und Schlüsselmuster legt die Edition fest */
GS.OBERFLAECHE = GS.EDITION.symbole.oberflaeche || { satz: GS.SATZ_ORDER[0], muster: '{name}' };
GS.ikonSchluessel = (name) => (GS.OBERFLAECHE.zuordnung && GS.OBERFLAECHE.zuordnung[name]) || String(GS.OBERFLAECHE.muster || '{name}').replace('{name}', name);
GS.ikonRef = (name) => GS.OBERFLAECHE.satz + ':' + GS.ikonSchluessel(name);
GS.ikon = (name, cls) => {
  const set = GS.OBERFLAECHE.satz, info = GS.SATZ[set] || {};
  let s = GS.svgVon(set, GS.ikonSchluessel(name));
  if (!s) return '';
  if (info.art !== 'linie') Object.keys(info.platzhalter || {}).forEach((k) => { s = s.replace(new RegExp('fill="' + info.platzhalter[k] + '"', 'gi'), 'fill="currentColor"'); });
  return s.replace('<svg ', '<svg class="ic ' + (cls || '') + '" aria-hidden="true" focusable="false" ');
};

/* ---------------------------------------------------------------- Textmessung */
GS._mctx = null;
GS._mcache = new Map();
GS.fontCss = (T, w, size) => T.font.w(w || 400) + ' ' + size + 'px ' + T.font.css;
GS.measure = (s, size, w, T) => {
  const key = T.font.css + '|' + (w || 400) + '|' + size + '|' + s;
  let v = GS._mcache.get(key); if (v != null) return v;
  if (!GS._mctx) GS._mctx = document.createElement('canvas').getContext('2d');
  GS._mctx.font = GS.fontCss(T, w, size);
  v = GS._mctx.measureText(s).width;
  if (GS._mcache.size > 60000) GS._mcache.clear();
  GS._mcache.set(key, v);
  return v;
};
/* Umbruch in Zeilen; respektiert Zeilenumbrüche; trennt überlange Wörter */
GS.wrap = (text, size, w, maxW, T) => {
  const out = []; let hart = false;
  const ohne = (x) => x.replace(/­/g, '');
  const M = (x) => GS.measure(ohne(x), size, w, T);
  String(text == null ? '' : text).replace(/(\d) (%|‰|°C)/g, '$1\u00A0$2').split('\n').forEach((para) => {
    const words = para.split(/ +/);
    let line = '';
    words.forEach((word) => {
      if (!word) return;
      const test = line ? line + ' ' + word : word;
      if (M(test) <= maxW + 0.5) { line = test; return; }
      /* weiche Trennstellen: Wortanfang noch in die laufende Zeile */
      if (line && word.indexOf('­') > 0) {
        let best = -1; for (let j = word.indexOf('­'); j > 0; j = word.indexOf('­', j + 1)) { if (M(line + ' ' + word.slice(0, j) + '-') <= maxW + 0.5) best = j; }
        if (best > 0) { out.push(ohne(line + ' ' + word.slice(0, best)) + '-'); line = ''; word = word.slice(best + 1); if (M(word) <= maxW + 0.5) { line = word; return; } }
      }
      if (line) out.push(line);
      if (M(word) <= maxW + 0.5) { line = word; return; }
      /* langes Wort: an weicher Trennstelle, Bindestrich oder hart trennen */
      let rest = word;
      while (M(rest) > maxW + 0.5 && ohne(rest).length > 2) {
        let k = rest.length - 1;
        /* sehr langes Wort: halbieren, solange schon die Hälfte nicht passt, statt Zeichen für Zeichen von hinten zu messen */
        while (k > 60 && M(rest.slice(0, k >> 1) + '-') > maxW) k >>= 1;
        while (k > 1 && M(rest.slice(0, k) + '-') > maxW) k--;
        const hy = Math.max(rest.lastIndexOf('-', k), rest.lastIndexOf('­', k));
        if (hy > 2) k = hy + 1;
        const teil = rest.slice(0, k), ende = teil.slice(-1);
        if (ende === '­') out.push(ohne(teil) + '-');
        else { out.push(ohne(teil) + (ende === '-' ? '' : '-')); if (ende !== '-') hart = true; }
        rest = rest.slice(k);
      }
      line = rest;
    });
    out.push(line);
  });
  const r = (out.length ? out : ['']).map(ohne);
  r.hart = hart;
  return r;
};
/* Text in ein Feld einpassen: verkleinert bis min, sonst overflow */
GS.fit = (o, T) => {
  const w8 = o.weight || 400, lh = o.lh || T.font.lh;
  let size = o.size, min = o.min || Math.max(GS.FS.klein, Math.round(o.size * 0.7));
  if (min > size) min = size;
  const maxLines = o.maxLines || 99;
  for (;;) {
    const lines = GS.wrap(o.text, size, w8, o.w, T);
    const h = lines.length * size * lh;
    const fits = (o.h == null || h <= o.h + 0.5) && lines.length <= maxLines && !(lines.hart && size > min && !o.noshrink);
    if (fits || size <= min || o.noshrink) {
      let ovf = !fits;
      let ls = lines;
      if (!fits && o.ellipsis && o.h != null) {
        const n = Math.max(1, Math.min(maxLines, Math.floor((o.h + 0.5) / (size * lh))));
        if (ls.length > n) { ls = ls.slice(0, n); let last = ls[n - 1]; while (last.length > 1 && GS.measure(last + ' …', size, w8, T) > o.w) last = last.slice(0, -1); ls[n - 1] = last.replace(/\s+$/, '') + ' …'; ovf = true; }
      }
      return { lines: ls, size, h: ls.length * size * lh, lh, overflow: ovf, hart: !!lines.hart, size0: o.size, w: Math.max.apply(null, ls.map((l) => GS.measure(l, size, w8, T))) };
    }
    size = Math.max(min, size - Math.max(1, Math.round(size * 0.06)));
  }
};
GS.textW = (s, size, w, T) => GS.measure(String(s == null ? '' : s), size, w || 400, T);

/* ---------------------------------------------------------------- Kennzeichnung */
GS.KENNZEICHNUNG = [['', 'keine'], ['beispiel', 'Beispielwerte'], ['annahme', 'Annahme'], ['vorschlag', 'Vorschlag'], ['einordnung', 'Eigene Einordnung']];
/* Beschriftung in der Grafik: Inhaltssprache; in Auswahllisten der Oberfläche GS.t(label) verwenden */
GS.kennzLabel = (k) => { const f = GS.KENNZEICHNUNG.find((x) => x[0] === k); return f && k ? GS.tg(f[1]) : ''; };
