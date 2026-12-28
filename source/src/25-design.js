/* vizfoo · Eigene Designs: Generator (Markenfarben → vollständige Gestaltung), Prüfung, Import
   (Farbcodes, PowerPoint-Vorlage, Logo oder Bild, Designdatei), Designauswahl und Editor mit Live-Vorschau.
   Eigene Designs liegen im Projekt (meta.designs) und reisen so mit Datei, HTML-Export, Rückgängig und Versionen;
   zusätzlich merkt sich der Browser sie unter „Meine Designs“ für neue Projekte.
   Alle Texte in der Sprache der Oberfläche (GS.t); Namen der Standarddesigns über GS.themeName, eigene Namen bleiben. */
'use strict';

(() => {
  const D = GS.Design = {};
  const A = GS.App;
  const $ = A.$, $$ = A.$$, I = A.I, esc = GS.esc;
  const W = '#FFFFFF';
  const ui = GS.t;
  const zahl = (v, n) => { const z = String(Math.round(v * Math.pow(10, n || 1)) / Math.pow(10, n || 1)); return GS.sprache === 'de' ? z.replace('.', ',') : z; };
  /* Anzeigename: Standarddesigns übersetzt, eigene Designs wie benannt */
  D.name = (T, kurz) => (!T ? '' : T.eigen ? String((kurz && T.kurz) || T.name || '') : GS.themeName(T, kurz));
  const und = (l) => (l.length < 2 ? l[0] || '' : ui('{a} und {b}', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));
  const gross = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  /* Bezeichnung mitten im Satz: im Englischen klein (im Deutschen bleiben Hauptwörter groß) */
  const klein = (x) => (GS.sprache === 'de' ? x : x.charAt(0).toLowerCase() + x.slice(1));
  /* Vorgabename eines neuen Designs (in beiden Sprachen erkannt, damit ein Import den Namen übernehmen darf) */
  D.standardName = (n) => /^Eigenes Design/.test(String(n || '')) || String(n || '').indexOf(ui('Eigenes Design')) === 0;

  /* ================================================================ Farbmathematik */
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const enc = (v) => { v = GS.clamp(v, 0, 1); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); };
  D.lab = (h) => {
    const c = GS.rgb(h).map(lin), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047, y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, z = (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883;
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  };
  D.de = (a, b) => { const x = D.lab(a), y = D.lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  D.chroma = (h) => { const l = D.lab(h); return Math.hypot(l[1], l[2]); };
  D.oklch = (L, C, h) => {
    const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    return GS.hex([enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), enc(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)]);
  };
  D.zuOklch = (h) => {
    const c = GS.rgb(h).map(lin);
    const l = Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]), m = Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]), s = Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, b = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
  };
  /* Lesbarkeit herstellen: nur die Helligkeit verschieben (Farbton und Sättigung bleiben, Gelb wird Goldgelb statt Oliv);
     reicht das nicht, wird zum Schluss Richtung „gegen“ gemischt */
  const reicht = (o, gruende, ziel) => Math.min.apply(null, gruende.map((g) => GS.kontrast(o, g))) >= ziel;
  D.lesbar = (c, gruende, ziel, gegen) => {
    if (reicht(c, gruende, ziel)) return c;
    const [L, C, h] = D.zuOklch(c), dir = GS.lum(gegen) < 0.2 ? -1 : 1;
    for (let x = L; x > 0.02 && x < 0.98; x += dir * 0.01) { const o = D.oklch(x, C, h); if (reicht(o, gruende, ziel)) return o; }
    let t = 0, o = c; while (!reicht(o, gruende, ziel) && t < 1) { t += 0.02; o = GS.mix(c, gegen, t); } return o;
  };
  /* Farbsehschwäche (Machado 2009, volle Ausprägung), in linearem RGB */
  D.SIM = {
    deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881],
    protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
    tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.303900]
  };
  D.simuliere = (h, art) => { const m = D.SIM[art]; if (!m) return h; const c = GS.rgb(h).map(lin); return GS.hex([0, 1, 2].map((i) => enc(m[i * 3] * c[0] + m[i * 3 + 1] * c[1] + m[i * 3 + 2] * c[2]))); };

  /* ================================================================ Grundlagen */
  D.GRAU = {
    kuehl: { 25: '#F7F8FA', 50: '#F1F3F6', 100: '#E6EAF0', 150: '#EEF0F3', 200: '#DDE1E6', 300: '#C4C9D0', 400: '#A9AFB8', 500: '#7A818C', 600: '#5F6673', 700: '#4A505C', 900: '#16181D' },
    neutral: { 25: '#F8F8F8', 50: '#F2F2F2', 100: '#E8E8E8', 150: '#EFEFEF', 200: '#DCDCDC', 300: '#C6C6C6', 400: '#ABABAB', 500: '#7D7D7D', 600: '#626262', 700: '#4D4D4D', 900: '#171717' },
    warm: { 25: '#F9F8F6', 50: '#F3F1EE', 100: '#EAE6E0', 150: '#EFECE7', 200: '#DDD8D0', 300: '#C7C0B6', 400: '#ADA59A', 500: '#857D72', 600: '#6B645A', 700: '#534D45', 900: '#1C1A17' }
  };
  D.SIGNAL = { hell: { pos: '#2E8B57', neg: '#C0392B', warn: '#E0A21F' }, dunkel: { pos: '#5FCB8E', neg: '#EE7B6E', warn: '#E0B54E' } };
  D.SYSTEMSCHRIFTEN = ['Arial', 'Aptos', 'Calibri', 'Segoe UI', 'Helvetica', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Georgia', 'Cambria', 'Times New Roman'];
  D.MAX_FARBEN = 8;
  D.basis = () => GS.THEMES[GS.STANDARD];
  const schriftName = (s) => String((s && s.css) || '').split(',')[0].replace(/['"]/g, '').trim();
  D.schriftDef = (name) => {
    const serif = /georgia|times|cambria|garamond|serif/i.test(name);
    return { css: "'" + String(name).replace(/'/g, '') + "', " + (serif ? "Georgia, 'Times New Roman', serif" : 'Arial, sans-serif'), pdfErsatz: serif ? 'times' : 'helvetica', lh: 1.2, metrik: { asc: 0.905, desc: 0.212 },
      schnitte: [{ ab: 600, css: 700, office: name, officeFett: true }, { ab: 0, css: 400, office: name }] };
  };
  /* Schrift einer Edition finden, deren Office- oder CSS-Name passt */
  D.editionsSchrift = (name) => {
    const n = String(name || '').toLowerCase();
    return Object.keys(GS.EDITION.schriften).find((k) => { const s = GS.EDITION.schriften[k]; return schriftName(s).toLowerCase() === n || (s.schnitte || []).some((x) => String(x.office || '').toLowerCase() === n); }) || null;
  };
  D.schriftInstalliert = (name) => {
    try {
      const c = document.createElement('canvas').getContext('2d'), t = 'Wolkenkratzer 0123456789 iIl';
      return ['monospace', 'serif'].some((f) => { c.font = '20px ' + f; const a = c.measureText(t).width; c.font = "20px '" + name + "', " + f; return c.measureText(t).width !== a; });
    } catch (e) { return true; }
  };

  /* ================================================================ Rezept: die Eingaben des Editors */
  D.normRezept = (r) => {
    const b = D.basis(); r = Object.assign({}, r || {});
    const farben = (Array.isArray(r.farben) ? r.farben : []).map((x) => String(x).trim().toUpperCase()).filter(GS.isHex);
    return {
      name: String(r.name || ui('Eigenes Design')).slice(0, 60), dunkel: !!r.dunkel,
      farben: (farben.length ? farben : [b.c.primary.toUpperCase()]).slice(0, D.MAX_FARBEN),
      grau: D.GRAU[r.grau] ? r.grau : 'kuehl',
      schrift: r.schrift && (typeof r.schrift === 'string' ? GS.EDITION.schriften[r.schrift] : r.schrift.name) ? (typeof r.schrift === 'string' ? r.schrift : { name: String(r.schrift.name) }) : b.schrift,
      signal: Object.keys(r.signal || {}).reduce((o, k) => { if (GS.isHex(r.signal[k])) o[k] = String(r.signal[k]).toUpperCase(); return o; }, {}), hintergrund: GS.isHex(r.hintergrund) ? r.hintergrund.toUpperCase() : '', exakt: !!r.exakt
    };
  };
  /* Rezept aus einer vorhandenen Gestaltung (zum Anpassen eines Standarddesigns) */
  D.rezeptAus = (T) => {
    const f = [T.c.primary].concat(T.series || []).map((x) => String(x).toUpperCase()).filter((x, i, a) => GS.isHex(x) && a.indexOf(x) === i);
    const grau = T.c.text && D.de(T.c.panel2 || '#F1F3F6', D.GRAU.warm[50]) < D.de(T.c.panel2 || '#F1F3F6', D.GRAU.kuehl[50]) ? 'warm' : 'kuehl';
    return D.normRezept({ name: ui('{name} angepasst', { name: D.name(T) }), dunkel: !!T.dark, farben: f.slice(0, 6), grau, schrift: T.schriftDef ? { name: schriftName(T.schriftDef) } : T.schrift, hintergrund: T.dark ? T.c.bg : '', exakt: true });
  };

  /* ================================================================ Generator */
  /* fehlende Datenreihen: Kandidaten auf dem Farbkreis, gierig mit größtem Abstand zu den vorhandenen Farben */
  const ergaenze = (reihen, bg, dunkel, ziel) => {
    const kand = [];
    for (let h = 0; h < 360; h += 12) (dunkel ? [0.78, 0.7, 0.85] : [0.52, 0.6, 0.44]).forEach((L) => kand.push(D.oklch(L, dunkel ? 0.12 : 0.14, h)));
    const ok = kand.filter((k) => GS.kontrast(k, bg) >= 3.05 && D.chroma(k) > 25);
    while (reihen.length < ziel && ok.length) {
      let best = null, bv = -1;
      ok.forEach((k) => { const v = Math.min.apply(null, reihen.map((r) => D.de(k, r))); if (v > bv) { bv = v; best = k; } });
      reihen.push(best); ok.splice(ok.indexOf(best), 1);
    }
    return reihen;
  };
  D.erzeugen = (rz) => {
    rz = D.normRezept(rz);
    const b = D.basis(), dk = rz.dunkel, anp = [];
    const merke = (alt, neu, wofuer) => { if (alt === neu) return; const x = anp.find((a) => a.farbe === alt && a.neu === neu); if (x) { if (x.wofuer.indexOf(wofuer) < 0) x.wofuer.push(wofuer); } else anp.push({ farbe: alt, neu, wofuer: [wofuer] }); };
    const N = D.GRAU[rz.grau];
    let c, bg, text, gr, Dd;
    if (!dk) {
      bg = W; text = N[900]; gr = [W, N[50], N[100]];
    } else {
      bg = rz.hintergrund && GS.lum(rz.hintergrund) < 0.05 ? rz.hintergrund : GS.mix('#121417', rz.farben[0], 0.035); text = '#ECEEF1';
      const t = (x) => GS.mix(bg, text, x);
      Dd = { muted: t(0.74), subtle: t(0.6), line: t(0.13), lineStrong: t(0.4), panel: t(0.04), panel2: t(0.075), panel3: t(0.025), flaeche: t(0.11), compare: t(0.25), hinweis: GS.mix(bg, '#E0B54E', 0.28), offen: t(0.5) };
      gr = [bg, Dd.panel2, Dd.flaeche];
      Dd.muted = D.lesbar(Dd.muted, gr, 4.6, text); Dd.subtle = D.lesbar(Dd.subtle, gr, 4.6, text);
    }
    const gegen = dk ? text : N[900];
    const fix = (f, ziel, gruende, wofuer) => { if (rz.exakt) return f; const n = D.lesbar(f, gruende, ziel, gegen); merke(f, n, wofuer); return n; };
    const F = rz.farben;
    const P = fix(F[0], 4.6, gr, 'Titel und Text');
    const reihen = F.map((f) => fix(f, 3.05, [bg], 'Linien und Diagramme'));
    ergaenze(reihen, bg, dk, Math.max(6, reihen.length));
    if (reihen.length < 7) reihen.push(dk ? Dd.muted : N[600]);
    const Ak = F[1] ? reihen[1] : reihen[1] || P;
    const sig = Object.assign({}, D.SIGNAL[dk ? 'dunkel' : 'hell'], Object.keys(rz.signal).reduce((o, k) => { if (GS.isHex(rz.signal[k])) o[k] = rz.signal[k].toUpperCase(); return o; }, {}));
    const pos = sig.pos, neg = sig.neg, warn = sig.warn, info = reihen[2];
    /* Gegenpol der Abweichungsskala: Leitfarbe, außer sie liegt zu nah an Negativ (z. B. rote Marke) */
    const hn = D.zuOklch(neg)[2], fern = (x) => { const o = D.zuOklch(x), dh = Math.abs(((o[2] - hn) % 360 + 540) % 360 - 180); return D.de(x, neg) >= 30 && (dh >= 45 || o[1] < 0.04); };
    const gp = fern(P) ? P : (reihen.find((x) => fern(x) && D.chroma(x) > 20) || (dk ? '#7FB3FF' : '#1F4F9C'));
    const lesT = (x) => D.lesbar(x, gr, 4.6, gegen);
    let T;
    if (!dk) {
      const Pd = GS.mix(P, N[900], 0.3);
      c = { bg: W, text: N[900], muted: N[700], subtle: N[600], line: N[200], lineStrong: N[500], achse: N[500], panel: W, panel2: N[50], panel3: N[25], flaeche: N[100], primary: P, primaryDark: Pd, onPrimary: W,
        accent: Ak, accentText: lesT(Ak), accentSoft: GS.mix(P, W, 0.88), title: N[900], focus: P, compare: N[300], context: N[100], pos, neg, posText: lesT(pos), negText: lesT(neg), grenze: neg, hinweis: '#FCE9B2' };
      T = { dark: false, c, series: reihen,
        seq: [GS.mix(P, W, 0.93), GS.mix(P, W, 0.75), GS.mix(P, W, 0.5), GS.mix(P, W, 0.25), P, Pd],
        seq2: [N[25], GS.mix(Ak, W, 0.7), GS.mix(Ak, W, 0.4), Ak, c.accentText],
        div: [neg, GS.mix(neg, W, 0.55), N[50], GS.mix(gp, W, 0.5), gp],
        risk: [GS.mix(pos, W, 0.85), GS.mix(warn, W, 0.55), GS.mix(GS.mix(warn, neg, 0.5), W, 0.2), neg],
        status: { gut: pos, warnung: warn, kritisch: neg, offen: N[400], info },
        grau: { g100: N[50], g150: N[150], g200: N[100], g300: N[200], g400: N[300], g800: N[700], g1000: N[900] },
        themeXml: { dk1: N[900].slice(1), lt1: 'FFFFFF', dk2: P.slice(1), lt2: N[50].slice(1), acc: reihen.slice(0, 6).map((r) => r.slice(1)), hl: P.slice(1), fhl: info.slice(1) } };
    } else {
      const Pd = GS.mix(P, text, 0.45);
      c = { bg, text, muted: Dd.muted, subtle: Dd.subtle, line: Dd.line, lineStrong: Dd.lineStrong, achse: Dd.lineStrong, panel: Dd.panel, panel2: Dd.panel2, panel3: Dd.panel3, flaeche: Dd.flaeche, primary: P, primaryDark: Pd, onPrimary: bg,
        accent: Ak, accentText: lesT(P), accentSoft: GS.mix(P, bg, 0.82), title: text, focus: P, compare: Dd.compare, context: Dd.line, pos, neg, posText: lesT(pos), negText: lesT(neg), grenze: neg, hinweis: Dd.hinweis };
      T = { dark: true, c, series: reihen,
        seq: [Dd.panel2, GS.mix(P, bg, 0.82), GS.mix(P, bg, 0.6), GS.mix(P, bg, 0.35), P, Pd],
        seq2: [Dd.panel2, GS.mix(Ak, bg, 0.7), GS.mix(Ak, bg, 0.45), Ak, GS.mix(Ak, text, 0.5)],
        div: [neg, GS.mix(neg, bg, 0.55), Dd.panel2, GS.mix(gp, bg, 0.55), gp],
        risk: [GS.mix(pos, bg, 0.75), GS.mix(warn, bg, 0.6), GS.mix('#E07A3F', bg, 0.45), GS.mix(neg, bg, 0.2)],
        status: { gut: pos, warnung: warn, kritisch: neg, offen: Dd.offen, info },
        themeXml: { dk1: bg.slice(1), lt1: text.slice(1), dk2: P.slice(1), lt2: Dd.panel2.slice(1), acc: reihen.slice(0, 6).map((r) => r.slice(1)), hl: P.slice(1), fhl: info.slice(1) } };
    }
    T.name = T.kurz = rz.name; T.symbolsatz = b.symbolsatz; T.eigen = true;
    if (typeof rz.schrift === 'string') T.schrift = rz.schrift; else T.schriftDef = D.schriftDef(rz.schrift.name);
    return { theme: T, anpassungen: anp, rezept: rz };
  };

  /* ================================================================ Prüfung */
  D.pruefen = (t) => {
    const c = t.c, out = [], fehl = [];
    let minText = 99;
    ['text', 'muted', 'subtle', 'title', 'accentText', 'posText', 'negText', 'primary'].forEach((r) => ['bg', 'panel2', 'flaeche'].forEach((g) => { const k = GS.kontrast(c[r], c[g]); minText = Math.min(minText, k); if (k < 4.5) fehl.push([r, g, k]); }));
    const RN = { text: 'Text', muted: 'gedämpfter Text', subtle: 'Hilfstext', title: 'Titel', accentText: 'Akzenttext', posText: 'Positiv-Text', negText: 'Negativ-Text', primary: 'Leitfarbe' };
    if (!fehl.length) out.push({ art: 'ok', text: ui('Texte gut lesbar (mindestens {k} : 1, nötig 4,5 : 1)', { k: zahl(minText) }) });
    else {
      const rollen = fehl.map((x) => x[0]).filter((x, i, a) => a.indexOf(x) === i);
      out.push({ art: 'warnung', text: gross(ui('{rollen} zu schwach auf Hintergrund oder Flächen (bis {k} : 1, nötig 4,5 : 1)', { rollen: rollen.map((r) => klein(ui(RN[r]))).join(', '), k: zahl(Math.min.apply(null, fehl.map((x) => x[2]))) })), fix: 'exakt' });
    }
    const kp = GS.kontrast(c.onPrimary, c.primary);
    if (kp < 4.5) out.push({ art: 'warnung', text: ui('Schrift auf der Leitfarbe schwer lesbar ({k} : 1)', { k: zahl(kp) }), fix: 'exakt' });
    const s = t.series.slice(0, 6), schwach = [];
    s.forEach((r, i) => { const k = GS.kontrast(r, c.bg); if (k < 3) schwach.push({ i, r, k }); });
    if (schwach.length) schwach.forEach((x) => out.push({ art: 'warnung', text: ui('Reihe {i} ({f}) hebt sich zu wenig vom Hintergrund ab ({k} : 1, nötig 3 : 1)', { i: x.i + 1, f: x.r, k: zahl(x.k) }), fix: 'exakt', farbe: x.r }));
    else out.push({ art: 'ok', text: ui('Datenreihen heben sich klar vom Hintergrund ab') });
    const paare = [];
    s.forEach((r, i) => { for (let j = 0; j < i; j++) { const d = D.de(r, s[j]); if (d < 22) paare.push([j, i, d]); } });
    if (paare.length) paare.slice(0, 3).forEach((p) => out.push({ art: 'hinweis', text: ui('Reihe {a} und {b} sind schwer zu unterscheiden (Abstand {d}, empfohlen ab 22). Bei vielen Reihen besser eine Farbe ändern.', { a: p[0] + 1, b: p[1] + 1, d: Math.round(p[2]) }) }));
    else out.push({ art: 'ok', text: ui('Die ersten sechs Reihen sind gut unterscheidbar') });
    const cvd = [];
    [['deutan', 'Rot-Grün-Sehschwäche'], ['protan', 'Rot-Sehschwäche']].forEach(([art, name]) => {
      const v = s.slice(0, 4).map((x) => D.simuliere(x, art));
      for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) if (D.de(v[i], v[j]) < 10 && !cvd.some((x) => x[0] === j && x[1] === i)) cvd.push([j, i, name]);
    });
    if (cvd.length) cvd.slice(0, 2).forEach((p) => out.push({ art: 'hinweis', text: ui('Reihe {a} und {b} sind bei {s} kaum zu unterscheiden. Beschriftungen direkt an den Linien helfen.', { a: p[0] + 1, b: p[1] + 1, s: klein(ui(p[2])) }) }));
    else out.push({ art: 'ok', text: ui('Die ersten vier Reihen bleiben bei Rot-Grün-Sehschwäche unterscheidbar') });
    return out;
  };

  /* ================================================================ Import */
  D.nutzbar = (h) => { const l = GS.lum(h); return l < 0.88 && !(l < 0.004 && D.chroma(h) < 8); };
  const eindeutig = (liste) => liste.filter((x, i, a) => a.indexOf(x) === i);
  /* Farbcodes aus beliebigem Text: #RGB, #RRGGBB, rgb(), hsl(), „RGB 0/69/125“, „R 0 G 69 B 125“, „HEX 00457D“ */
  D.farbenAusText = (t) => {
    t = String(t || ''); const funde = [];
    const nimm = (re, fn) => { let m; re.lastIndex = 0; while ((m = re.exec(t))) { const h = fn(m); if (h) funde.push([m.index, h]); } };
    const rgb3 = (r, g, b) => ([r, g, b].every((v) => +v <= 255) ? GS.hex([+r, +g, +b]) : null);
    nimm(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi, (m) => GS.hex(GS.rgb('#' + m[1])));
    nimm(/\b(?:hex|html|web)\s*[:=]?\s*#?([0-9a-f]{6})\b/gi, (m) => '#' + m[1].toUpperCase());
    nimm(/rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})/gi, (m) => rgb3(m[1], m[2], m[3]));
    nimm(/\bRGB\s*[:=]?\s*(\d{1,3})\s*[\/,; ]\s*(\d{1,3})\s*[\/,; ]\s*(\d{1,3})\b/gi, (m) => rgb3(m[1], m[2], m[3]));
    nimm(/\bR\s*[:=]?\s*(\d{1,3})\s*[,;\/ ]?\s*G\s*[:=]?\s*(\d{1,3})\s*[,;\/ ]?\s*B\s*[:=]?\s*(\d{1,3})\b/g, (m) => rgb3(m[1], m[2], m[3]));
    nimm(/hsla?\(\s*(\d+(?:\.\d+)?)(?:deg)?\s*[, ]\s*(\d+(?:\.\d+)?)%\s*[, ]\s*(\d+(?:\.\d+)?)%/gi, (m) => {
      const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100, q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
      const k = (x) => { x = (x + 1) % 1; return 255 * (x < 1 / 6 ? p + (q - p) * 6 * x : x < 0.5 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p); };
      return GS.hex([k(h + 1 / 3), k(h), k(h - 1 / 3)]);
    });
    const alle = eindeutig(funde.sort((a, b) => a[0] - b[0]).map((x) => x[1]));
    return { farben: alle.filter(D.nutzbar), verworfen: alle.filter((x) => !D.nutzbar(x)) };
  };
  /* PowerPoint-Vorlage (.potx, .pptx, .thmx): Farbschema und Schriften des Masters */
  D.ausPptx = async (datei) => {
    if (!(await GS.Export.warte(() => window.JSZip, 15000))) throw new Error(ui('Die Bibliothek zum Lesen von Office-Dateien ist nicht verfügbar.'));
    const zip = await window.JSZip.loadAsync(datei);
    let pfad = null;
    try { const rel = zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels'); if (rel) { const m = /Target="\.\.\/theme\/(theme\d+\.xml)"/.exec(await rel.async('string')); if (m) pfad = 'ppt/theme/' + m[1]; } } catch (e) { /* weiter mit der Suche */ }
    if (!pfad || !zip.file(pfad)) pfad = Object.keys(zip.files).filter((n) => /^(ppt\/theme|theme\/theme)\/theme\d+\.xml$/.test(n)).sort()[0];
    if (!pfad) throw new Error(ui('In der Datei wurde kein Farbschema gefunden.'));
    const xml = new DOMParser().parseFromString(await zip.file(pfad).async('string'), 'application/xml');
    const el = (n, r) => (r || xml).getElementsByTagNameNS('*', n)[0];
    const schema = el('clrScheme');
    const farbe = (n) => { const e = schema && el(n, schema); if (!e) return null; const s = el('srgbClr', e), y = el('sysClr', e); const v = s ? s.getAttribute('val') : y ? y.getAttribute('lastClr') : null; return v && /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toUpperCase() : null; };
    const akz = [1, 2, 3, 4, 5, 6].map((i) => farbe('accent' + i)).filter(Boolean);
    const dk2 = farbe('dk2'), lt1 = farbe('lt1'), dk1 = farbe('dk1');
    let farben = eindeutig(akz.filter(D.nutzbar));
    if (dk2 && D.nutzbar(dk2) && D.chroma(dk2) > 15 && !farben.some((f) => D.de(f, dk2) < 10)) farben.push(dk2);
    const fs = el('fontScheme'), lat = (n) => { const e = fs && el(n, fs); const l = e && el('latin', e); const t = l && l.getAttribute('typeface'); return t && t[0] !== '+' ? t : null; };
    const schrift = lat('minorFont') || lat('majorFont');
    const nm = schema && schema.getAttribute('name');
    return { art: 'PowerPoint-Vorlage', farben, schrift, name: nm && !/^office/i.test(nm) ? nm : null, dunkel: !!(lt1 && dk1 && GS.lum(lt1) < GS.lum(dk1)) };
  };
  /* Logo oder Bild: auffällige Farben, nach Fläche und Sättigung gewichtet */
  D.ausBild = async (datei) => {
    const url = URL.createObjectURL(datei);
    try {
      const img = new Image();
      await new Promise((ok, f) => { img.onload = ok; img.onerror = () => f(new Error(ui('Das Bild ließ sich nicht lesen.'))); img.src = url; });
      const w0 = img.naturalWidth || 300, h0 = img.naturalHeight || 150, s = 120 / Math.max(w0, h0);
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w0 * s)); cv.height = Math.max(1, Math.round(h0 * s));
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, cv.width, cv.height);
      const px = cx.getImageData(0, 0, cv.width, cv.height).data, eimer = new Map(); let deckend = 0;
      for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] < 128) continue; deckend++;
        const k = (px[i] >> 4) + ',' + (px[i + 1] >> 4) + ',' + (px[i + 2] >> 4), e = eimer.get(k) || { n: 0, r: 0, g: 0, b: 0 };
        e.n++; e.r += px[i]; e.g += px[i + 1]; e.b += px[i + 2]; eimer.set(k, e);
      }
      const kand = Array.from(eimer.values()).map((e) => { const h = GS.hex([e.r / e.n, e.g / e.n, e.b / e.n]); return { h, n: e.n, c: D.chroma(h) }; })
        .filter((x) => D.nutzbar(x.h) && x.n >= Math.max(3, deckend * 0.012)).map((x) => Object.assign(x, { s: x.n * (x.c < 10 ? 0.15 : 0.4 + x.c / 50) })).sort((a, b) => b.s - a.s);
      const farben = [];
      kand.forEach((k) => { if (farben.length < 6 && farben.every((f) => D.de(f, k.h) >= 20)) farben.push(k.h); });
      if (!farben.length) throw new Error(ui('Im Bild wurden keine deutlichen Farben gefunden.'));
      return { art: 'Bild', farben };
    } finally { URL.revokeObjectURL(url); }
  };
  /* Designdatei (dieses Format), eine Gestaltung oder designs.json einer Edition */
  D.ausJson = (o) => {
    if (o && (o.format === 'vizfoo-design/1' || o.format === GS.FRUEHER + '-design/1') && o.rezept) return { art: 'Designdatei', rezept: o.rezept, name: o.name };
    const t = o && o.c && o.series ? o : o && Array.isArray(o.gestaltungen) && o.gestaltungen[0] && o.gestaltungen[0].c ? o.gestaltungen[0] : null;
    if (t) { const r = D.rezeptAus(t); r.name = t.name || r.name; return { art: 'Gestaltung', rezept: r, name: t.name }; }
    const f = D.farbenAusText(JSON.stringify(o));
    if (f.farben.length) return { art: 'JSON-Datei', farben: f.farben };
    throw new Error(ui('Die Datei enthält kein Design und keine Farbcodes.'));
  };
  D.ausDatei = async (datei) => {
    const n = String(datei.name || '').toLowerCase(), typ = datei.type || '';
    if (/\.(potx|pptx|ppsx|potm|pptm|thmx)$/.test(n)) return D.ausPptx(datei);
    if (/^image\//.test(typ) || /\.(png|jpe?g|gif|webp|svg|bmp)$/.test(n)) return D.ausBild(datei);
    if (datei.size > 5 * 1024 * 1024) throw new Error(ui('Die Datei ist zu groß für Farbcodes (höchstens 5 MB). Wählen Sie eine PowerPoint-Vorlage, ein Bild oder eine Designdatei.'));
    const text = await datei.text();
    if (/\.json$/.test(n) || /^\s*[{[]/.test(text)) { let o; try { o = JSON.parse(text); } catch (e) { if (/\.json$/.test(n)) throw new Error(ui('Die JSON-Datei ist nicht lesbar: {f}', { f: e.message })); } if (o !== undefined) return D.ausJson(o); }
    const f = D.farbenAusText(text);
    if (!f.farben.length) throw new Error(ui('In der Datei wurden keine Farbcodes gefunden.'));
    return { art: 'Textdatei', farben: f.farben };
  };
  D.DATEITYPEN = '.potx,.pptx,.thmx,.json,.png,.jpg,.jpeg,.svg,.webp,.gif,.txt,.css,.scss,.gpl,image/*';

  /* ================================================================ Ablage: Projekt und „Meine Designs“ im Browser */
  D.KEY = GS.FORMAT + '.designs';
  D.bibliothek = () => { try { const l = JSON.parse(localStorage.getItem(D.KEY) || (GS.FORMAT === 'vizfoo' && localStorage.getItem(GS.FRUEHER + '.designs')) || '[]'); return Array.isArray(l) ? l.filter((d) => d && d.id && d.theme && d.theme.c) : []; } catch (e) { return []; } };
  const bibSchreiben = (l) => { try { localStorage.setItem(D.KEY, JSON.stringify(l)); return true; } catch (e) { return false; } };
  D.merken = (d) => { const l = D.bibliothek().filter((x) => x.id !== d.id); l.unshift(GS.clone(d)); return bibSchreiben(l.slice(0, 60)); };
  D.vergessen = (id) => bibSchreiben(D.bibliothek().filter((x) => x.id !== id));
  D.projekt = () => (A.p && A.p.meta && Array.isArray(A.p.meta.designs) ? A.p.meta.designs : []);
  D.alle = () => { const p = D.projekt(); return p.concat(D.bibliothek().filter((b) => !p.some((x) => x.id === b.id))); };
  D.finde = (id) => D.alle().find((d) => d.id === id) || null;
  D._vorschau = null;
  GS.designQuelle = () => (D._vorschau ? [D._vorschau] : []).concat(D.projekt());

  /* Design anwenden: ins Projekt übernehmen (falls aus „Meine Designs“) und für das Projekt setzen */
  /* innerhalb eines A.commit: Design ins Projekt holen und setzen */
  D.insProjekt = (id) => {
    if (!GS.THEMES[id]) { const d = D.finde(id); if (!d) return; if (!A.p.meta.designs.some((x) => x.id === id)) A.p.meta.designs.push(GS.clone(d)); }
    A.p.meta.gestaltung = id;
  };
  D.waehlen = (id) => { if (GS.THEMES[id] || D.finde(id)) A.commit(() => D.insProjekt(id), { was: 'alles' }); };
  D.loeschen = (id) => {
    const d = D.finde(id); if (!d) return;
    const imProjekt = D.projekt().some((x) => x.id === id), aktiv = A.p.meta.gestaltung === id;
    A.dialog({ titel: ui('Design „{n}“ löschen?', { n: d.name }), schmal: true,
      inhalt: '<p>' + esc(ui(imProjekt ? 'Das Design wird aus „Meine Designs“ und aus diesem Projekt entfernt.' : 'Das Design wird aus „Meine Designs“ entfernt.')) + (aktiv ? ' ' + esc(ui('Die Grafiken erhalten wieder das Standarddesign „{s}“.', { s: D.name(GS.THEMES[GS.STANDARD]) })) : '') + '</p>',
      knoepfe: [[ui('Abbrechen'), null], [ui('Löschen'), () => {
        if (imProjekt) A.commit(() => { A.p.meta.designs = A.p.meta.designs.filter((x) => x.id !== id); if (A.p.meta.gestaltung === id) A.p.meta.gestaltung = GS.STANDARD; }, { was: 'alles' });
        D.vergessen(id); A.topRendern();
        A.toast(ui('Design „{n}“ gelöscht', { n: d.name }), ui('Rückgängig'), () => { if (imProjekt) A.undo(); D.merken(d); A.topRendern(); });
      }, true]] });
  };
  D.exportieren = (d) => {
    const o = { format: 'vizfoo-design/1', name: d.name, edition: GS.EDITION.id || '', erstellt: new Date().toISOString().slice(0, 10), rezept: d.rezept, theme: d.theme };
    A.download(new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' }), (GS.Export && GS.Export.dname ? GS.Export.dname : GS.dateiname)(d.name, '.vizfoo-design.json'));
    A.toast(ui('Designdatei gespeichert'));
  };

  /* ================================================================ Darstellung: Farbstreifen, Knopf, Auswahlmenü */
  D.streifen = (T, n) => '<span class="d-streifen" aria-hidden="true">' + (T.series || []).slice(0, n || 4).map((f) => '<i style="background:' + esc(f) + '"></i>').join('') + '</span>';
  D.knopf = () => {
    const T = A.T();
    return '<button class="btn flach design-knopf" data-act="design-menu" aria-haspopup="menu" title="' + esc(ui('Design der Grafiken wählen oder eigenes Design erstellen')) + '">' + D.streifen(T) + '<span class="bt">' + esc(D.name(T, true)) + '</span>' + I('chevron-small-bottom') + '</button>';
  };
  D.optionen = (akt) => Object.keys(GS.THEMES).map((k) => '<option value="' + k + '"' + (akt === k ? ' selected' : '') + '>' + esc(D.name(GS.THEMES[k])) + '</option>').join('') +
    (D.alle().length ? '<optgroup label="' + esc(ui('Eigene Designs')) + '">' + D.alle().map((d) => '<option value="' + esc(d.id) + '"' + (akt === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('') + '</optgroup>' : '');
  D.menu = (anker) => {
    $$('.menu').forEach((m) => m.remove());
    const m = document.createElement('div'); m.className = 'menu design-menu'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', ui('Design'));
    const akt = A.p.meta.gestaltung, eig = D.alle();
    /* „dunkel“ nur zeigen, wenn der Name es nicht schon sagt (etwa „Petrol dunkel“) */
    const zeile = (id, T, eigen, nm = eigen ? T.name : D.name(T), dk = ui('dunkel')) => '<div class="dm-zeile' + (id === akt ? ' an' : '') + '"><button role="menuitemradio" aria-checked="' + (id === akt) + '" data-dm="waehlen" data-id="' + esc(id) + '">' +
      '<span class="haken">' + (id === akt ? I('confirm') : '') + '</span>' + D.streifen(T, 6) + '<span class="dm-name">' + esc(nm) + (T.dark && String(nm).toLowerCase().indexOf(dk.toLowerCase()) < 0 ? '<small>' + esc(dk) + '</small>' : '') + '</span></button>' +
      (eigen ? '<button class="dm-ed" data-dm="bearbeiten" data-id="' + esc(id) + '" title="' + esc(ui('„{n}“ bearbeiten', { n: T.name })) + '" aria-label="' + esc(ui('„{n}“ bearbeiten', { n: T.name })) + '">' + I('pen') + '</button>' : '') + '</div>';
    m.innerHTML = '<div class="mk">' + esc(ui('Standarddesigns')) + '</div>' + Object.keys(GS.THEMES).map((k) => zeile(k, GS.THEMES[k], false)).join('') +
      '<div class="mk">' + esc(ui('Eigene Designs')) + '</div>' + (eig.length ? eig.map((d) => zeile(d.id, d.theme && Object.assign({}, d.theme, { name: d.name }), true)).join('') : '<p class="dm-leer">' + esc(ui('Noch keine. Übernehmen Sie Ihre Markenfarben, eine PowerPoint-Vorlage oder Farben aus einem Logo.')) + '</p>') +
      '<hr><button role="menuitem" data-dm="neu"><span class="haken">' + I('plus') + '</span><span><span>' + esc(ui('Eigenes Design erstellen …')) + '</span><small>' + esc(ui('aus Farbcodes, PowerPoint-Vorlage oder Logo')) + '</small></span></button>' +
      '<button role="menuitem" data-dm="anpassen"><span class="haken">' + I('pen') + '</span><span><span>' + esc(ui(GS.THEMES[akt] ? 'Aktuelles Design als Vorlage nutzen …' : 'Aktuelles Design bearbeiten …')) + '</span></span></button>' +
      '<button role="menuitem" data-dm="sperre"><span class="haken">' + I('pen') + '</span><span><span>' + esc(ui('Freizuhaltende Flächen …')) + '</span><small>' + esc(ui('für Logo, Fußzeile oder Ränder einer Vorlage')) + '</small></span></button>' +
      '<button role="menuitem" data-dm="import"><span class="haken">' + I('upload') + '</span><span><span>' + esc(ui('Design importieren …')) + '</span><small>' + esc(ui('Designdatei, .potx, Bild oder Text mit Farbcodes')) + '</small></span></button>';
    document.body.appendChild(m);
    const r = anker.getBoundingClientRect(), mr = m.getBoundingClientRect();
    m.style.top = Math.max(8, Math.min(window.innerHeight - mr.height - 8, r.bottom + 6)) + 'px'; m.style.left = Math.max(8, Math.min(window.innerWidth - mr.width - 8, r.left)) + 'px';
    const zu = () => { m.remove(); document.removeEventListener('pointerdown', aussen, true); };
    const aussen = (ev) => { if (!m.contains(ev.target) && !anker.contains(ev.target)) zu(); };
    setTimeout(() => document.addEventListener('pointerdown', aussen, true), 0);
    m.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-dm]'); if (!b) return;
      const id = b.getAttribute('data-id'), was = b.getAttribute('data-dm'); zu();
      if (was === 'waehlen') { D.waehlen(id); const T = GS.theme(id), dd = D.finde(id); A.toast(ui('Design „{n}“', { n: dd ? dd.name : D.name(T) })); }
      else if (was === 'bearbeiten') D.oeffnen({ id });
      else if (was === 'neu') D.oeffnen({});
      else if (was === 'anpassen') D.oeffnen(GS.THEMES[akt] ? { rezept: D.rezeptAus(GS.THEMES[akt]) } : { id: akt });
      else if (was === 'sperre') A.sperreDesignDialog();
      else if (was === 'import') D.dateiWaehlen((datei) => D.oeffnen({ datei }));
    });
    const knoepfe = () => $$('button', m);
    m.addEventListener('keydown', (ev) => {
      const l = knoepfe(), i = l.indexOf(document.activeElement);
      if (ev.key === 'Escape') { ev.preventDefault(); zu(); anker.focus(); }
      else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); const n = (i + (ev.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l[n].focus(); }
      else if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); l[ev.key === 'Home' ? 0 : l.length - 1].focus(); }
    });
    const f = $('[aria-checked="true"]', m) || $('button', m); if (f) f.focus();
  };
  D.dateiWaehlen = (fn, accept) => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept || D.DATEITYPEN; inp.onchange = () => { if (inp.files[0]) fn(inp.files[0]); }; inp.click(); };

  /* ================================================================ Editor */
  D.VORSCHAU = ['saeulen', 'linie', 'risikomatrix', 'kpi', 'anteil', 'prinzip'];
  const ROLLEN = ['Leitfarbe', 'Akzent'];
  D.oeffnen = (o) => {
    o = o || {};
    const alt = o.id ? D.finde(o.id) : null;
    const Z = {
      id: alt ? alt.id : GS.uid('d'), neu: !alt,
      rz: D.normRezept(alt ? alt.rezept : o.rezept || { name: ui('Eigenes Design'), farben: [D.basis().c.primary, D.basis().series[1]] }),
      sim: 'normal', meldung: null, vorher: null, ergebnis: null, token: 0
    };
    const box = document.createElement('div'); box.className = 'de';
    const d = A.dialog({ titel: alt ? ui('Design „{n}“ bearbeiten', { n: alt.name }) : ui('Eigenes Design'), inhalt: box, breit: true, knoepfe: [], zu: () => { D._vorschau = null; } });
    d.classList.add('de-dlg');
    const fuss = $('.dlg-fuss', d);

    /* ---- Gerüst */
    box.innerHTML =
      '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + Object.keys(D.SIM).map((k) => '<filter id="de-f-' + k + '"><feColorMatrix type="matrix" values="' + D.SIM[k].slice(0, 3).join(' ') + ' 0 0 ' + D.SIM[k].slice(3, 6).join(' ') + ' 0 0 ' + D.SIM[k].slice(6, 9).join(' ') + ' 0 0 0 0 0 1 0"/></filter>').join('') + '</defs></svg>' +
      '<div class="de-import" role="group" aria-label="' + esc(ui('Farben übernehmen')) + '"><span class="de-import-t">' + esc(ui('Übernehmen aus')) + '</span>' +
        '<button class="btn klein" data-de="imp-pptx">' + I('file-ppt') + esc(ui('PowerPoint-Vorlage')) + '</button>' +
        '<button class="btn klein" data-de="imp-bild">' + I('image') + esc(ui('Logo oder Bild')) + '</button>' +
        '<button class="btn klein" data-de="imp-text" aria-expanded="false">' + I('code') + esc(ui('Farbcodes einfügen')) + '</button>' +
        '<button class="btn klein" data-de="imp-datei">' + I('upload') + esc(ui('Designdatei')) + '</button>' +
        '<span class="de-zieh">' + esc(ui('oder Datei hierher ziehen')) + '</span></div>' +
      '<div class="de-text" hidden><label for="de-ta">' + esc(ui('Farbcodes aus Styleguide, Website oder E-Mail einfügen')) + '</label><textarea id="de-ta" rows="3" placeholder="' + esc(ui('z. B. #00457D, #F39200, rgb(0, 145, 110) oder RGB 0/69/125')) + '"></textarea>' +
        '<div class="de-text-fuss"><span class="de-text-info" aria-live="polite"></span><button class="btn klein flach" data-de="text-zu">' + esc(ui('Abbrechen')) + '</button><button class="btn klein primaer" data-de="text-ok" disabled>' + esc(ui('Übernehmen')) + '</button></div></div>' +
      '<div class="de-meldung" role="status" aria-live="polite"></div>' +
      '<div class="de-spalten"><div class="de-form"></div><div class="de-rechts"><div class="de-vk"><h3>' + esc(ui('Vorschau')) + '</h3><label class="sr" for="de-sim">' + esc(ui('Sehweise')) + '</label><select id="de-sim" class="sel">' +
        [['normal', 'Normalsicht'], ['deutan', 'Rot-Grün-Sehschwäche'], ['protan', 'Rot-Sehschwäche'], ['tritan', 'Blau-Gelb-Sehschwäche'], ['grau', 'Graustufen']].map((x) => '<option value="' + x[0] + '">' + esc(ui(x[1])) + '</option>').join('') + '</select></div>' +
        '<div class="de-sim"><div class="de-bilder"></div><div class="de-paletten"></div></div><h3 class="de-h">' + esc(ui('Prüfung')) + '</h3><ul class="de-pruefung"></ul></div></div>' +
      '<div class="de-drop" aria-hidden="true"><div>' + I('upload') + '<b>' + esc(ui('Datei loslassen')) + '</b><span>' + esc(ui('PowerPoint-Vorlage, Bild, Designdatei oder Text mit Farbcodes')) + '</span></div></div>';
    const form = $('.de-form', box);

    /* ---- Formular */
    const farbZeile = (f, i, n) => '<li class="de-farbe" data-i="' + i + '"><span class="de-muster" style="background:' + f + '"><input type="color" value="' + f.toLowerCase() + '" data-de-farbe="' + i + '" aria-label="' + esc(ui('Farbe {n} wählen', { n: i + 1 })) + '"></span>' +
      '<input class="ein de-hex" value="' + f + '" data-de-hex="' + i + '" aria-label="' + esc(ui('Farbcode {n}', { n: i + 1 })) + '" spellcheck="false" maxlength="7">' +
      '<span class="de-rolle">' + esc(ROLLEN[i] ? ui(ROLLEN[i]) : ui('Farbe {n}', { n: i + 1 })) + '</span>' +
      '<button class="btn flach nur-ic klein" data-de="hoch" data-i="' + i + '" title="' + esc(ui('Nach vorn')) + '" aria-label="' + esc(ui('Farbe {n} nach vorn', { n: i + 1 })) + '"' + (i ? '' : ' disabled') + '>' + I('chevron-small-top') + '</button>' +
      '<button class="btn flach nur-ic klein" data-de="weg" data-i="' + i + '" title="' + esc(ui('Entfernen')) + '" aria-label="' + esc(ui('Farbe {n} entfernen', { n: i + 1 })) + '"' + (n > 1 ? '' : ' disabled') + '>' + I('close') + '</button></li>';
    /* Segmente: name ist Kennung (data-de-seg) und wird nur für die Ansage übersetzt */
    const seg = (name, wert, liste) => '<div class="de-seg" role="radiogroup" aria-label="' + esc(ui(name)) + '">' + liste.map((x) => '<button role="radio" aria-checked="' + (wert === x[0]) + '" data-de-seg="' + name + '" data-v="' + x[0] + '">' + esc(ui(x[1])) + '</button>').join('') + '</div>';
    const schriftWahl = () => {
      const rz = Z.rz, akt = typeof rz.schrift === 'string' ? 'e:' + rz.schrift : 's:' + rz.schrift.name;
      const ed = Object.keys(GS.EDITION.schriften).map((k) => ['e:' + k, schriftName(GS.EDITION.schriften[k])]);
      const sys = D.SYSTEMSCHRIFTEN.filter((n) => !ed.some((e) => e[1].toLowerCase() === n.toLowerCase())).map((n) => ['s:' + n, n]);
      if (akt.startsWith('s:') && !sys.some((x) => x[0] === akt)) sys.unshift([akt, rz.schrift.name]);
      return '<select id="de-schrift" class="sel"><optgroup label="' + esc(ui('Eingebettet, auch im PDF')) + '">' + ed.map((x) => '<option value="' + esc(x[0]) + '"' + (x[0] === akt ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</optgroup>' +
        '<optgroup label="' + esc(ui('Auf dem Gerät installiert')) + '">' + sys.map((x) => '<option value="' + esc(x[0]) + '"' + (x[0] === akt ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</optgroup><option value="andere">' + esc(ui('Andere Schrift …')) + '</option></select>';
    };
    const schriftHinweis = () => {
      const s = Z.rz.schrift; if (typeof s === 'string') return esc(ui('Wird in PDF und Dateien eingebettet.'));
      return (D.schriftInstalliert(s.name) ? '' : esc(ui('Auf diesem Gerät nicht installiert, die Vorschau zeigt eine Ersatzschrift.')) + ' ') + esc(ui('PowerPoint nutzt „{s}“, im PDF steht ersatzweise {e}.', { s: s.name, e: D.schriftDef(s.name).pdfErsatz === 'times' ? 'Times' : 'Helvetica' }));
    };
    const signalFeld = (k, name) => { const v = Z.rz.signal[k], std = D.SIGNAL[Z.rz.dunkel ? 'dunkel' : 'hell'][k], f = v || std;
      return '<div class="de-sig"><span class="de-muster klein" style="background:' + f + '"><input type="color" value="' + f.toLowerCase() + '" data-de-sig="' + k + '" aria-label="' + esc(ui('{n} wählen', { n: ui(name) })) + '"></span><span>' + esc(ui(name)) + '</span>' + (v ? '<button class="btn flach klein" data-de="sig-std" data-k="' + k + '">' + esc(ui('Standard')) + '</button>' : '<small>' + esc(ui('Standard')) + '</small>') + '</div>'; };
    const formRendern = () => {
      const rz = Z.rz, offen = $('details.de-fein', form) && $('details.de-fein', form).open;
      form.innerHTML =
        '<div class="feld"><label for="de-name">' + esc(ui('Name')) + '</label><input type="text" id="de-name" value="' + esc(rz.name) + '" maxlength="60"></div>' +
        '<div class="feld"><span class="lbl">' + esc(ui('Markenfarben')) + '</span><p class="hilfe de-hilfe">' + esc(ui('Die erste Farbe ist die Leitfarbe für Titel und Hervorhebungen, die zweite der Akzent. In dieser Reihenfolge färben die Farben auch Säulen, Linien und Anteile. Fehlende Reihen ergänzt {p} passend.', { p: GS.imSatz() })) + '</p>' +
          '<ol class="de-farben">' + rz.farben.map((f, i) => farbZeile(f, i, rz.farben.length)).join('') + '</ol>' +
          (rz.farben.length < D.MAX_FARBEN ? '<button class="btn klein flach" data-de="plus">' + I('plus') + esc(ui('Farbe hinzufügen')) + '</button>' : '<p class="hilfe">' + esc(ui('Höchstens {n} Farben.', { n: D.MAX_FARBEN })) + '</p>') + '</div>' +
        '<div class="zwei"><div class="feld"><span class="lbl">' + esc(ui('Hintergrund')) + '</span>' + seg('Hintergrund', rz.dunkel ? 'dunkel' : 'hell', [['hell', 'Hell'], ['dunkel', 'Dunkel']]) + '</div>' +
          '<div class="feld"><span class="lbl">' + esc(ui('Grautöne')) + '</span>' + seg('Grautöne', rz.grau, [['kuehl', 'Kühl'], ['neutral', 'Neutral'], ['warm', 'Warm']]) + '</div></div>' +
        '<div class="feld"><label for="de-schrift">' + esc(ui('Schrift')) + '</label>' + schriftWahl() +
          (Z.andere ? '<div class="de-andere"><label class="sr" for="de-schrift-n">' + esc(ui('Name der Schrift')) + '</label><input type="text" id="de-schrift-n" class="ein" placeholder="' + esc(ui('Name wie in PowerPoint, z. B. Source Sans Pro')) + '"><button class="btn klein flach" data-de="schrift-zu">' + esc(ui('Abbrechen')) + '</button><button class="btn klein primaer" data-de="schrift-ok">' + esc(ui('Übernehmen')) + '</button></div>' : '<div class="hilfe de-schrift-h">' + schriftHinweis() + '</div>') + '</div>' +
        '<details class="de-fein"' + (offen ? ' open' : '') + '><summary>' + esc(ui('Feinschliff')) + '</summary>' +
          '<div class="feld"><span class="lbl">' + esc(ui('Signalfarben für Status und Ampel')) + '</span><div class="de-sigs">' + signalFeld('pos', 'Positiv') + signalFeld('warn', 'Warnung') + signalFeld('neg', 'Negativ') + '</div></div>' +
          (rz.dunkel ? '<div class="feld"><label for="de-bg">' + esc(ui('Hintergrundfarbe')) + '</label><div class="de-farbe einzeln"><span class="de-muster" style="background:' + (rz.hintergrund || Z.ergebnis.theme.c.bg) + '"><input type="color" id="de-bg" value="' + (rz.hintergrund || Z.ergebnis.theme.c.bg).toLowerCase() + '" aria-label="' + esc(ui('Hintergrundfarbe wählen')) + '"></span>' + (rz.hintergrund ? '<button class="btn flach klein" data-de="bg-std">' + esc(ui('Automatisch')) + '</button>' : '<small>' + esc(ui('automatisch aus der Leitfarbe')) + '</small>') + '</div></div>' : '') +
          '<div class="feld zeile"><input type="checkbox" class="schalter" id="de-exakt"' + (rz.exakt ? ' checked' : '') + '><label for="de-exakt">' + esc(ui('Markenfarben exakt verwenden, auch wenn Texte oder Linien dadurch schwer lesbar werden')) + '</label></div>' +
        '</details>';
    };

    /* ---- Vorschau, Paletten, Prüfung */
    const palette = (name, l) => '<div class="de-pal"><span>' + esc(ui(name)) + '</span><div>' + l.map((f) => '<i style="background:' + f + '" title="' + f + '"></i>').join('') + '</div></div>';
    const vorschauRendern = async () => {
      const t = ++Z.token, T0 = Z.ergebnis.theme;
      D._vorschau = { id: '__vorschau', name: Z.rz.name, theme: T0 };
      const T = GS.theme('__vorschau');
      GS._mcache.clear();
      const akt = A.g(), mods = D.VORSCHAU.filter((k) => GS.MODULE[k] && (!akt || akt.modul !== k)).slice(0, 3);
      const gs = (akt ? [akt] : []).concat(mods.map((k) => GS.neueGrafik(k)));
      const bilder = $('.de-bilder', box);
      if (bilder.children.length !== gs.length) bilder.innerHTML = gs.map((g, i) => '<figure class="de-bild' + (i === 0 && akt ? ' gross' : '') + '"><div class="vorschau"></div><figcaption>' + esc(i === 0 && akt ? ui('Aktuelle Grafik') : GS.tm(g.modul, GS.MODULE[g.modul].name)) + '</figcaption></figure>').join('');
      for (let i = 0; i < gs.length; i++) {
        try {
          const sz = await GS.resolve(gs[i], { theme: '__vorschau', projekt: A.p }); if (t !== Z.token) return;
          $$('.de-bild .vorschau', box)[i].innerHTML = GS.SVG.string(GS.endFrame(sz), T, { w: '100%', h: '100%' });
        } catch (e) { console.warn(e); }
      }
    };
    const pruefungRendern = () => {
      const T = Z.ergebnis.theme;
      $('.de-paletten', box).innerHTML = palette('Datenreihen', T.series) + palette('Abstufung', T.seq) + palette('Abweichung', T.div) + palette('Ampel', [T.status.gut, T.status.warnung, T.status.kritisch, T.status.offen]);
      const anp = Z.ergebnis.anpassungen.map((a) => '<li class="hinweis"><span class="de-ic">' + I('info-circle') + '</span><span><span class="de-swap"><i style="background:' + a.farbe + '"></i>' + a.farbe + ' → <i style="background:' + a.neu + '"></i>' + a.neu + '</span> ' +
        esc(ui(Z.rz.dunkel ? 'für {w} etwas aufgehellt, damit sie sich vom Hintergrund abhebt. Der Farbton bleibt erhalten.' : 'für {w} etwas abgedunkelt, damit sie sich vom Hintergrund abhebt. Der Farbton bleibt erhalten.', { w: und(a.wofuer.map((x) => ui(x))) })) + ' <button class="btn flach klein" data-de="exakt-an">' + esc(ui('Original verwenden')) + '</button></span></li>').join('');
      const pruef = D.pruefen(T);
      const pr = pruef.map((p) => '<li class="' + p.art + '"><span class="de-ic">' + I(p.art === 'ok' ? 'confirm-circle' : p.art === 'warnung' ? 'warning' : 'exclamation-circle') + '</span><span>' + esc(p.text) +
        (p.fix === 'exakt' && Z.rz.exakt ? ' <button class="btn flach klein" data-de="exakt-aus">' + esc(ui('Automatisch anpassen')) + '</button>' : '') + '</span></li>').join('');
      $('.de-pruefung', box).innerHTML = anp + pr;
      const w = pruef.filter((p) => p.art === 'warnung').length;
      $('.links-t', fuss).innerHTML = w ? '<span class="de-warn">' + I('warning') + esc(GS.tn(w, '1 Warnung zur Lesbarkeit', '{n} Warnungen zur Lesbarkeit')) + '</span>' : esc(ui('Wird im Projekt gespeichert und unter „Meine Designs“ für neue Projekte gemerkt.'));
    };
    let tm = null;
    const aktualisieren = (sofort) => {
      Z.ergebnis = D.erzeugen(Z.rz);
      pruefungRendern();
      $$('.de-farbe[data-i]', box).forEach((li) => { const i = +li.getAttribute('data-i'), f = Z.rz.farben[i]; if (f) $('.de-muster', li).style.background = f; });
      clearTimeout(tm); tm = setTimeout(vorschauRendern, sofort ? 0 : 160);
    };
    const neu = () => { Z.ergebnis = D.erzeugen(Z.rz); formRendern(); aktualisieren(true); };

    /* ---- Fuß */
    const fussRendern = () => {
      fuss.innerHTML = '<span class="links-t"></span>';
      const k = (html, fn, art) => { const b = document.createElement('button'); b.className = 'btn' + (art ? ' ' + art : ''); b.innerHTML = html; b.onclick = fn; fuss.appendChild(b); return b; };
      if (!Z.neu) k(I('trash') + esc(ui('Löschen')), () => { d.zu(); D.loeschen(Z.id); }, 'flach gefahr');
      k(I('download') + esc(ui('Als Datei')), () => D.exportieren(paket()), 'flach').title = ui('Design als Datei speichern, um es weiterzugeben');
      k(esc(ui('Abbrechen')), () => d.zu());
      k(esc(ui(Z.neu ? 'Design anwenden' : 'Änderungen anwenden')), anwenden, 'primaer');
    };
    const paket = () => { const e = D.erzeugen(Z.rz); return { id: Z.id, name: e.rezept.name, rezept: e.rezept, theme: e.theme, geaendert: new Date().toISOString().slice(0, 10) }; };
    const anwenden = () => {
      const p = paket();
      A.commit(() => { const l = A.p.meta.designs, i = l.findIndex((x) => x.id === p.id); if (i >= 0) l[i] = p; else l.push(p); A.p.meta.gestaltung = p.id; }, { was: 'alles' });
      const gemerkt = D.merken(p);
      d.zu();
      A.toast(ui(gemerkt ? 'Design „{n}“ angewendet' : 'Design „{n}“ angewendet (nur im Projekt, der Browser erlaubt kein Speichern)', { n: p.name }), ui('Rückgängig'), () => A.undo());
    };

    /* ---- Import */
    const meldung = (html, art) => { const m = $('.de-meldung', box); m.className = 'de-meldung' + (art ? ' ' + art : ''); m.innerHTML = html || ''; };
    const uebernehmen = (erg, quelle) => {
      Z.vorher = GS.clone(Z.rz);
      let teile = [];
      if (erg.rezept) { Z.rz = D.normRezept(Object.assign({}, erg.rezept, { name: erg.name || erg.rezept.name })); teile.push(ui('das Design „{n}“', { n: Z.rz.name })); }
      else {
        if (erg.farben && erg.farben.length) { Z.rz.farben = erg.farben.slice(0, D.MAX_FARBEN); teile.push(GS.tn(erg.farben.length, '1 Farbe', '{n} Farben')); }
        if (erg.schrift) { const k = D.editionsSchrift(erg.schrift); Z.rz.schrift = k || { name: erg.schrift }; teile.push(ui('die Schrift {s}', { s: erg.schrift })); }
        if (erg.name && (Z.neu && D.standardName(Z.rz.name))) Z.rz.name = String(erg.name).slice(0, 60);
        else if (quelle && Z.neu && D.standardName(Z.rz.name)) Z.rz.name = quelle.replace(/\.[^.]+$/, '').slice(0, 60);
        if (erg.dunkel != null && erg.dunkel !== Z.rz.dunkel && erg.art === 'PowerPoint-Vorlage') Z.rz.dunkel = erg.dunkel;
      }
      neu();
      meldung('<span class="de-ic">' + I('confirm-circle') + '</span><span>' + esc(quelle ? ui('Aus „{q}“ übernommen: {teile}. Prüfen Sie Reihenfolge und Vorschau.', { q: quelle, teile: und(teile) }) : ui('Aus dem Text übernommen: {teile}. Prüfen Sie Reihenfolge und Vorschau.', { teile: und(teile) })) + ' <button class="btn flach klein" data-de="imp-zurueck">' + esc(ui('Rückgängig')) + '</button></span>', 'ok');
    };
    const datei = async (f) => {
      meldung('<span>' + esc(ui('„{f}“ wird gelesen …', { f: f.name })) + '</span>');
      try { uebernehmen(await D.ausDatei(f), f.name); }
      catch (e) { meldung('<span class="de-ic">' + I('warning') + '</span><span>' + esc(e.message || String(e)) + '</span>', 'warn'); }
    };
    const textInfo = () => {
      const r = D.farbenAusText($('#de-ta', box).value), n = r.farben.length;
      $('.de-text-info', box).innerHTML = n ? esc(GS.tn(n, '1 Farbe erkannt', '{n} Farben erkannt')) + ' <span class="de-chips">' + r.farben.slice(0, D.MAX_FARBEN).map((f) => '<i style="background:' + f + '" title="' + f + '"></i>').join('') + '</span>' + (r.verworfen.length ? ' <small>' + esc(ui('{n} × Weiß oder Schwarz übergangen', { n: r.verworfen.length })) + '</small>' : '') : ($('#de-ta', box).value.trim() ? esc(ui('Noch keine Farbcodes erkannt')) : '');
      $('[data-de="text-ok"]', box).disabled = !n;
      return r;
    };

    /* ---- Ereignisse */
    box.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-de], [data-de-seg]'); if (!b) return;
      const rz = Z.rz, i = +b.getAttribute('data-i');
      if (b.hasAttribute('data-de-seg')) { const n = b.getAttribute('data-de-seg'), v = b.getAttribute('data-v'); if (n === 'Hintergrund') { rz.dunkel = v === 'dunkel'; rz.signal = {}; } else rz.grau = v; neu(); const f = $('[data-de-seg="' + n + '"][data-v="' + v + '"]', form); if (f) f.focus(); return; }
      switch (b.getAttribute('data-de')) {
        case 'plus': { const r = D.erzeugen(rz).theme.series; rz.farben.push((r[rz.farben.length] || D.basis().series[rz.farben.length % 6]).toUpperCase()); neu(); const x = $$('.de-hex', form).pop(); if (x) x.focus(); return; }
        case 'weg': rz.farben.splice(i, 1); neu(); return;
        case 'hoch': { const x = rz.farben.splice(i, 1)[0]; rz.farben.splice(i - 1, 0, x); neu(); const h = $('[data-de="hoch"][data-i="' + (i - 1) + '"]', form); if (h && !h.disabled) h.focus(); return; }
        case 'sig-std': delete rz.signal[b.getAttribute('data-k')]; neu(); return;
        case 'bg-std': rz.hintergrund = ''; neu(); return;
        case 'exakt-an': rz.exakt = true; neu(); return;
        case 'exakt-aus': rz.exakt = false; neu(); return;
        case 'imp-pptx': return D.dateiWaehlen(datei, '.potx,.pptx,.thmx,.ppsx');
        case 'imp-bild': return D.dateiWaehlen(datei, 'image/*,.svg');
        case 'imp-datei': return D.dateiWaehlen(datei, '.json,.txt,.css,.scss,.gpl');
        case 'schrift-ok': { const n = ($('#de-schrift-n', form).value || '').trim(); if (!n) return $('#de-schrift-n', form).focus(); const k = D.editionsSchrift(n); rz.schrift = k || { name: n }; Z.andere = false; neu(); const s = $('#de-schrift', form); if (s) s.focus(); return; }
        case 'schrift-zu': Z.andere = false; neu(); return;
        case 'imp-text': { const t = $('.de-text', box), an = t.hidden; t.hidden = !an; b.setAttribute('aria-expanded', String(an)); if (an) $('#de-ta', box).focus(); return; }
        case 'text-zu': $('.de-text', box).hidden = true; $('[data-de="imp-text"]', box).setAttribute('aria-expanded', 'false'); return;
        case 'text-ok': { const r = textInfo(); if (!r.farben.length) return; uebernehmen({ farben: r.farben }); $('.de-text', box).hidden = true; $('[data-de="imp-text"]', box).setAttribute('aria-expanded', 'false'); $('#de-ta', box).value = ''; return; }
        case 'imp-zurueck': if (Z.vorher) { Z.rz = Z.vorher; Z.vorher = null; neu(); meldung(''); } return;
      }
    });
    box.addEventListener('input', (ev) => {
      const t = ev.target, rz = Z.rz;
      if (t.id === 'de-name') { rz.name = t.value.trim() ? t.value.slice(0, 60) : ui('Eigenes Design'); return; }
      if (t.id === 'de-ta') { textInfo(); return; }
      if (t.hasAttribute('data-de-farbe')) { const i = +t.getAttribute('data-de-farbe'); rz.farben[i] = t.value.toUpperCase(); const h = $('[data-de-hex="' + i + '"]', form); if (h) { h.value = rz.farben[i]; h.classList.remove('falsch'); } aktualisieren(); return; }
      if (t.hasAttribute('data-de-hex')) {
        const i = +t.getAttribute('data-de-hex'); let v = t.value.trim(); if (v && v[0] !== '#') v = '#' + v;
        if (/^#[0-9a-f]{3}$/i.test(v)) v = GS.hex(GS.rgb(v));
        const ok = GS.isHex(v); t.classList.toggle('falsch', !ok); t.setAttribute('aria-invalid', String(!ok));
        if (ok) { rz.farben[i] = v.toUpperCase(); const c = $('[data-de-farbe="' + i + '"]', form); if (c) c.value = v.toLowerCase(); aktualisieren(); }
        return;
      }
      if (t.hasAttribute('data-de-sig')) { rz.signal[t.getAttribute('data-de-sig')] = t.value.toUpperCase(); t.parentNode.style.background = t.value; aktualisieren(); return; }
      if (t.id === 'de-bg') { rz.hintergrund = t.value.toUpperCase(); t.parentNode.style.background = t.value; aktualisieren(); }
    });
    box.addEventListener('change', (ev) => {
      const t = ev.target, rz = Z.rz;
      if (t.id === 'de-name') { formRendern(); return; }
      if (t.hasAttribute('data-de-hex')) { formRendern(); return; }
      if (t.hasAttribute('data-de-sig') || t.id === 'de-bg') { neu(); return; }
      if (t.id === 'de-exakt') { rz.exakt = t.checked; neu(); return; }
      if (t.id === 'de-sim') { Z.sim = t.value; const s = $('.de-sim', box); s.style.filter = Z.sim === 'normal' ? '' : Z.sim === 'grau' ? 'grayscale(1)' : 'url(#de-f-' + Z.sim + ')'; return; }
      if (t.id === 'de-schrift') {
        if (t.value === 'andere') { Z.andere = true; formRendern(); const n = $('#de-schrift-n', form); if (n) n.focus(); return; }
        rz.schrift = t.value.startsWith('e:') ? t.value.slice(2) : { name: t.value.slice(2) };
        neu(); const s = $('#de-schrift', form); if (s) s.focus();
      }
    });
    box.addEventListener('keydown', (ev) => { if (ev.key !== 'Enter' || !ev.target.matches('input[type=text], .de-hex')) return; ev.preventDefault(); if (ev.target.id === 'de-schrift-n') { const b = $('[data-de="schrift-ok"]', form); if (b) b.click(); } else ev.target.blur(); });
    /* Ziehen und Ablegen auf dem ganzen Dialog */
    let tiefe = 0;
    d.addEventListener('dragenter', (ev) => { if (!ev.dataTransfer || !Array.from(ev.dataTransfer.types || []).includes('Files')) return; ev.preventDefault(); tiefe++; d.classList.add('ziehen'); });
    d.addEventListener('dragover', (ev) => { if (d.classList.contains('ziehen')) ev.preventDefault(); });
    d.addEventListener('dragleave', () => { if (--tiefe <= 0) { tiefe = 0; d.classList.remove('ziehen'); } });
    d.addEventListener('drop', (ev) => { ev.preventDefault(); tiefe = 0; d.classList.remove('ziehen'); const f = ev.dataTransfer && ev.dataTransfer.files[0]; if (f) datei(f); });

    Z.ergebnis = D.erzeugen(Z.rz);
    formRendern(); fussRendern(); aktualisieren(true);
    if (o.datei) datei(o.datei);
    setTimeout(() => { const n = $('#de-name', form); if (n && Z.neu && !o.datei) { n.focus(); n.select(); } }, 40);
    D._dlg = { d, Z, uebernehmen };
    return d;
  };
})();
