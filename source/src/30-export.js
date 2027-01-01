/* vizfoo · Exporte: HTML (interaktiv), SVG, PNG, PDF, WebM, MP4, GIF, PPTX, draw.io, JSON, CSV, Excel
   Alle Ausgaben entstehen aus derselben Szene und derselben Zeitfunktion.
   Sprache: Dialog, Fortschritt und Meldungen in der Sprache der Oberfläche (GS.t); Dateinamen, Notizen, Sprechertext,
   Tabellenköpfe, Zahlenformat und Empfängerfassung in der Sprache der Grafiken (GS.tg, GS.inhalt). */
'use strict';

(() => {
  const A = GS.App, esc = GS.esc;
  const E = GS.Export = {};
  const $ = (s, r) => (r || document).querySelector(s);
  const T = () => GS.theme(A.p.meta.gestaltung);
  const ui = GS.t, tg = GS.tg;
  /* Sprachkennung der Dokumente (HTML, PDF, PowerPoint) und Zahlen in Meldungen der Oberfläche */
  E.lang = (kurz) => (GS.inhalt === 'en' ? (kurz ? 'en' : 'en-US') : (kurz ? 'de' : 'de-DE'));
  E.zahlUI = (n, dec) => { const alt = GS._inhaltFest; GS.inhaltFest(GS.sprache); try { return GS.fmt(n, dec); } finally { GS._inhaltFest = alt; } };
  E.modulName = (g) => { const m = g && GS.MODULE[g.modul]; return m ? GS.tmg(g.modul, m.name) : tg('Grafik'); };
  E.quelle = (q) => String(q || '').replace(/^\s*(quelle|source):\s*/i, '');

  /* ---------------------------------------------------------------- Hilfen */
  E.szene = (g) => GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: A.p });
  E.frames = (sz, art) => {
    const z = new GS.Zeitplan(sz, { reduziert: true });
    if (art === 'schritte') return GS.range(z.N).map((k) => z.bei(z.endeVon(k) + 0.001));
    if (art === 'aktuell' && A.player && A.player.g && A.player.g.id === sz.gid && !A.player.pp) return [z.bei(z.endeVon(A.player.k) + 0.001)];
    return [z.bei(z.dauer + 1)];
  };
  /* Dateinamen eindeutig machen, ohne die Reihenfolge zu ändern: Der zweite „Titel.png“ heißt „Titel (2).png“. Verglichen wird ohne
     Groß- und Kleinschreibung, weil Windows und macOS solche Namen beim Entpacken zusammenlegen. */
  E.eindeutig = (dateien) => {
    const da = new Set(dateien.map((d) => d.name.toLowerCase())), belegt = new Set();
    return dateien.map((d) => {
      const m = /^(.*?)(\.[^.]*)?$/.exec(d.name); let n = d.name;
      for (let i = 2; belegt.has(n.toLowerCase()) || (n !== d.name && da.has(n.toLowerCase())); i++) n = m[1] + ' (' + i + ')' + (m[2] || '');
      belegt.add(n.toLowerCase()); return Object.assign({}, d, { name: n });
    });
  };
  E.zip = async (dateien, name) => {
    dateien = E.eindeutig(dateien);
    if (!(await E.warte(() => window.JSZip, 8000))) { dateien.forEach((d) => A.download(d.blob, d.name)); return; }
    const z = new JSZip(); dateien.forEach((d) => z.file(d.name, d.blob));
    A.download(await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }), name);
  };
  /* Bibliotheken werden nach dem Start im Hintergrund entpackt: kurz darauf warten statt abzubrechen */
  E.warte = async (pruef, ms) => { const t0 = Date.now(); while (!pruef() && Date.now() - t0 < (ms || 15000)) await new Promise((r) => setTimeout(r, 100)); return !!pruef(); };
  /* Kurzform für Dateinamen: lieber am Satzteil (Komma, Doppelpunkt, Gedankenstrich) kürzen als mitten im Satz; am Wortende ohne
     hängendes Füllwort („… der Anteil von“) */
  E.FUELL_ENDE = /\s+(und|oder|von|vom|der|die|das|den|dem|des|ein|eine|einen|einer|mit|seit|in|im|am|an|auf|für|zu|zum|zur|bis|als|nach|über|and|or|of|the|a|an|to|in|on|at|for|with|since|by|from|than)$/i;
  E.kurz = (t, n) => {
    t = String(t || '').replace(/[:;,.]+$/, ''); if (t.length <= n) return t;
    const c = t.slice(0, n + 1), teil = Math.max(c.lastIndexOf(', '), c.lastIndexOf(': '), c.lastIndexOf('; '), c.lastIndexOf(' – '), c.lastIndexOf(' - '));
    if (teil > n * 0.35) return t.slice(0, teil).trim();
    const i = c.lastIndexOf(' '); let s = (i > n * 0.5 ? t.slice(0, i) : t.slice(0, n)).replace(/[:;,.\s]+$/, '');
    for (let k = 0; k < 3 && E.FUELL_ENDE.test(s); k++) s = s.replace(E.FUELL_ENDE, '');
    return s;
  };
  /* Dateinamen: ohne Steuer- und Richtungszeichen, ohne Punkte am Rand, ohne reservierte Namen (Windows), höchstens 80 Zeichen */
  E.dname = (s, ext) => {
    let n = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
    n = Array.from(n).slice(0, 80).join('').replace(/^[.\s]+|[.\s]+$/g, '');
    if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n)) n = '_' + n;
    return (n || tg('Grafik')) + ext;
  };
  E.gname = (g, zusatz, ext) => E.dname((g.titel ? E.kurz(g.titel, 60) : E.modulName(g)) + (zusatz ? ' - ' + zusatz : ''), ext);
  E.pname = (zusatz, ext) => E.dname(((A.p.meta.titel || GS.NAME) + (zusatz ? '  ·  ' + zusatz : '')).replace(/\s*·\s*/g, ' - '), ext);
  E.ausgewaehlt = (welche) => (welche === 'alle' ? (A.studio() ? A.p.grafiken : A.empfGrafiken()) : welche === 'auswahl' && A.auswahl && A.auswahl.size ? A.p.grafiken.filter((g) => A.auswahl.has(g.id)) : [A.gListe()]).filter(Boolean);

  /* ---------------------------------------------------------------- SVG */
  E.svgString = (fr, g, opt) => '<?xml version="1.0" encoding="UTF-8"?>\n' + GS.SVG.string(fr, T(), Object.assign({ titel: g.titel || '', alt: GS.altText(g), sprache: E.lang(true) }, opt || {}));
  E.svg = async (o) => {
    const out = [];
    for (const g of E.ausgewaehlt(o.welche)) {
      const sz = await E.szene(g), frs = E.frames(sz, o.zustand);
      frs.forEach((fr, k) => out.push({ name: E.gname(g, frs.length > 1 ? tg('Schritt {n}', { n: k + 1 }) : '', '.svg'), blob: new Blob([E.svgString(fr, g, { transparent: o.transparent })], { type: 'image/svg+xml' }) }));
    }
    if (out.length === 1) A.download(out[0].blob, out[0].name); else await E.zip(out, E.pname('SVG', '.zip'));
    A.toast(GS.tn(out.length, '1 SVG-Datei exportiert', '{n} SVG-Dateien exportiert'));
  };

  /* ---------------------------------------------------------------- PNG */
  E.canvas = async (fr, scale, opt) => {
    const c = document.createElement('canvas'); c.width = Math.round(fr.W * scale); c.height = Math.round(fr.H * scale);
    const icons = await GS.iconBilder([fr], T(), scale), bilder = await GS.bildBilder([fr]);
    GS.canvasFrame(c.getContext('2d'), fr, T(), Object.assign({ scale, icons, bilder }, opt || {}));
    return c;
  };
  E.png = async (o) => {
    const out = [];
    for (const g of E.ausgewaehlt(o.welche)) {
      const sz = await E.szene(g), frs = E.frames(sz, o.zustand);
      for (let k = 0; k < frs.length; k++) {
        const c = await E.canvas(frs[k], o.scale || 2, { transparent: o.transparent }), blob = await new Promise((r) => c.toBlob(r, 'image/png'));
        if (!blob) throw new Error(ui('Das Bild ist für den Browser zu groß. Wählen Sie eine kleinere Auflösung.'));
        out.push({ name: E.gname(g, frs.length > 1 ? tg('Schritt {n}', { n: k + 1 }) : '', '.png'), blob });
      }
    }
    if (out.length === 1) A.download(out[0].blob, out[0].name); else await E.zip(out, E.pname('PNG', '.zip'));
    A.toast(GS.tn(out.length, '1 PNG-Datei exportiert', '{n} PNG-Dateien exportiert'));
  };

  /* ---------------------------------------------------------------- PDF (Vektor) */
  /* Texte im PDF: Kein Zeichen darf still verschwinden. jsPDF lässt Zeichen weg, die der Schrift fehlen; deshalb wird jede Zeile
     vorher in Läufe zerlegt. Ein Wort steht in der Schrift der Gestaltung, sonst als Ganzes in einer Ausweichschrift (Inter), und was
     keine Schrift hat (東京, Emoji, Arabisch), als Bild in der Schrift des Bildschirms an derselben Stelle. */
  E.PDF_GLEICH = { '\u2007': '\u00A0', '\u2009': '\u00A0', '\u200A': '\u00A0', '\u202F': '\u00A0', '\u2011': '-' };
  E.PDF_STANDARD = { '\u2212': '-' };   /* nur bei den Standardschriften des PDF (Helvetica, Times) */
  E.PDF_RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
  E.pdfSchriften = () => { const el = document.getElementById('data-pdf-fonts'); try { return (el && JSON.parse(el.textContent)) || {}; } catch (e) { return {}; } };
  E.pdfSatz = (doc, Th, fonts) => {
    const eigen = Th.font.pdfEingebettet, haupt = eigen && fonts[eigen] && fonts[eigen].normal ? eigen : null, geladen = {};
    /* Schrift erst einbetten, wenn sie gebraucht wird */
    const lade = (f) => {
      if (!geladen[f]) {
        ['normal', 'bold'].forEach((s) => { const d = f + '-' + s + '.ttf'; doc.addFileToVFS(d, fonts[f][s] || fonts[f].normal); doc.addFont(d, f, s); });
        doc.setFont(f, 'normal'); geladen[f] = doc.getFont().metadata;
      }
      return geladen[f];
    };
    const standard = haupt ? null : Th.font.pdf, reihe = [haupt || standard].concat(['Inter'].concat(Object.keys(fonts)).filter((f, i, l) => f !== haupt && fonts[f] && fonts[f].normal && l.indexOf(f) === i));
    const hat = (f, z) => (f === standard ? GS.pdfText(z) === z : z.length === 1 && lade(f).characterToGlyph(z.charCodeAt(0)) > 0);
    const kann = (f, wort) => Array.from(wort).every((z) => hat(f, z));
    const zeichen = (w) => (window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(w), (s) => s.segment) : w.match(/\P{M}[\p{M}\u200D\uFE0F]*/gu) || []);
    const ersatz = new Set();
    /* Zeile in Läufe { schrift (null = Bild), text } */
    const laeufe = (zeile) => {
      const roh = zeile.normalize('NFC').replace(/[\u0000-\u001F]/g, ' ');
      if (E.PDF_RTL.test(roh)) { Array.from(roh).filter((z) => E.PDF_RTL.test(z)).forEach((z) => ersatz.add(z)); return [{ schrift: null, text: roh.trim() }]; }
      const out = [], an = (schrift, text) => { const l = out[out.length - 1]; if (l && l.schrift === schrift) l.text += text; else out.push({ schrift, text }); };
      const gleich = (s, map) => Array.from(s).map((z) => (map[z] != null && !hat(reihe[0], z) ? map[z] : z)).join('');
      gleich(roh.replace(/[\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, ''), standard ? Object.assign({}, E.PDF_GLEICH, E.PDF_STANDARD) : E.PDF_GLEICH).split(/([ \u00A0]+)/).filter(Boolean).forEach((wort) => {
        const f = reihe.find((x) => kann(x, wort));
        if (f) return an(f, wort);
        zeichen(wort).forEach((z) => { const f1 = reihe.find((x) => kann(x, z)) || null; if (!f1) ersatz.add(z); an(f1, z); });
      });
      /* Zwischenraum zwischen zwei Bildern gehört zum Bild */
      for (let i = out.length - 2; i > 0; i--) if (!out[i - 1].schrift && !out[i + 1].schrift && !out[i].text.trim()) out.splice(i - 1, 3, { schrift: null, text: out[i - 1].text + out[i].text + out[i + 1].text });
      return out;
    };
    /* Lauf ohne Schrift als Bild, vierfach aufgelöst; Oberkante 1,2 Schriftgrade über der Grundlinie */
    const bild = (text, size, fett, farbe) => {
      const c = document.createElement('canvas'), k = Math.min(4, 600 / size), rand = size * 0.2, cx0 = c.getContext('2d'); cx0.font = GS.fontCss(Th, fett ? 700 : 400, size * k);
      const w = cx0.measureText(text).width / k;
      c.width = Math.max(1, Math.ceil((w + 2 * rand) * k)); c.height = Math.ceil(size * 1.7 * k);
      const cx = c.getContext('2d'); cx.font = GS.fontCss(Th, fett ? 700 : 400, size * k); cx.fillStyle = farbe; cx.textBaseline = 'alphabetic'; cx.fillText(text, rand * k, size * 1.2 * k);
      return { w, rand, breite: c.width / k, hoehe: c.height / k, uri: c.toDataURL('image/png') };
    };
    const breite = (l, size, fett) => { doc.setFont(l.schrift, fett ? 'bold' : 'normal'); return doc.getStringUnitWidth(l.text) * size; };
    /* alle Texte eines SVG durch Läufe mit fester Lage ersetzen */
    const setze = (svg) => Array.from(svg.querySelectorAll('text')).forEach((t) => {
      const size = +t.getAttribute('font-size'), fett = t.getAttribute('font-weight') === 'bold', anker = t.getAttribute('text-anchor'), farbe = t.getAttribute('fill') || '#000000';
      const neu = (name, attr, text) => { const e = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', name); Object.keys(attr).forEach((k) => e.setAttribute(k, attr[k])); if (text != null) e.textContent = text; t.parentNode.insertBefore(e, t); };
      Array.from(t.querySelectorAll('tspan')).forEach((z) => {
        const ls = laeufe(z.textContent.replace(/^ +| +$/g, '')); ls.forEach((l) => { if (l.schrift) l.w = breite(l, size, fett); else { l.b = bild(l.text, size, fett, farbe); l.w = l.b.w; } });
        const ganz = ls.reduce((s, l) => s + l.w, 0), y = +z.getAttribute('y'); let x = +z.getAttribute('x') - (anker === 'middle' ? ganz / 2 : anker === 'end' ? ganz : 0);
        ls.forEach((l) => {
          /* svg2pdf schneidet Leerzeichen am Rand ab: vorn als Versatz übernehmen */
          if (l.schrift) { const text = l.text.replace(/^ +/, ''), vor = l.text.length - text.length; if (text.trim()) neu('text', { x: x + (vor ? breite({ schrift: l.schrift, text: ' '.repeat(vor) }, size, fett) : 0), y, 'font-family': l.schrift, 'font-size': size, 'font-weight': fett ? 'bold' : 'normal', fill: farbe }, text); }
          else neu('image', { href: l.b.uri, x: x - l.b.rand, y: y - size * 1.2, width: l.b.breite, height: l.b.hoehe, preserveAspectRatio: 'none' });
          x += l.w;
        });
      });
      t.remove();
    });
    return { setze, ersatz };
  };
  E.pdf = async (o) => {
    if (!(await E.warte(() => window.jspdf && (window.svg2pdf || (window.jspdf.jsPDF && window.jspdf.jsPDF.API.svg))))) return A.toast(ui('Die PDF-Bibliothek ist nicht verfügbar. Laden Sie die Seite neu und exportieren Sie erneut.'));
    const Th = T(), fonts = E.pdfSchriften(); let doc = null, satz = null;
    for (const g of E.ausgewaehlt(o.welche)) {
      const sz = await E.szene(g), frs = E.frames(sz, o.zustand), fp = GS.folienPlatz(g);
      for (const fr of frs) {
        /* Seite: die Grafik; ein Folienanteil (halbe Folie …) steht wie in PowerPoint an seinem Platz auf der ganzen Folie */
        const L = fp || { W: fr.W, H: fr.H, x: 0, y: 0, w: fr.W, h: fr.H }, W = L.W, H = L.H;
        if (!doc) {
          doc = new jspdf.jsPDF({ orientation: W >= H ? 'landscape' : 'portrait', unit: 'px', format: [W, H], hotfixes: ['px_scaling'], compress: true, putOnlyUsedFonts: true });
          satz = E.pdfSatz(doc, Th, fonts);
          doc.setProperties({ title: A.p.meta.titel || g.titel || tg('Grafik'), subject: GS.altText(g), author: A.p.meta.autor || '', creator: GS.NAME + ' ' + GS.VERSION, keywords: A.p.meta.vermerk && A.p.meta.klassifizierung ? tg('Klassifizierung: {k}', { k: tg(String(A.p.meta.klassifizierung)) }) : '' });
          doc.setLanguage && doc.setLanguage(E.lang());
        } else doc.addPage([W, H], W >= H ? 'landscape' : 'portrait');
        if (fp) { doc.setFillColor('#' + E.hex(fr.bg)); doc.rect(0, 0, W, H, 'F'); }
        const svgTxt = GS.SVG.string(fr, Th, { pdf: true, pdfFont: Th.font.pdf, titel: g.titel, alt: GS.altText(g) });
        const el = new DOMParser().parseFromString(svgTxt, 'image/svg+xml').documentElement; satz.setze(el);
        const holder = document.createElement('div'); holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + W + 'px;height:' + H + 'px'; holder.appendChild(document.importNode(el, true)); document.body.appendChild(holder);
        const lage = { x: L.x, y: L.y, width: L.w, height: L.h };
        try { if (window.svg2pdf && svg2pdf.svg2pdf) await svg2pdf.svg2pdf(holder.firstChild, doc, lage); else await doc.svg(holder.firstChild, lage); }
        finally { holder.remove(); }
      }
    }
    if (!doc) return A.toast(ui('Keine Grafik zum Exportieren.'));
    A.download(doc.output('blob'), o.welche !== 'aktuell' ? E.pname('', '.pdf') : E.gname(A.g(), '', '.pdf'));
    const z = Array.from(satz.ersatz);
    A.toast(z.length ? ui('PDF exportiert. Als Bild gesetzt, weil die PDF-Schriften sie nicht enthalten: {z}', { z: z.slice(0, 20).join(' ') + (z.length > 20 ? ' …' : '') }) : ui('PDF exportiert'));
  };

  /* ---------------------------------------------------------------- Video und GIF */
  E.untertitel = (cx, fr, txt, W, H, sc) => {
    if (!txt) return;
    const Th = T(), size = Math.round(30 * Math.min(W, H) / 1080), lh = size * 1.3, maxW = W * 0.72;
    const lines = GS.wrap(txt, size, 400, maxW, Th).slice(0, 3);
    const bw = Math.min(maxW, Math.max.apply(null, lines.map((l) => GS.measure(l, size, 400, Th)))) + size * 1.4, bh = lines.length * lh + size * 0.9;
    const x = (W - bw) / 2, y = H - bh - H * 0.05;
    cx.setTransform(sc, 0, 0, sc, 0, 0); cx.globalAlpha = 1;
    cx.fillStyle = 'rgba(5,21,48,0.86)'; cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, bw, bh, 6); else cx.rect(x, y, bw, bh); cx.fill();
    cx.fillStyle = '#FFFFFF'; cx.font = GS.fontCss(Th, 400, size); cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
    lines.forEach((l, i) => cx.fillText(l, W / 2, y + size * 0.45 + GS.baseline(Th, size, 1.3) + i * lh));
  };
  E.plan = async (g, o) => {
    const per = o.modus === 'perioden' && GS.perioden(g).length > 1;
    if (per) { const P = await GS.resolvePerioden(g, { theme: A.p.meta.gestaltung, projekt: A.p }); return { plan: new GS.PeriodenPlan(P, { tempo: g.anim.tempo, halten: o.halten, reduziert: false }), sz: P[P.length - 1].szene, per: true }; }
    const sz = await E.szene(g); return { plan: new GS.Zeitplan(sz, { tempo: g.anim.tempo, halten: o.halten != null ? o.halten : g.anim.halten, reduziert: false }), sz, per: false };
  };
  /* Fortschritt langer Exporte; Schließen des Dialogs (Abbrechen, Escape, Kreuz) bricht ab */
  E.fortschritt = (titel) => {
    let abbruch = false;
    const box = document.createElement('div'); box.innerHTML = '<p class="fs-t" aria-live="polite">' + esc(ui('Wird vorbereitet …')) + '</p><div class="fortschritt" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div></div></div>';
    const d = A.dialog({ titel, inhalt: box, schmal: true, knoepfe: [[ui('Abbrechen'), () => { abbruch = true; }]], zu: () => { abbruch = true; } });
    return { setze: (f, txt) => { const p = Math.round(GS.clamp(f, 0, 1) * 100); $('.fortschritt > div', box).style.width = p + '%'; $('.fortschritt', box).setAttribute('aria-valuenow', p); if (txt) $('.fs-t', box).textContent = txt; }, abgebrochen: () => abbruch, zu: () => { const a = abbruch; d.zu(); abbruch = a; } };
  };
  /* Bildgröße eines Videos: Die Auflösung (720, 1080 …) misst die kurze Kante, damit Hochformat nicht schmaler wird als Querformat.
     Die lange Kante bleibt höchstens 16:9 dazu. H.264 verlangt gerade Maße. */
  E.videoGr = (b, h, aufl) => { const sc = Math.min(aufl / Math.min(b, h), aufl * 16 / 9 / Math.max(b, h)), g = (v) => Math.round(v * sc / 2) * 2; return { w: g(b), h: g(h), sc }; };
  /* Kleinster H.264-Level für Bildgröße und Bildrate: [Level × 10, Makroblöcke je Sekunde, Makroblöcke je Bild] (ITU-T H.264, Tabelle A-1) */
  E.AVC_LEVEL = [[31, 108000, 3600], [32, 216000, 5120], [40, 245760, 8192], [42, 522240, 8704], [50, 589824, 22080], [51, 983040, 36864], [52, 2073600, 36864], [60, 4177920, 139264], [61, 8355840, 139264], [62, 16711680, 139264]];
  E.avcCodecs = (w, h, fps) => {
    const mb = Math.ceil(w / 16) * Math.ceil(h / 16), i = E.AVC_LEVEL.findIndex((l) => mb * fps <= l[1] && mb <= l[2]), ab = E.AVC_LEVEL.slice(i < 0 ? E.AVC_LEVEL.length - 1 : i), hx = (l) => l[0].toString(16).padStart(2, '0').toUpperCase();
    return [].concat(...ab.slice(0, 3).map((l) => ['avc1.6400' + hx(l), 'avc1.4D00' + hx(l), 'avc1.42E0' + hx(l)]));
  };
  E.video = async (o) => {
    const g = A.g(), fmt = o.format || 'mp4';
    await E.warte(() => (fmt === 'mp4' ? window.Mp4Muxer : window.WebMMuxer), 8000);
    const { plan, sz } = await E.plan(g, o);
    const { w: W, h: H, sc } = E.videoGr(sz.W, sz.H, o.hoehe || 1080), fps = o.fps || 30;
    const dauer = plan.dauer + (o.nachlauf != null ? o.nachlauf : 1.5), n = Math.ceil(dauer * fps);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const cx = c.getContext('2d', { alpha: false });
    const allIcons = await GS.iconBilder([GS.endFrame(sz)].concat(plan.frames || []), T(), sc), bilder = await GS.bildBilder([GS.endFrame(sz)]);
    const fs = E.fortschritt(ui('{f} wird erzeugt', { f: fmt.toUpperCase() }));
    const zeichne = (i) => { const t = Math.min(plan.dauer, i / fps), fr = plan.bei(t); GS.canvasFrame(cx, fr, T(), { scale: sc, icons: allIcons, bilder }); if (o.untertitel && !plan.P) { const k = plan.schrittBei(t), s = sz.steps[k]; if (s && s.text) E.untertitel(cx, fr, s.text, W / sc, H / sc, sc); } if (plan.P && o.untertitel && fr.periode) E.untertitel(cx, fr, String(fr.periode), W / sc, H / sc, sc); };
    try {
      if (window.VideoEncoder && (fmt === 'mp4' ? window.Mp4Muxer : window.WebMMuxer)) {
        const br = Math.round(W * H * fps * 0.12);
        const cands = fmt === 'mp4' ? E.avcCodecs(W, H, fps) : ['vp09.00.40.08', 'vp8'];
        let cfg = null; for (const codec of cands) { const c2 = { codec, width: W, height: H, bitrate: br, framerate: fps }; try { const s = await VideoEncoder.isConfigSupported(c2); if (s.supported) { cfg = c2; break; } } catch (e) { /* weiter */ } }
        if (!cfg) throw new Error(fmt === 'mp4' ? ui('Dieser Browser kann kein MP4 (H.264) erzeugen. Bitte WebM wählen oder Chrome bzw. Edge verwenden.') : ui('Dieser Browser kann kein WebM erzeugen.'));
        const muxer = fmt === 'mp4' ? new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H }, fastStart: 'in-memory' }) : new WebMMuxer.Muxer({ target: new WebMMuxer.ArrayBufferTarget(), video: { codec: cfg.codec.indexOf('vp09') === 0 ? 'V_VP9' : 'V_VP8', width: W, height: H, frameRate: fps } });
        let err = null; const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { err = e; } });
        enc.configure(cfg);
        for (let i = 0; i <= n; i++) {
          if (fs.abgebrochen()) { try { enc.close(); } catch (e) { /* schon geschlossen */ } A.toast(ui('Export abgebrochen')); return; }
          if (err) throw err;
          zeichne(i);
          const vf = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
          enc.encode(vf, { keyFrame: i % (fps * 2) === 0 }); vf.close();
          if (enc.encodeQueueSize > 12) await new Promise((r) => setTimeout(r, 0));
          if (i % 10 === 0) { fs.setze(i / n, ui('Bild {i} von {n}', { i: E.zahlUI(i, 0), n: E.zahlUI(n, 0) })); await new Promise((r) => setTimeout(r, 0)); }
        }
        await enc.flush(); enc.close(); muxer.finalize();
        const blob = new Blob([muxer.target.buffer], { type: fmt === 'mp4' ? 'video/mp4' : 'video/webm' });
        fs.zu(); A.download(blob, E.gname(g, '', '.' + fmt)); if (o.vtt !== false) E.begleitdateien(g, sz, plan, dauer);
        A.toast(ui(o.vtt !== false ? '{f} erzeugt ({d} s, {w} × {h}) mit Untertitel- und Sprechertextdatei' : '{f} erzeugt ({d} s, {w} × {h})', { f: fmt.toUpperCase(), d: E.zahlUI(dauer, 1), w: W, h: H }));
        return blob;
      }
      if (fmt !== 'webm' || !c.captureStream || !window.MediaRecorder) throw new Error(ui('Videoexport wird von diesem Browser nicht unterstützt.'));
      /* Rückfall: Aufnahme in Echtzeit */
      const stream = c.captureStream(fps), rec = new MediaRecorder(stream, { mimeType: 'video/webm' }), chunks = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      const fertig = new Promise((r) => { rec.onstop = r; }); rec.start();
      const t0 = performance.now();
      const echtzeit = ui('Aufnahme in Echtzeit …');
      await new Promise((res) => { const step = () => { const i = Math.floor((performance.now() - t0) / 1000 * fps); zeichne(i); fs.setze(i / n, echtzeit); if (i >= n || fs.abgebrochen()) return res(); requestAnimationFrame(step); }; step(); });
      rec.stop(); await fertig;
      if (fs.abgebrochen()) { A.toast(ui('Export abgebrochen')); return; }
      fs.zu();
      const blob = new Blob(chunks, { type: 'video/webm' }); A.download(blob, E.gname(g, '', '.webm')); return blob;
    } catch (e) { fs.zu(); A.toast(ui('Video nicht möglich: {f}', { f: e && e.message || String(e) })); console.error(e); }
  };
  /* Untertitel (WebVTT) und Sprechertext zum Video: je Schritt bzw. Periode ein Abschnitt mit Zeitangabe */
  E.abschnitte = (sz, plan, dauer) => {
    if (plan.P) return plan.P.map((p, i) => ({ von: plan.zeitVon(i), bis: i < plan.N - 1 ? plan.zeitVon(i + 1) : dauer, titel: String(p.periode), text: String(p.periode) }));
    return sz.steps.map((st, k) => ({ von: plan.startVon(k), bis: k < plan.N - 1 ? plan.startVon(k + 1) : dauer, titel: st.titel || tg('Schritt {n}', { n: k + 1 }), text: st.text || st.titel || '' }));
  };
  E.zeitcode = (t, vtt) => { const ms = Math.max(0, Math.round(t * 1000)), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s2 = Math.floor(ms / 1000) % 60, r = ms % 1000; const p = (v, n) => String(v).padStart(n, '0'); return vtt ? p(h, 2) + ':' + p(m, 2) + ':' + p(s2, 2) + '.' + p(r, 3) : p(m, 2) + ':' + p(s2, 2); };
  E.begleitdateien = (g, sz, plan, dauer) => {
    const ab = E.abschnitte(sz, plan, dauer).filter((a) => a.text && a.bis > a.von);
    const vtt = 'WEBVTT\n\n' + ab.map((a, i) => (i + 1) + '\n' + E.zeitcode(a.von, true) + ' --> ' + E.zeitcode(a.bis, true) + '\n' + a.text.replace(/\n+/g, ' ') + '\n').join('\n');
    const txt = (g.titel || '') + '\n' + (g.untertitel || '') + '\n\n' + tg('Sprechertext, Gesamtdauer {d} min', { d: E.zeitcode(dauer) }) + '\n\n' +
      E.abschnitte(sz, plan, dauer).map((a, i) => tg('{von} bis {bis}', { von: E.zeitcode(a.von), bis: E.zeitcode(a.bis) }) + '  ·  ' + (i + 1) + ' ' + a.titel + '\n' + (a.text && a.text !== a.titel ? a.text + '\n' : '')).join('\n') + (g.quelle ? '\n' + tg('Quelle: {q}', { q: E.quelle(g.quelle) }) + '\n' : '');
    A.download(new Blob([vtt], { type: 'text/vtt;charset=utf-8' }), E.gname(g, '', '.vtt'));
    A.download(new Blob(['\uFEFF' + txt], { type: 'text/plain;charset=utf-8' }), E.gname(g, tg('Sprechertext'), '.txt'));
  };
  E.gif = async (o) => {
    if (!(await E.warte(() => window.gifenc))) return A.toast(ui('Der GIF-Encoder ist nicht verfügbar. Laden Sie die Seite neu und exportieren Sie erneut.'));
    const g = A.g(); const { GIFEncoder, quantize, applyPalette } = window.gifenc;
    const { plan, sz } = await E.plan(g, o);
    const W = o.breite || 960, sc = W / sz.W, H = Math.round(sz.H * sc), fps = o.fps || 12, dauer = plan.dauer + 1.2, n = Math.ceil(dauer * fps);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const cx = c.getContext('2d', { willReadFrequently: true });
    const icons = await GS.iconBilder([GS.endFrame(sz)], T(), sc), bilder = await GS.bildBilder([GS.endFrame(sz)]);
    const fs = E.fortschritt(ui('{f} wird erzeugt', { f: 'GIF' }));
    try {
      const zeichne = (i) => { GS.canvasFrame(cx, plan.bei(Math.min(plan.dauer, i / fps)), T(), { scale: sc, icons, bilder }); return cx.getImageData(0, 0, W, H).data; };
      const ref = new Uint8ClampedArray(W * H * 4 * 2); ref.set(zeichne(n), 0); ref.set(zeichne(Math.floor(n * 0.4)), W * H * 4);
      const pal = quantize(ref, 256, { format: 'rgb565' });
      const gif = GIFEncoder();
      for (let i = 0; i <= n; i++) {
        if (fs.abgebrochen()) { A.toast(ui('Export abgebrochen')); return; }
        const px = zeichne(i), idx = applyPalette(px, pal, 'rgb565');
        gif.writeFrame(idx, W, H, { palette: pal, delay: Math.round(1000 / fps), repeat: o.schleife === false ? -1 : 0 });
        if (i % 5 === 0) { fs.setze(i / n, ui('Bild {i} von {n}', { i: E.zahlUI(i, 0), n: E.zahlUI(n, 0) })); await new Promise((r) => setTimeout(r, 0)); }
      }
      gif.finish(); fs.zu();
      const blob = new Blob([gif.bytes()], { type: 'image/gif' }); A.download(blob, E.gname(g, '', '.gif'));
      A.toast(ui('GIF erzeugt ({kb} KB)', { kb: E.zahlUI(Math.round(blob.size / 1024), 0) }));
      return blob;
    } catch (e) { fs.zu(); throw e; }
  };

  /* ---------------------------------------------------------------- PPTX (native Formen, Schritte als Folien mit Morph) */
  E.IN = (px) => Math.round(px / 144 * 10000) / 10000;
  E.hex = (c) => String(c || '#000000').replace('#', '').toUpperCase().slice(0, 6);
  /* Name eines Symbols in der Sprache der Grafiken: Begriff der Edition („Cloud“), sonst Name aus dem Symbolsatz */
  E.symbolName = (ref) => {
    const s = String(ref || ''), i = s.indexOf(':'), set = i > 0 ? s.slice(0, i) : null, key = s.slice(i + 1), begr = GS.EDITION.symbole.begriffe || {};
    const b = begr[key] && !set ? key : (set ? [set] : GS.SATZ_ORDER).map((x) => GS.begriffVon(x, key)).find((x) => x != null);
    if (b != null && begr[b]) return tg(begr[b]);
    const x = (set ? [set] : GS.SATZ_ORDER).map((id) => ((GS.icons[id] || {}).meta || {})[key]).find(Boolean);
    return (x && x[0]) || key;
  };
  /* Rollen, die nur den Rahmen einer Darstellung bilden: Sie tragen den Alternativtext nicht */
  E.NEBEN_ROLLEN = { achse: 1, raster: 1, legende: 1, referenz: 1 };
  /* Angaben für Screenreader, je Form der Folie in ihrer Reihenfolge: Aussage-Titel, Alternativtext der Grafik (an der ersten Form der
     Darstellung), Symbole und Bilder mit Namen; alle übrigen Formen gelten als dekorativ, Texte liest PowerPoint selbst vor. */
  E.pptxLesbar = (barr, g) => {
    const frei = (x) => x.art === 'form' && !E.RAHMEN_ROLLEN[x.role], ti = barr.findIndex((x) => x.art === 'text' && (x.role === 'titel' || x.titel));
    let ha = barr.findIndex((x) => frei(x) && !E.NEBEN_ROLLEN[x.role]); if (ha < 0) ha = barr.findIndex(frei);
    return barr.map((x, i) => (i === ti ? { titel: true } : i === ha ? { descr: GS.altText(g) } : x.art === 'form' ? { deko: true } : x.art === 'text' ? null : { descr: x.name, name: x.name }));
  };
  E.DEKO = '<a:extLst><a:ext uri="{C183D7F6-B498-43B3-948B-1728B52AA6E4}"><adec:decorative xmlns:adec="http://schemas.microsoft.com/office/drawing/2017/decorative" val="1"/></a:ext></a:extLst>';
  /* Angaben in die Folie eintragen; PptxGenJS vergibt die Kennungen fortlaufend ab 2 */
  E.pptxLesbarXml = (x, lesbar, namen) => x.replace(/<p:cNvPr id="(\d+)" name="([^"]*)"(?: descr="[^"]*")?(?:\/>|>\s*<\/p:cNvPr>)(\s*<p:cNvSpPr txBox="1"\/><p:nvPr><\/p:nvPr>)?/g, (m, id, name, rest) => {
    const l = lesbar[+id - 2]; if (+id < 2 || !l) return m;
    const kopf = (n) => '<p:cNvPr id="' + id + '" name="' + n + '"';
    if (l.titel) return rest ? kopf(name) + '/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr>' : m;
    if (l.deko) return kopf(name) + '>' + E.DEKO + '</p:cNvPr>' + (rest || '');
    return kopf(namen && l.name ? esc(l.name.slice(0, 60)) + ' ' + id : name) + ' descr="' + esc(l.descr) + '"/>' + (rest || '');
  });
  /* Titelplatzhalter für Master und Layout, damit der Titel der Folien dort ein Gegenstück hat */
  E.pptxTitelfeld = (x, dim, layout) => x.replace('</p:spTree>', () => {
    const e = (v) => Math.round(E.IN(v) * 914400);
    return '<p:sp><p:nvSpPr><p:cNvPr id="2" name="' + esc(tg('Titel')) + ' 1"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr>' +
      (layout ? '' : '<a:xfrm><a:off x="' + e(dim.w * 0.05) + '" y="' + e(64) + '"/><a:ext cx="' + e(dim.w * 0.9) + '" cy="' + e(128) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>') +
      '</p:spPr><p:txBody><a:bodyPr' + (layout ? '/>' : ' lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:noAutofit/></a:bodyPr>') + '<a:lstStyle>' + (layout ? '' : '<a:lvl1pPr algn="l"><a:defRPr sz="2600"/></a:lvl1pPr>') +
      '</a:lstStyle><a:p><a:r><a:rPr lang="' + E.lang() + '"/><a:t>' + esc(tg('Titel')) + '</a:t></a:r></a:p></p:txBody></p:sp></p:spTree>';
  });
  /* Zeichnet die Formen einer Folie und liefert je Form { art, role, name } für E.pptxLesbar */
  E.pptxFolie = (pptx, slide, fr, Th, opt) => {
    const S = pptx.ShapeType, IN = E.IN, hex = E.hex, lang = E.lang(), symbol = tg('Symbol'), barr = [];
    /* opt.dx, opt.dy, opt.s: Versatz und Maßstab eines Folienanteils auf der Folie (GS.folienPlatz) */
    const cam = fr.kamera, k = (cam ? fr.W / cam.w : 1) * ((opt && opt.s) || 1), ox = cam ? cam.x : 0, oy = cam ? cam.y : 0;
    const dx = (opt && opt.dx) || 0, dy = (opt && opt.dy) || 0;
    const X = (v) => (v - ox) * k + dx, Y = (v) => (v - oy) * k + dy;
    slide.background = { color: hex(fr.bg) };
    fr.items.forEach((it) => {
      const e0 = it.e, s = it.s; if (e0.hit || s.op <= 0.02) return;
      let e = e0;
      if (s.tx || s.ty) { e = GS.clone(e0); GS.verschieben(e, s.tx || 0, s.ty || 0); }
      if (e.clip && fr.clips && fr.clips[e.clip]) { const c = fr.clips[e.clip], b = GS.bboxEl(e); if (b.x + b.w / 2 > c.x + c.w || b.x + b.w / 2 < c.x) return; }
      const tr = Math.round((1 - GS.clamp(s.op, 0, 1)) * 100);
      const nm = e._pname || ('!!' + e.id.replace(/[^A-Za-z0-9:_\-/]/g, '_').slice(0, 60));
      const line = (col, sw, dash) => (col && sw ? { color: hex(col), width: Math.max(0.25, sw * k / 2), dashType: dash === 'dot' ? 'sysDot' : (dash ? 'dash' : 'solid'), transparency: tr || undefined } : { type: 'none' });
      const fill = (col) => (col ? { color: hex(col), transparency: tr || undefined } : { type: 'none' });
      const merke = (art, name) => barr.push({ art, role: e0.role, name });
      if (['rect', 'circle', 'ellipse', 'line', 'poly', 'path'].includes(e.t)) merke('form');
      switch (e.t) {
        case 'rect': slide.addShape(e.rx ? S.roundRect : S.rect, { x: IN(X(e.x)), y: IN(Y(e.y)), w: IN(Math.max(0.5, e.w * k)), h: IN(Math.max(0.5, e.h * k)), fill: fill(e.fill), line: line(e.stroke, e.sw, e.dash), rectRadius: e.rx ? IN(Math.min(e.rx, 0.499 * Math.max(0.5, Math.min(e.w, e.h))) * k) || undefined : undefined, objectName: nm }); break; /* Radius in Zoll, höchstens die halbe Höhe: Größere Werte zeichnen manche Programme verzerrt */
        case 'circle': slide.addShape(S.ellipse, { x: IN(X(e.cx - e.r)), y: IN(Y(e.cy - e.r)), w: IN(2 * e.r * k), h: IN(2 * e.r * k), fill: fill(e.fill), line: line(e.stroke, e.sw, e.dash), objectName: nm }); break;
        case 'ellipse': slide.addShape(S.ellipse, { x: IN(X(e.cx - e.rx)), y: IN(Y(e.cy - e.ry)), w: IN(2 * e.rx * k), h: IN(2 * e.ry * k), fill: fill(e.fill), line: line(e.stroke, e.sw, e.dash), objectName: nm }); break;
        case 'line': case 'poly': {
          const pts = (e.t === 'line' ? [[e.x1, e.y1], [e.x2, e.y2]] : e.pts.concat(e.closed && !e.fill ? [e.pts[0]] : [])).map((p) => [X(p[0]), Y(p[1])]);
          const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), bx = GS.min(xs), by = GS.min(ys), bw = Math.max(0.5, GS.max(xs) - bx), bh = Math.max(0.5, GS.max(ys) - by);
          const ln = line(e.stroke, e.sw, e.dash); if (e.arrow === 'end' || e.arrow === 'both') ln.endArrowType = 'triangle'; if (e.arrow === 'start' || e.arrow === 'both') ln.beginArrowType = 'triangle';
          if (pts.length === 2 && !e.fill) { const lo = { x: IN(bx), y: IN(by), w: IN(bw), h: IN(bh), line: ln, objectName: nm }; if (pts[1][0] < pts[0][0]) lo.flipH = true; if (pts[1][1] < pts[0][1]) lo.flipV = true; slide.addShape(S.line, lo); break; }
          const P = pts.map((p, i) => { const o = { x: IN(p[0] - bx), y: IN(p[1] - by) }; if (i === 0) o.moveTo = true; return o; }); if (e.fill) P.push({ close: true });
          slide.addShape(S.custGeom, { x: IN(bx), y: IN(by), w: IN(bw), h: IN(bh), points: P, fill: e.fill ? fill(e.fill) : { type: 'none' }, line: e.stroke ? ln : { type: 'none' }, objectName: nm });
          break;
        }
        case 'path': {
          const segs = e.segs.map((sg) => sg.map((v, i) => (i === 0 ? v : (i % 2 ? X(v) : Y(v)))));
          const b = GS.P.bbox(segs); const P = [];
          segs.forEach((sg) => { if (sg[0] === 'M') P.push({ x: IN(sg[1] - b.x), y: IN(sg[2] - b.y), moveTo: true }); else if (sg[0] === 'L') P.push({ x: IN(sg[1] - b.x), y: IN(sg[2] - b.y) }); else if (sg[0] === 'C') P.push({ x: IN(sg[5] - b.x), y: IN(sg[6] - b.y), curve: { type: 'cubic', x1: IN(sg[1] - b.x), y1: IN(sg[2] - b.y), x2: IN(sg[3] - b.x), y2: IN(sg[4] - b.y) } }); else if (sg[0] === 'Z') P.push({ close: true }); });
          const f = e.fill ? { color: hex(e.fill), transparency: Math.round((1 - (e.fillOp != null ? e.fillOp : 1) * s.op) * 100) } : { type: 'none' };
          slide.addShape(S.custGeom, { x: IN(b.x), y: IN(b.y), w: IN(Math.max(0.5, b.w)), h: IN(Math.max(0.5, b.h)), points: P, fill: f, line: line(e.stroke, e.sw, e.dash), objectName: nm });
          break;
        }
        case 'text': {
          const lines = GS.textLines(e, s); const size = e.size * k / 2;
          const runs = lines.map((l, i) => ({ text: l === '' ? ' ' : l, options: { breakLine: i < lines.length - 1 } }));
          const to = { x: IN(X(e.x)), y: IN(Y(e.y)), w: IN(e.w * k * 1.04 + 2), h: IN(Math.max(e.h * k, size * 2 * e.lh)), margin: 0, inset: 0, fontFace: Th.font.face(e.weight), bold: Th.font.bold(e.weight), fontSize: Math.round(size * 10) / 10, color: hex(e.color), transparency: tr || undefined,
            align: e.align || 'left', valign: e.va === 'middle' ? 'middle' : e.va === 'bottom' ? 'bottom' : 'top', lineSpacingMultiple: Math.round(e.lh / 1.2 * 100) / 100, isTextBox: true, wrap: true, objectName: nm, lang };
          if (e.fill) to.fill = { color: hex(e.fill) };
          if (e.align === 'right') to.x = IN(X(e.x) - e.w * k * 0.04 - 2); else if (e.align === 'center') to.x = IN(X(e.x) - e.w * k * 0.02 - 1);
          /* Zahlen und kurze Beschriftungen nie umbrechen: Fehlt die Schrift beim Empfänger, ist die Ersatzschrift oft breiter, und aus „11“ würden zwei Zeilen.
             Der Rahmen bekommt zusätzlich etwas Luft, weil manche Programme die Angabe „nicht umbrechen“ übergehen; bei Texten mit Hintergrund bliebe er sichtbar */
          if (lines.length === 1 && lines[0].length <= 24 && e.id !== 'titel' && e.id !== 'untertitel') {
            to.wrap = false; if (!e.fill) { const luft = IN(size * 2 * 0.7); to.w += luft; if (e.align === 'right') to.x -= luft; else if (e.align === 'center') to.x -= luft / 2; }
          }
          slide.addText(runs, to); merke('text');
          break;
        }
        case 'icon': { const uri = GS.iconDataUri(e.ref, Th, e.color, 256); if (uri) { slide.addImage({ data: uri, x: IN(X(e.x)), y: IN(Y(e.y)), w: IN(e.s * k), h: IN(e.s * k), altText: symbol, objectName: nm, transparency: tr || undefined }); merke('symbol', symbol + ': ' + E.symbolName(e.ref)); } break; }
        case 'image': slide.addImage({ data: e.src, x: IN(X(e.x)), y: IN(Y(e.y)), w: IN(e.w * k), h: IN(e.h * k), sizing: { type: 'contain', w: IN(e.w * k), h: IN(e.h * k) }, altText: tg('Bild'), objectName: nm }); merke('bild', e.alt || tg('Bild')); break;
      }
    });
    /* ohne sichtbaren Aussage-Titel (Rahmen „Nur Grafik“): Titel oberhalb der Folie, unsichtbar in der Präsentation, lesbar für
       Screenreader, Gliederung und Folienliste */
    if (!barr.some((x) => x.art === 'text' && x.role === 'titel') && opt && opt.titel) {
      slide.addText(opt.titel, { x: 0, y: IN(-72), w: IN(1200), h: IN(56), margin: 0, fontFace: Th.font.face(400), fontSize: 12, color: hex(Th.c.text), align: 'left', valign: 'top', isTextBox: true, wrap: true, objectName: (opt.morph ? '!!' : '') + 'titel_verdeckt', lang });
      barr.push({ art: 'text', titel: true });
    }
    return barr;
  };
  /* ---------------------------------------------------------------- PPTX-Animation auf einer Folie
     Jeder Schritt wird zu einer Klickgruppe mit nativen PowerPoint-Effekten. Zeiten, Reihenfolge und Verzögerungen
     stammen aus derselben Zeitfunktion wie Vorschau und Video. Bewegungen werden als Animationspfad mit Skalierung
     abgebildet, Inhaltswechsel als Überblendung zweier Formen, Hervorhebungen als Transparenz der übrigen Elemente. */
  E.RAHMEN_ROLLEN = { titel: 1, untertitel: 1, quelle: 1, fussnote: 1, kennz: 1, vermerk: 1 };
  E.mitte = (e) => { const b = GS.bboxEl(e); return [b.x + b.w / 2, b.y + b.h / 2, b.w, b.h]; };
  E.gleichAussehen = (a, b) => a.t === b.t && a.fill === b.fill && a.stroke === b.stroke && a.color === b.color && (a.op == null ? 1 : a.op) === (b.op == null ? 1 : b.op) && a.sw === b.sw && a.ref === b.ref && a.src === b.src &&
    (a.t !== 'text' || ((a.lines || []).join('\n') === (b.lines || []).join('\n') && Math.abs(a.size - b.size) < 0.01 && a.weight === b.weight));
  /* Darf ein Zustandswechsel als Bewegung (Pfad und Skalierung) laufen? */
  E.bewegbar = (a, b) => {
    if (!E.gleichAussehen(a, b)) return false;
    if (['rect', 'circle', 'ellipse', 'icon', 'image'].includes(a.t)) { const p = E.mitte(a), q = E.mitte(b); return p[2] >= 4 && p[3] >= 4 && q[2] >= 1 && q[3] >= 1; }
    if (a.t === 'text') { const p = E.mitte(a), q = E.mitte(b); return Math.abs(p[2] - q[2]) < 1 && Math.abs(p[3] - q[3]) < 1; }
    if (a.t === 'line') return Math.abs((a.x2 - a.x1) - (b.x2 - b.x1)) < 0.5 && Math.abs((a.y2 - a.y1) - (b.y2 - b.y1)) < 0.5;
    if (a.t === 'poly' && a.pts.length === b.pts.length) { const dx = b.pts[0][0] - a.pts[0][0], dy = b.pts[0][1] - a.pts[0][1]; return a.pts.every((p, i) => Math.abs(b.pts[i][0] - p[0] - dx) < 0.5 && Math.abs(b.pts[i][1] - p[1] - dy) < 0.5); }
    return false;
  };
  E.gleich = (a, b) => E.gleichAussehen(a, b) && JSON.stringify(GS.bboxEl(a)) === JSON.stringify(GS.bboxEl(b)) && JSON.stringify(a.pts || a.segs || null) === JSON.stringify(b.pts || b.segs || null);
  /* Eintrittseffekt aus dem Effekt des Studios ableiten */
  E.eintritt = (e, ef) => {
    const richt = (ori) => ({ links: ['wipe(right)', 8], rechts: ['wipe(left)', 2], oben: ['wipe(down)', 1], unten: ['wipe(up)', 4] })[ori] || ['wipe(right)', 8];
    switch (ef) {
      case 'sofort': return { art: 'erscheinen' };
      case 'wachsen': { const o = e.ori || 'mitte'; if (o === 'mitte') return { art: 'zoom', v0: e.wvon != null ? e.wvon : 0.4 }; const r = richt(o); return { art: 'wischen', filter: r[0], sub: r[1] }; }
      case 'aufdecken': { const r = richt(e.ori || 'links'); return { art: 'wischen', filter: r[0], sub: r[1] }; }
      case 'gleiten': return { art: 'gleiten', ori: e.ori || 'unten' };
      case 'pfad': return { art: 'pfad' };
      case 'zeichnen': {
        if (e.t === 'circle' || e.rad) return { art: 'rad' };
        const pts = e.t === 'line' ? [[e.x1, e.y1], [e.x2, e.y2]] : e.t === 'poly' ? e.pts : e.t === 'path' ? GS.P.pts(e.segs) : null;
        if (!pts || pts.length < 2) return { art: 'wischen', filter: 'wipe(right)', sub: 8 };
        const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1];
        const r = Math.abs(dx) >= Math.abs(dy) ? richt(dx >= 0 ? 'links' : 'rechts') : richt(dy >= 0 ? 'oben' : 'unten');
        return { art: 'wischen', filter: r[0], sub: r[1] };
      }
      default: return { art: 'blende' };
    }
  };
  /* Szene in Formen (Startzustand) und Animationsliste übersetzen */
  E.animPlan = (sz, g, o) => {
    const z = new GS.Zeitplan(sz, { tempo: g.anim && g.anim.tempo, halten: g.anim && g.anim.halten, reduziert: false });
    const N = z.N, tf = z.tf, items = [], an = [];
    let lfd = 0;
    const name = (e, v) => 'gs' + (++lfd) + '_' + String(e.id).replace(/[^A-Za-z0-9:_\-]/g, '_').slice(0, 40) + (v ? '_v' + v : '');
    const statisch0 = o.start === 'statisch';
    const ms = (s) => Math.max(1, Math.round(s * 1000));
    /* Bewegungspfade zählen in Anteilen der Folie; bei einem Folienanteil ist die Folie größer als die Szene */
    const FW = o.folie ? o.folie.W / o.folie.s : sz.W, FH = o.folie ? o.folie.H / o.folie.s : sz.H;
    sz.els.forEach((e0) => {
      if (e0.hit) return;
      const inf = z.info.get(e0.id); if (!inf) return;
      const st = inf.st;
      const S0 = Object.assign({}, GS.mitVarianten(e0, st)); delete S0.zv;
      const kopien = [];
      const neu = (e, von, eintritt) => { const c = { e: Object.assign({}, e, { _pname: name(e0, kopien.length), _orig: e0.id }), von, bis: Infinity, off: [0, 0], skal: [1, 1] }; kopien.push(c); items.push({ e: c.e, s: { op: c.e.op == null ? 1 : c.e.op, tx: 0, ty: 0, sx: 1, sy: 1, hl: 0 } }); if (eintritt) an.push(Object.assign({ name: c.e._pname, k: von }, eintritt)); return c; };
      /* Eintritt; „Pfad entlanglaufen“: kurzes Einblenden und gleichzeitig ein Animationspfad vom ersten zum letzten Punkt.
         Danach steht das Element am Ende des Pfads (wie im Studio); spätere Zustände werden um denselben Versatz verschoben. */
      const rahmen = E.RAHMEN_ROLLEN[e0.role];
      const ohne = (st === 0 && (statisch0 || rahmen)) || (rahmen && st === 0);
      const pf = inf.ef === 'pfad' ? (S0.pfad || e0.pfad) : null, mitPfad = !!(pf && pf.length > 1);
      const versatz = mitPfad ? [pf[pf.length - 1][0] - pf[0][0], pf[pf.length - 1][1] - pf[0][1]] : null;
      const versetzt = (e) => { if (!versatz) return e; const v = GS.clone(e); GS.verschieben(v, versatz[0], versatz[1]); return v; };
      let ein = null, pfad = null;
      if (!ohne) {
        const x = E.eintritt(S0, inf.ef);
        ein = Object.assign({ klasse: 'entr', delay: Math.round(inf.delay * 1000), dur: ms(inf.dur) }, x);
        if (x.art === 'pfad') {
          ein.art = 'blende';
          if (mitPfad) { ein.dur = ms(inf.dur / 6); pfad = pf.map((p) => [(p[0] - pf[0][0]) / FW, (p[1] - pf[0][1]) / FH]); }
        }
      }
      /* ohne Eintritt (Ausgangslage steht) gleich am Ende des Pfads */
      let c = neu(ohne ? versetzt(S0) : S0, st, ein);
      if (pfad) { const ende = pfad[pfad.length - 1]; an.push({ name: c.e._pname, k: st, klasse: 'path', art: 'bewegen', pfad, von: [0, 0], nach: ende.slice(), delay: ein.delay, dur: ms(inf.dur) }); c.off = ende.slice(); }
      /* Zustandswechsel */
      const keys = Object.keys(e0.zv || {}).map(Number).filter((k) => k > st && k < N).sort((a, b) => a - b);
      let vorher = versetzt(S0);
      keys.forEach((k) => {
        const jetzt0 = Object.assign({}, GS.mitVarianten(e0, k)); delete jetzt0.zv;
        const jetzt = versetzt(jetzt0);
        if (E.gleich(vorher, jetzt)) return;
        const d = Math.round((e0.zvdl || 0) * tf * 1000), dur = ms(0.95 * tf);
        if (E.bewegbar(vorher, jetzt)) {
          const p0 = E.mitte(c.e), p1 = E.mitte(jetzt);
          const off1 = [(p1[0] - p0[0]) / FW, (p1[1] - p0[1]) / FH];
          const sk1 = [p0[2] > 0 ? p1[2] / p0[2] : 1, p0[3] > 0 ? p1[3] / p0[3] : 1];
          if (Math.abs(off1[0] - c.off[0]) > 1e-5 || Math.abs(off1[1] - c.off[1]) > 1e-5) an.push({ name: c.e._pname, k, klasse: 'path', art: 'bewegen', von: c.off.slice(), nach: off1, delay: d, dur });
          if (Math.abs(sk1[0] - c.skal[0]) > 1e-4 || Math.abs(sk1[1] - c.skal[1]) > 1e-4) an.push({ name: c.e._pname, k, klasse: 'emph', art: 'skalieren', von: c.skal.slice(), nach: sk1, delay: d, dur });
          c.off = off1; c.skal = sk1;
        } else {
          an.push({ name: c.e._pname, k, klasse: 'exit', art: 'blende', delay: d, dur: ms(0.5 * tf) });
          c.bis = k;
          c = neu(jetzt, k, { klasse: 'entr', art: 'blende', delay: d, dur });
        }
        vorher = jetzt;
      });
      /* Austritt */
      if (e0.aus != null && e0.aus > st && e0.aus < N) { an.push({ name: c.e._pname, k: e0.aus, klasse: 'exit', art: 'blende', delay: 0, dur: ms(0.5 * tf) }); c.bis = e0.aus; }
      /* Hervorhebung: übrige Elemente abblenden und wieder aufhellen */
      if (e0.dim !== false) kopien.forEach((kk) => {
        let war = false; const op = kk.e.op == null ? 1 : kk.e.op;
        for (let k = kk.von; k < Math.min(N, kk.bis); k++) {
          const h = z.hebeSet[k]; const gedimmt = !!(h && h.dimm && !h.set.has(e0.id));
          if (gedimmt !== war) an.push({ name: kk.e._pname, k, klasse: 'emph', art: 'deckkraft', wert: GS.round(gedimmt ? op * 0.28 : op, 3), delay: 0, dur: ms(0.45 * tf) });
          war = gedimmt;
        }
      });
    });
    return { items, an, z, N };
  };
  /* Zeitregler als Schrittfolge: jede Periode wird ein Schritt, gleiche Kennungen wechseln ihren Zustand */
  E.periodenAlsSzene = (P) => {
    const N = P.length, map = new Map(), order = [];
    P.forEach((p, k) => p.szene.els.forEach((e) => { let m = map.get(e.id); if (!m) { m = { first: k, s: {} }; map.set(e.id, m); order.push(e.id); } m.s[k] = e; }));
    const els = order.map((id) => {
      const m = map.get(id), base = GS.clone(m.s[m.first]); delete base.zv; base.st = m.first; delete base.aus;
      if (m.first > 0) { base.ef = 'einblenden'; base.ord = 0; base.dl = 0; }
      for (let k = m.first + 1; k < N; k++) {
        const cur = m.s[k]; if (!cur) { base.aus = k; break; }
        const c = GS.clone(cur); delete c.zv; delete c.st; delete c.ord; delete c.dl; delete c.ef; delete c.aus; delete c._sig;
        (base.zv = base.zv || {})[k] = c;
      }
      return base;
    });
    const last = P[N - 1].szene;
    return Object.assign({}, last, { els, steps: P.map((p) => ({ titel: String(p.periode), text: '', notiz: '', halten: null, hebe: null, dimm: false, kamera: null })), clips: {} });
  };
  /* Zeitsteuerung (p:timing) aus der Animationsliste */
  E.zeitXml = (an, spids, N, start, Z) => {
    let id = 2; const nid = () => ++id;
    const tg = (sp) => '<p:tgtEl><p:spTgt spid="' + sp + '"/></p:tgtEl>';
    const val = (v) => (typeof v === 'number' ? '<p:fltVal val="' + GS.round(v, 5) + '"/>' : '<p:strVal val="' + v + '"/>');
    const vis = (sp, v, d) => '<p:set><p:cBhvr><p:cTn id="' + nid() + '" dur="1" fill="hold"><p:stCondLst><p:cond delay="' + (d || 0) + '"/></p:stCondLst></p:cTn>' + tg(sp) + '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="' + v + '"/></p:to></p:set>';
    const eff = (sp, tr, filter, dur) => '<p:animEffect transition="' + tr + '" filter="' + filter + '"><p:cBhvr><p:cTn id="' + nid() + '" dur="' + dur + '"/>' + tg(sp) + '</p:cBhvr></p:animEffect>';
    const anim = (sp, attr, a, b, dur, add) => '<p:anim calcmode="lin" valueType="num"><p:cBhvr' + (add ? ' additive="base"' : '') + '><p:cTn id="' + nid() + '" dur="' + dur + '" fill="hold"/>' + tg(sp) + '<p:attrNameLst><p:attrName>' + attr + '</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val>' + val(a) + '</p:val></p:tav><p:tav tm="100000"><p:val>' + val(b) + '</p:val></p:tav></p:tavLst></p:anim>';
    const pct = (v) => Math.round(v * 100000);
    /* ein Effekt als p:par; Kennung des Effekts wird vor den Kindern vergeben */
    const effekt = (a, sp, nodeType) => {
      const eid = nid(); let pid = 10, cls = a.klasse, sub = 0, kinder = '', extra = '';
      const d = a.dur;
      if (cls === 'entr') {
        switch (a.art) {
          case 'erscheinen': pid = 1; kinder = vis(sp, 'visible'); break;
          case 'wischen': pid = 22; sub = a.sub; kinder = vis(sp, 'visible') + eff(sp, 'in', a.filter, d); break;
          case 'rad': pid = 21; sub = 1; kinder = vis(sp, 'visible') + eff(sp, 'in', 'wheel(1)', d); break;
          case 'zoom': pid = 53; sub = 16; kinder = vis(sp, 'visible') + anim(sp, 'ppt_w', a.v0 > 0 ? '#ppt_w*' + GS.round(a.v0, 3) : 0, '#ppt_w', d) + anim(sp, 'ppt_h', a.v0 > 0 ? '#ppt_h*' + GS.round(a.v0, 3) : 0, '#ppt_h', d) + eff(sp, 'in', 'fade', d); break;
          case 'gleiten': { pid = 42; const o = a.ori; const ax = o === 'links' ? '#ppt_x-.02' : o === 'rechts' ? '#ppt_x+.02' : '#ppt_x', ay = o === 'oben' ? '#ppt_y-.026' : (o === 'links' || o === 'rechts') ? '#ppt_y' : '#ppt_y+.026'; kinder = vis(sp, 'visible') + eff(sp, 'in', 'fade', d) + anim(sp, 'ppt_x', ax, '#ppt_x', d, true) + anim(sp, 'ppt_y', ay, '#ppt_y', d, true); break; }
          default: pid = 10; kinder = vis(sp, 'visible') + eff(sp, 'in', 'fade', d);
        }
      } else if (cls === 'exit') { pid = 10; kinder = eff(sp, 'out', 'fade', d) + vis(sp, 'hidden', Math.max(0, d - 1)); }
      else if (cls === 'path') {
        pid = 0; extra = ' accel="50000" decel="50000"';
        const p = a.pfad ? a.pfad : [a.von, a.nach];
        const pfad = p.map((q, i) => (i ? 'L ' : 'M ') + GS.round(q[0], 5) + ' ' + GS.round(q[1], 5)).join(' ') + ' E';
        kinder = '<p:animMotion origin="layout" path="' + pfad + '" pathEditMode="relative" ptsTypes="' + 'A'.repeat(p.length) + '"><p:cBhvr><p:cTn id="' + nid() + '" dur="' + d + '" fill="hold"/>' + tg(sp) + '<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr></p:animMotion>';
      } else if (a.art === 'skalieren') { pid = 6; extra = ' accel="50000" decel="50000"'; kinder = '<p:animScale><p:cBhvr><p:cTn id="' + nid() + '" dur="' + d + '" fill="hold"/>' + tg(sp) + '</p:cBhvr><p:from x="' + pct(a.von[0]) + '" y="' + pct(a.von[1]) + '"/><p:to x="' + pct(a.nach[0]) + '" y="' + pct(a.nach[1]) + '"/></p:animScale>'; }
      else { pid = 9; kinder = '<p:set><p:cBhvr><p:cTn id="' + nid() + '" dur="' + d + '" fill="hold"/>' + tg(sp) + '<p:attrNameLst><p:attrName>style.opacity</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="' + a.wert + '"/></p:to></p:set><p:animEffect transition="out" filter="image" prLst="opacity: ' + a.wert + ' "><p:cBhvr rctx="IE"><p:cTn id="' + nid() + '" dur="' + d + '" fill="hold"/>' + tg(sp) + '</p:cBhvr></p:animEffect>'; }
      return '<p:par><p:cTn id="' + eid + '" presetID="' + pid + '" presetClass="' + cls + '" presetSubtype="' + sub + '"' + extra + ' fill="hold" nodeType="' + nodeType + '"><p:stCondLst><p:cond delay="' + Math.max(0, Math.round(a.delay || 0)) + '"/></p:stCondLst><p:childTnLst>' + kinder + '</p:childTnLst></p:cTn></p:par>';
    };
    const jeSchritt = GS.range(N).map((k) => an.filter((a) => a.k === k && spids[a.name] != null));
    const innen = (liste, erster, delay) => { const pid = nid(); return '<p:par><p:cTn id="' + pid + '" fill="hold"><p:stCondLst><p:cond delay="' + delay + '"/></p:stCondLst><p:childTnLst>' + liste.map((a, i) => effekt(a, spids[a.name], i === 0 ? erster : 'withEffect')).join('') + '</p:childTnLst></p:cTn></p:par>'; };
    const aussen = (inhalt, auto) => { const pid = nid(); return '<p:par><p:cTn id="' + pid + '" fill="hold"><p:stCondLst><p:cond delay="indefinite"/>' + (auto ? '<p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>' : '') + '</p:stCondLst><p:childTnLst>' + inhalt() + '</p:childTnLst></p:cTn></p:par>'; };
    const gruppen = []; const klicks = [];
    if (start === 'auto') {
      const ks = GS.range(N).filter((k) => jeSchritt[k].length);
      if (ks.length) gruppen.push(aussen(() => ks.map((k) => innen(jeSchritt[k], 'afterEffect', Math.round(Z.startVon(k) * 1000))).join(''), true));
    } else {
      GS.range(N).forEach((k) => {
        if (!jeSchritt[k].length) return;
        const auto = k === 0;
        gruppen.push(aussen(() => innen(jeSchritt[k], auto ? 'afterEffect' : 'clickEffect', 0), auto));
        if (!auto) klicks.push(k);
      });
    }
    if (!gruppen.length) return { xml: '', klicks };
    const xml = '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>' + gruppen.join('') +
      '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
    return { xml, klicks };
  };
  /* Folie einfügen: Zeitsteuerung nach Übergang, vor Erweiterungen */
  E.einsetzen = (x, teil) => {
    if (x.indexOf('<p:extLst>') > x.indexOf('</p:clrMapOvr>') && x.lastIndexOf('<p:extLst>') > x.lastIndexOf('</p:cSld>')) { const i = x.lastIndexOf('<p:extLst>'); return x.slice(0, i) + teil + x.slice(i); }
    return x.replace('</p:sld>', () => teil + '</p:sld>');
  };
  E.ABLAUF = [['anim', 'Animation auf einer Folie (Klickfolge)'], ['morph', 'Je Schritt eine Folie mit Morph'], ['ende', 'Nur Endzustand']];
  /* Szene einer Grafik für PowerPoint: mit Zeitregler als Schritte; Kamerafahrt oder Schieber erzwingen Folgefolien mit Morph */
  E.pptxSzene = async (g, o, ablauf) => {
    let sz = await E.szene(g);
    const perioden = o.perioden !== false && g.perioden && g.perioden.an && GS.perioden(g).length > 1 && ablauf === 'anim';
    if (perioden) sz = E.periodenAlsSzene(await GS.resolvePerioden(g, { theme: A.p.meta.gestaltung, projekt: A.p }));
    const kamera = sz.steps.some((s) => s.kamera) || Object.keys(sz.clips || {}).some((c) => sz.clips[c].zv && Object.keys(sz.clips[c].zv).length);
    return { sz, kamera, art: ablauf === 'anim' && kamera ? 'morph' : ablauf };
  };
  /* Folienzahl vorab für den Dialog, gezählt wie in E.pptx: grafiken, folien, folge (Grafiken, die zu Folgefolien werden) */
  E.pptxFolien = async (o) => {
    const ablauf = o.ablauf || (o.schritte === false ? 'ende' : 'anim'), gs = E.ausgewaehlt(o.welche);
    let folien = 0, folge = 0;
    for (const g of gs) {
      try {
        const { sz, kamera, art } = await E.pptxSzene(g, o, ablauf);
        if (ablauf === 'anim' && kamera) folge++;
        folien += art === 'anim' ? 1 : E.frames(sz, art === 'morph' ? 'schritte' : 'ende').length;
      } catch (e) { folien++; }
    }
    return { grafiken: gs.length, folien, folge };
  };
  E.pptx = async (o) => {
    if (!(await E.warte(() => window.PptxGenJS && window.JSZip))) return A.toast(ui('Die PowerPoint-Bibliothek ist nicht verfügbar. Laden Sie die Seite neu und exportieren Sie erneut.'));
    const Th = T(), pptx = new PptxGenJS();
    const ablauf = o.ablauf || (o.schritte === false ? 'ende' : 'anim');
    const start = o.pstart === 'auto' || o.pstart === 'statisch' ? o.pstart : 'klick';
    const first = E.ausgewaehlt(o.welche)[0]; if (!first) return A.toast(ui('Keine Grafik zum Exportieren.'));
    /* Foliengröße nach der ersten Grafik; ein Folienanteil (halbe Folie …) steht an seinem Platz auf der ganzen Folie, der Rest bleibt frei */
    const fp0 = GS.folienPlatz(first), dim = fp0 ? { w: fp0.W, h: fp0.H } : GS.formatGr(first);
    /* PowerPoint kennt nur eine Foliengröße je Datei: Grafiken in anderem Format werden verkleinert oder vergrößert und mittig gesetzt */
    const lage = (g) => {
      const fp = GS.folienPlatz(g), gr = fp ? { w: fp.W, h: fp.H } : GS.formatGr(g), f = Math.min(dim.w / gr.w, dim.h / gr.h), titel = g.titel || E.modulName(g);
      if (!fp && gr.w === dim.w && gr.h === dim.h) return { titel };
      const s = f * (fp ? fp.s : 1);
      return { dx: (dim.w - gr.w * f) / 2 + (fp ? fp.x * f : 0), dy: (dim.h - gr.h * f) / 2 + (fp ? fp.y * f : 0), s, folie: { W: dim.w, H: dim.h, s }, titel };
    };
    pptx.defineLayout({ name: 'GS', width: E.IN(dim.w), height: E.IN(dim.h) }); pptx.layout = 'GS';
    pptx.author = A.p.meta.autor || ''; pptx.company = ''; pptx.title = A.p.meta.titel || ''; pptx.subject = GS.NAME;
    const morphFolien = [], animFolien = [], hinweise = [], lesbar = {};
    let nr = 0;
    /* Notizen in der Sprache der Grafiken */
    const notizen = (g, teile) => [].concat(teile, [tg('Darstellung: {m}', { m: E.modulName(g) }), g.quelle ? tg('Quelle: {q}', { q: E.quelle(g.quelle) }) : '', tg('Alternativtext: {a}', { a: GS.altText(g) })]).filter(Boolean).join('\n\n');
    const satz = (s) => (s && s.titel || '') + (s && s.text ? '. ' + s.text : '');
    for (const g of E.ausgewaehlt(o.welche)) {
      const { sz, kamera, art } = await E.pptxSzene(g, o, ablauf);
      if (ablauf === 'anim' && kamera) hinweise.push(E.kurz(g.titel || E.modulName(g), 40));
      if (art === 'anim') {
        const lg = lage(g), plan = E.animPlan(sz, g, { start, folie: lg.folie });
        const slide = pptx.addSlide(); nr++;
        lesbar[nr] = E.pptxLesbar(E.pptxFolie(pptx, slide, { W: sz.W, H: sz.H, bg: sz.bg, items: plan.items, kamera: null, clips: null }, Th, lg), g);
        animFolien.push({ nr, plan, sz, g });
        slide.addNotes('§NOTIZ' + nr + '§');
        continue;
      }
      const frs = E.frames(sz, art === 'morph' ? 'schritte' : 'ende');
      frs.forEach((fr, k) => {
        const slide = pptx.addSlide(); nr++;
        lesbar[nr] = E.pptxLesbar(E.pptxFolie(pptx, slide, fr, Th, Object.assign(lage(g), { morph: art === 'morph' })), g);
        const st = sz.steps[k] || {};
        slide.addNotes(notizen(g, [frs.length > 1 ? tg('Schritt {k} von {n}: {t}', { k: k + 1, n: frs.length, t: st.titel || '' }) : '', st.text || '']));
        if (art === 'morph' && k > 0) morphFolien.push(nr);
      });
    }
    let buf = await pptx.write({ outputType: 'arraybuffer' });
    const zip = await JSZip.loadAsync(buf);
    const th = zip.file('ppt/theme/theme1.xml');
    if (th) { let x = await th.async('string'); const tx = Th.themeXml; const scheme = '<a:clrScheme name="' + esc(Th.name) + '"><a:dk1><a:srgbClr val="' + tx.dk1 + '"/></a:dk1><a:lt1><a:srgbClr val="' + tx.lt1 + '"/></a:lt1><a:dk2><a:srgbClr val="' + tx.dk2 + '"/></a:dk2><a:lt2><a:srgbClr val="' + tx.lt2 + '"/></a:lt2>' + tx.acc.map((a, i) => '<a:accent' + (i + 1) + '><a:srgbClr val="' + a + '"/></a:accent' + (i + 1) + '>').join('') + '<a:hlink><a:srgbClr val="' + tx.hl + '"/></a:hlink><a:folHlink><a:srgbClr val="' + tx.fhl + '"/></a:folHlink></a:clrScheme>'; x = x.replace(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/, () => scheme); zip.file('ppt/theme/theme1.xml', x); }
    const morph = '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159"><p:transition spd="slow" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="900"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>';
    for (const n of morphFolien) {
      const f = zip.file('ppt/slides/slide' + n + '.xml'); if (!f) continue;
      let x = await f.async('string');
      if (x.indexOf('<p:transition') < 0) { x = x.indexOf('</p:clrMapOvr>') >= 0 ? x.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + morph) : x.replace('</p:cSld>', '</p:cSld>' + morph); zip.file('ppt/slides/slide' + n + '.xml', x); }
    }
    for (const [n, layout] of [['ppt/slideMasters/slideMaster1.xml', false], ['ppt/slideLayouts/slideLayout1.xml', true]]) { const f = zip.file(n); if (f) zip.file(n, E.pptxTitelfeld(await f.async('string'), dim, layout)); }
    let effekte = 0;
    for (const af of animFolien) {
      const f = zip.file('ppt/slides/slide' + af.nr + '.xml'); if (!f) continue;
      let x = await f.async('string');
      const spids = {}; x.replace(/<p:cNvPr id="(\d+)" name="([^"]*)"/g, (m, i, n) => { spids[n] = +i; return m; });
      const zx = E.zeitXml(af.plan.an, spids, af.plan.N, start, af.plan.z);
      if (zx.xml) { x = E.einsetzen(x, zx.xml); zip.file('ppt/slides/slide' + af.nr + '.xml', x); effekte += af.plan.an.filter((a) => spids[a.name] != null).length; }
      /* Notizen: Klickfolge mit Bildunterschriften */
      const st = af.sz.steps;
      const folge = start === 'auto' ? [tg('Die Animation läuft nach dem Folienstart automatisch ab ({d} s).', { d: GS.fmt(af.plan.z.dauer, 1) })].concat(st.map((s, k) => GS.fmt(af.plan.z.startVon(k), 1) + ' s: ' + satz(s)))
        : [tg(start === 'statisch' ? 'Beim Folienstart steht die Ausgangslage: {t}' : 'Beim Folienstart baut sich die Ausgangslage auf: {t}', { t: satz(st[0]) })].concat(zx.klicks.map((k, i) => tg('Klick {n}: {t}', { n: i + 1, t: satz(st[k]) })));
      const nf = Object.keys(zip.files).filter((p) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(p));
      for (const p of nf) { const nfile = zip.file(p); let nx = await nfile.async('string'); if (nx.indexOf('§NOTIZ' + af.nr + '§') >= 0) { const txt = notizen(af.g, folge); const absatz = txt.split('\n').map((l) => esc(l)).join('</a:t></a:r></a:p><a:p><a:r><a:rPr lang="' + E.lang() + '" dirty="0"/><a:t>'); nx = nx.replace('§NOTIZ' + af.nr + '§', () => absatz); zip.file(p, nx); break; } }
    }
    /* Titel, Alternativtext und Namen; nach der Zeitsteuerung, weil diese die Formen über ihren technischen Namen findet. Auf Folgefolien
       bleiben die Namen, denn daran erkennt der Morph-Übergang gleiche Formen. */
    const morphe = new Set(morphFolien.concat(morphFolien.map((n) => n - 1)));
    for (const n of Object.keys(lesbar)) { const p = 'ppt/slides/slide' + n + '.xml', f = zip.file(p); if (f) zip.file(p, E.pptxLesbarXml(await f.async('string'), lesbar[n], !morphe.has(+n))); }
    /* Notizen in der Sprache der Grafiken auszeichnen (PptxGenJS schreibt dort immer en-US) */
    if (E.lang() !== 'en-US') for (const pn of Object.keys(zip.files).filter((x) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(x))) { const nx = await zip.file(pn).async('string'); if (nx.indexOf('lang="en-US"') >= 0) zip.file(pn, nx.replace(/lang="en-US"/g, 'lang="' + E.lang() + '"')); }
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    A.download(blob, o.welche !== 'aktuell' ? E.pname('', '.pptx') : E.gname(A.g(), '', '.pptx'));
    const teile = [GS.tn(nr, '1 Folie', '{n} Folien')].concat(animFolien.length ? [GS.tn(effekte, '1 Animationseffekt', '{n} Animationseffekte', { n: E.zahlUI(effekte, 0) })] : [], morphFolien.length ? [ui('Morph-Übergänge')] : []).join(', ');
    A.toast(hinweise.length ? ui('PPTX exportiert ({teile}). Mit Kamerafahrt oder Schieber als Folgefolien: {liste}', { teile, liste: hinweise.join(', ') }) : ui('PPTX exportiert ({teile})', { teile }));
    E._letzte = { folien: nr, effekte, anim: animFolien.length, morph: morphFolien.length };
    return blob;
  };

  /* ---------------------------------------------------------------- draw.io */
  E.drawioSeite = (fr, Th, name) => {
    const k = 0.5, X = (v) => Math.round(v * k * 10) / 10, cells = []; let id = 2;
    const st = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([a, v]) => a + '=' + v).join(';') + ';';
    const vertexIds = new Map();
    const svgImg = (e) => { const b = GS.bboxEl(e), m = (e.sw || 0) + 2; const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + (b.w + 2 * m) + '" height="' + (b.h + 2 * m) + '" viewBox="' + (b.x - m) + ' ' + (b.y - m) + ' ' + (b.w + 2 * m) + ' ' + (b.h + 2 * m) + '">' + GS.SVG.inner(e, { op: 1, hl: 0 }, Th, {}) + '</svg>'; return { b: { x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m }, uri: 'data:image/svg+xml,' + btoa(unescape(encodeURIComponent(svg))) }; };
    fr.items.forEach((it) => {
      const e = it.e, s = it.s; if (e.hit || s.op < 0.05) return;
      const op = Math.round(GS.clamp(s.op, 0, 1) * 100), cid = 'c' + (id++);
      const geo = (x, y, w, h) => '<mxGeometry x="' + X(x) + '" y="' + X(y) + '" width="' + Math.max(1, X(w)) + '" height="' + Math.max(1, X(h)) + '" as="geometry"/>';
      const kind = e.sem && e.sem.kind;
      switch (e.t) {
        case 'rect': cells.push('<mxCell id="' + cid + '" value="" style="' + st({ rounded: e.rx ? 1 : 0, arcSize: e.rx ? Math.round(e.rx / Math.max(1, Math.min(e.w, e.h)) * 100) : null, whiteSpace: 'wrap', html: 1, fillColor: e.fill || 'none', strokeColor: e.stroke && e.sw ? e.stroke : 'none', strokeWidth: e.sw ? GS.round(e.sw * k, 1) : null, dashed: e.dash ? 1 : null, opacity: op < 100 ? op : null, container: kind === 'container' ? 1 : null }) + '" vertex="1" parent="1">' + geo(e.x, e.y, e.w, e.h) + '</mxCell>'); if (kind === 'knoten' || kind === 'container') vertexIds.set(e.sem.id, cid); break;
        case 'circle': case 'ellipse': { const rx = e.t === 'circle' ? e.r : e.rx, ry = e.t === 'circle' ? e.r : e.ry; cells.push('<mxCell id="' + cid + '" value="" style="' + st({ ellipse: '', whiteSpace: 'wrap', html: 1, fillColor: e.fill || 'none', strokeColor: e.stroke && e.sw ? e.stroke : 'none', strokeWidth: e.sw ? GS.round(e.sw * k, 1) : null, opacity: op < 100 ? op : null }) + '" vertex="1" parent="1">' + geo(e.cx - rx, e.cy - ry, 2 * rx, 2 * ry) + '</mxCell>'); if (kind === 'knoten') vertexIds.set(e.sem.id, cid); break; }
        case 'text': { const lines = GS.textLines(e, s); cells.push('<mxCell id="' + cid + '" value="' + esc(lines.join('\n')) + '" style="' + st({ text: '', html: 0, whiteSpace: 'wrap', align: e.align === 'center' ? 'center' : e.align === 'right' ? 'right' : 'left', verticalAlign: e.va === 'middle' ? 'middle' : e.va === 'bottom' ? 'bottom' : 'top', spacing: 0, fontFamily: Th.font.face(e.weight).replace(/ SemiBold| Medium/, ''), fontSize: GS.round(e.size * k, 1), fontStyle: Th.font.bold(e.weight) || e.weight >= 600 ? 1 : 0, fontColor: e.color, fillColor: e.fill || 'none', strokeColor: 'none', opacity: op < 100 ? op : null }) + '" vertex="1" parent="1">' + geo(e.x, e.y, e.w * 1.03, e.h) + '</mxCell>'); break; }
        case 'icon': { const uri = GS.iconDataUri(e.ref, Th, e.color, 128); if (uri) cells.push('<mxCell id="' + cid + '" value="" style="' + st({ shape: 'image', html: 1, verticalLabelPosition: 'bottom', imageAspect: 0, aspect: 'fixed', image: uri.replace(';base64', '') }) + '" vertex="1" parent="1">' + geo(e.x, e.y, e.s, e.s) + '</mxCell>'); break; }
        case 'line': case 'poly': {
          if (e.t === 'poly' && e.fill) { const im = svgImg(e); cells.push('<mxCell id="' + cid + '" value="" style="' + st({ shape: 'image', html: 1, imageAspect: 0, image: im.uri.replace(';base64', ''), opacity: op < 100 ? op : null }) + '" vertex="1" parent="1">' + geo(im.b.x, im.b.y, im.b.w, im.b.h) + '</mxCell>'); break; }
          const pts = e.t === 'line' ? [[e.x1, e.y1], [e.x2, e.y2]] : e.pts.concat(e.closed ? [e.pts[0]] : []);
          const src = e.sem && e.sem.kind === 'kante' ? vertexIds.get(e.sem.von) : null, tgt = e.sem && e.sem.kind === 'kante' ? vertexIds.get(e.sem.nach) : null;
          const style = st({ edgeStyle: pts.length > 2 ? 'orthogonalEdgeStyle' : 'none', rounded: 0, html: 1, endArrow: e.arrow === 'end' || e.arrow === 'both' ? 'block' : 'none', startArrow: e.arrow === 'start' || e.arrow === 'both' ? 'block' : 'none', endFill: 1, strokeColor: e.stroke || '#686868', strokeWidth: GS.round((e.sw || 2) * k, 1), dashed: e.dash ? 1 : null, opacity: op < 100 ? op : null });
          const wp = pts.slice(1, -1).map((p) => '<mxPoint x="' + X(p[0]) + '" y="' + X(p[1]) + '"/>').join('');
          cells.push('<mxCell id="' + cid + '" value="" style="' + style + '" edge="1" parent="1"' + (src ? ' source="' + src + '"' : '') + (tgt ? ' target="' + tgt + '"' : '') + '><mxGeometry relative="1" as="geometry"><mxPoint x="' + X(pts[0][0]) + '" y="' + X(pts[0][1]) + '" as="sourcePoint"/><mxPoint x="' + X(pts[pts.length - 1][0]) + '" y="' + X(pts[pts.length - 1][1]) + '" as="targetPoint"/>' + (wp ? '<Array as="points">' + wp + '</Array>' : '') + '</mxGeometry></mxCell>');
          break;
        }
        case 'path': case 'image': { const im = e.t === 'image' ? { b: { x: e.x, y: e.y, w: e.w, h: e.h }, uri: e.src } : svgImg(e); cells.push('<mxCell id="' + cid + '" value="" style="' + st({ shape: 'image', html: 1, imageAspect: 0, image: im.uri.replace(';base64', ''), opacity: op < 100 ? op : null }) + '" vertex="1" parent="1">' + geo(im.b.x, im.b.y, im.b.w, im.b.h) + '</mxCell>'); break; }
      }
    });
    return '<diagram id="' + GS.uid('d') + '" name="' + esc(name) + '"><mxGraphModel dx="0" dy="0" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="' + X(fr.W) + '" pageHeight="' + X(fr.H) + '" background="' + fr.bg + '" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>' + cells.join('') + '</root></mxGraphModel></diagram>';
  };
  E.drawio = async (o) => {
    const Th = T(), seiten = [];
    for (const g of E.ausgewaehlt(o.welche)) {
      const sz = await E.szene(g), frs = E.frames(sz, o.schritte ? 'schritte' : 'ende');
      frs.forEach((fr, k) => seiten.push(E.drawioSeite(fr, Th, Array.from(g.titel || E.modulName(g)).slice(0, 50).join('') + (frs.length > 1 ? '  ·  ' + tg('Schritt {n}', { n: k + 1 }) : ''))));
    }
    if (!seiten.length) return A.toast(ui('Keine Grafik zum Exportieren.'));
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="' + esc(GS.NAME) + '" version="' + GS.VERSION + '" type="device">' + seiten.join('') + '</mxfile>';
    const blob = new Blob([xml], { type: 'application/xml' });
    A.download(blob, o.welche !== 'aktuell' ? E.pname('', '.drawio') : E.gname(A.g(), '', '.drawio'));
    A.toast(GS.tn(seiten.length, 'draw.io-Datei exportiert (1 Seite)', 'draw.io-Datei exportiert ({n} Seiten)'));
    return xml;
  };

  /* ---------------------------------------------------------------- Daten: JSON, CSV, Excel */
  /* JSON: Projekt, ausgewählte Grafiken oder aktuelle Grafik, jeweils mit der Sprache der Grafiken (meta.sprache). Ohne ganzes Projekt
     bleiben Klassifizierung, Vermerk und Gestaltung erhalten (bei eigenem Design auch dessen Eintrag), damit „Projekt ersetzen“ nicht
     still auf die Vorgaben zurückfällt. welche: true oder 'alle' (Projekt), 'auswahl', sonst die aktuelle Grafik. */
  E.json = (welche) => {
    const projekt = welche === true || welche === 'alle', m = A.p.meta, eigen = (m.designs || []).filter((d) => d && d.id === m.gestaltung);
    const gs = projekt ? A.p.grafiken : E.ausgewaehlt(welche === 'auswahl' ? 'auswahl' : 'aktuell');
    const meta = projekt ? Object.assign({}, m, { sprache: GS.inhalt }) : Object.assign({ titel: m.titel, sprache: GS.inhalt, klassifizierung: m.klassifizierung, vermerk: m.vermerk, gestaltung: m.gestaltung }, eigen.length ? { designs: eigen } : {});
    const o = { format: GS.FORMAT, schema: GS.SCHEMA, version: 1, meta, grafiken: gs.map((g) => { if (!g.ki) return g; const c = Object.assign({}, g); delete c.ki; return c; }) }; delete meta.ki;
    A.download(new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' }), projekt || gs.length > 1 ? E.pname('', '.' + GS.FORMAT + '.json') : E.gname(gs[0], '', '.json'));
    A.toast(ui('JSON exportiert'));
    return o;
  };
  /* Tabellen einer Grafik; Köpfe der Module und Blattnamen in der Sprache der Grafiken, eigene Spaltennamen bleiben */
  /* Wahrheitswerte (Schalter in Feldern und Listen) erscheinen als Ja oder Nein in der Sprache der Grafiken */
  E.wert = (v) => (v === true ? tg('Ja') : v === false ? tg('Nein') : v);
  E.tabellen = (g) => {
    const t = [], m = GS.MODULE[g.modul] || {}, fe = g.felder || {}, tm = (s) => GS.tmg(g.modul, s);
    if (g.daten && Array.isArray(g.daten.spalten) && g.daten.spalten.length) t.push({ name: tg('Daten'), kopf: g.daten.spalten.map((s) => s.label || s.k), zeilen: (g.daten.zeilen || []).map((z) => (Array.isArray(z) ? z.map(E.wert) : z)), typen: g.daten.spalten.map((s) => s.typ) });
    (m.felder || []).filter((f) => f.typ === 'liste' && Array.isArray(fe[f.k]) && fe[f.k].length).forEach((f) => t.push({ name: tm(f.label), kopf: (f.sub || []).map((s) => tm(s.label)), zeilen: fe[f.k].map((it) => (f.sub || []).map((s) => (!it || it[s.k] == null ? '' : E.wert(it[s.k])))), typen: (f.sub || []).map((s) => (s.typ === 'zahl' ? 'zahl' : 'text')) }));
    const einf = (m.felder || []).filter((f) => f.typ !== 'liste' && fe[f.k] !== undefined && fe[f.k] !== '');
    if (einf.length) t.push({ name: tg('Einstellungen'), kopf: [tg('Feld'), tg('Wert')], zeilen: einf.map((f) => [tm(f.label), E.wert(fe[f.k])]), typen: ['text', 'text'] });
    return t;
  };
  /* CSV: Deutsch mit Semikolon und Dezimalkomma, Englisch mit Komma und Dezimalpunkt */
  E.csv = (g) => {
    g = g || A.g();
    const en = GS.inhalt === 'en', sep = en ? ',' : ';';
    /* Texte, die Excel als Formel ausführen würde (= + - @ am Anfang), bekommen ein Hochkomma vorangestellt; Zahlen bleiben, auch
       negative und solche mit Einheit („-5 °C“) */
    const sicher = (v) => (typeof v === 'string' && /^[=+\-@\t\r]./s.test(v) && !/^[+-] ?[\d.,' \u00A0\u202F]+[\p{L}%°€$£²³/]{0,12}$/u.test(v) ? "'" + v : v);
    const q = (v0) => { const v = sicher(v0); return '"' + String(v == null ? '' : (typeof v === 'number' ? (en ? String(v) : String(v).replace('.', ',')) : v)).replace(/"/g, '""') + '"'; };
    const tab = E.tabellen(g);
    if (!tab.length) { A.toast(ui('Diese Grafik enthält keine Tabellendaten.')); return ''; }
    const txt = '﻿' + tab.map((b) => (tab.length > 1 ? q(b.name) + '\r\n' : '') + b.kopf.map(q).join(sep) + '\r\n' + b.zeilen.map((z) => (z || []).map(q).join(sep)).join('\r\n')).join('\r\n\r\n');
    A.download(new Blob([txt], { type: 'text/csv;charset=utf-8' }), E.gname(g, tg('Daten'), '.csv'));
    A.toast(ui('CSV exportiert'));
    return txt;
  };
  /* Blattnamen für Excel: höchstens 31 Zeichen, ohne \ / ? * [ ] :, eindeutig */
  E.blattNamen = (namen) => {
    const vergeben = new Set();
    return namen.map((n) => {
      const b = Array.from(String(n || '').replace(/[\\/?*[\]:]/g, ' ').replace(/\s+/g, ' ').trim() || tg('Daten')).slice(0, 31).join('').trim();
      let x = b, i = 2; while (vergeben.has(x.toLowerCase())) { const z = ' ' + i++; x = Array.from(b).slice(0, 31 - z.length).join('').trim() + z; }
      vergeben.add(x.toLowerCase()); return x;
    });
  };
  /* Excel: Arbeitsmappe im Format Office Open XML (.xlsx), ein Blatt je Tabelle, Kopfzeile fett und fixiert, Zahlen als Zahlen.
     Texte stehen direkt in den Zellen (inlineStr); der eigene Import (GS.Inspektor.xlsxLesen) liest die Datei wieder. */
  E.XLSX_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  E.xlsxDateien = (t) => {
    const blatt = E.blattNamen(t.map((b) => b.name)), x = (v) => esc(String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, ''));
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    const spalte = (i) => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
    const zahl = (v, typ) => (typeof v === 'number' ? (isFinite(v) ? v : null) : (typ === 'zahl' && v !== '' && v != null && isFinite(GS.num(v)) ? GS.num(v) : null));
    const zelle = (v, typ, ref, kopf) => { const n = kopf ? null : zahl(v, typ); return n != null ? '<c r="' + ref + '"><v>' + n + '</v></c>' : '<c r="' + ref + '" t="inlineStr"' + (kopf ? ' s="1"' : '') + '><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; };
    const kopf = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    const d = {
      '[Content_Types].xml': kopf + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + CT + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + CT + 'styles+xml"/>' +
        t.map((b, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + CT + 'worksheet+xml"/>').join('') + '</Types>',
      '_rels/.rels': kopf + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': kopf + '<workbook xmlns="' + E.XLSX_NS + '" xmlns:r="' + R + '"><sheets>' + blatt.map((n, i) => '<sheet name="' + x(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>',
      'xl/_rels/workbook.xml.rels': kopf + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + t.map((b, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (t.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml': kopf + '<styleSheet xmlns="' + E.XLSX_NS + '"><fonts count="2"><font><sz val="11"/></font><font><b/><sz val="11"/><color rgb="FF' + E.hex(GS.theme(GS.STANDARD).c.primary) + '"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
    };
    t.forEach((b, bi) => {
      const zeilen = [b.kopf].concat(b.zeilen.map((z) => z || [])), nsp = zeilen.reduce((m, z) => Math.max(m, z.length), 1);
      const breite = GS.range(nsp).map((i) => Math.min(60, zeilen.reduce((m, z) => Math.max(m, Array.from(String(z[i] == null ? '' : z[i])).length + 2), 8)));
      d['xl/worksheets/sheet' + (bi + 1) + '.xml'] = kopf + '<worksheet xmlns="' + E.XLSX_NS + '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
        '<cols>' + breite.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>' +
        zeilen.map((z, r) => '<row r="' + (r + 1) + '">' + z.map((v, i) => zelle(v, b.typen[i], spalte(i) + (r + 1), r === 0)).join('') + '</row>').join('') + '</sheetData></worksheet>';
    });
    return d;
  };
  E.excel = async (g) => {
    g = g || A.g();
    const t = E.tabellen(g);
    if (!t.length) { A.toast(ui('Diese Grafik enthält keine Tabellendaten.')); return null; }
    if (!(await E.warte(() => window.JSZip, 8000))) { A.toast(ui('Der Excel-Export ist nicht verfügbar. Laden Sie die Seite neu und exportieren Sie erneut.')); return null; }
    const z = new JSZip(), d = E.xlsxDateien(t); Object.keys(d).forEach((n) => z.file(n, d[n]));
    const blob = await z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    A.download(blob, E.gname(g, tg('Daten'), '.xlsx'));
    A.toast(ui('Excel-Datei exportiert'));
    return blob;
  };

  /* ---------------------------------------------------------------- Interaktives HTML */
  E.sha = async (txt) => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return 'sha256-' + btoa(String.fromCharCode.apply(null, new Uint8Array(b))); } catch (e) { return null; } };
  /* Angaben des Projekts für den Empfänger, als Positivliste: Nur was Anzeige und Bearbeitung brauchen, steht im Quelltext der Datei.
     Storyline, Zielgruppe, Autorenschaft, Bausteine, Merkliste der Übersetzung und fremde eigene Designs bleiben beim Absender. */
  E.EMPF_META = ['titel', 'klassifizierung', 'vermerk', 'gestaltung'];
  E.empfMeta = () => {
    const m = A.p.meta, out = { sprache: GS.inhalt, bausteine: [], designs: (m.designs || []).filter((d) => d && d.id === m.gestaltung) };
    E.EMPF_META.forEach((k) => { if (m[k] !== undefined) out[k] = m[k]; });
    if (m.sperren && m.sperren[m.gestaltung] !== undefined) out.sperren = { [m.gestaltung]: m.sperren[m.gestaltung] };
    return out;
  };
  /* Notizen der Schritte sind für den Vortragenden; die Empfängerfassung zeigt sie nirgends */
  E.empfGrafik = (g) => { delete g.ki; [g].concat(GS.teile(g)).forEach((x) => (x.schritte || []).forEach((s) => { if (s) delete s.notiz; })); return g; };
  E.html = async (o) => {
    const ids = E.ausgewaehlt(o.welche).map((g) => g.id);
    const ref = new Set(ids); A.p.grafiken.filter((g) => ids.includes(g.id) && g.modul === 'lagebild').forEach((g) => (g.felder.kacheln || []).forEach((k) => k.grafik && ref.add(k.grafik)));
    if (!ids.length) return A.toast(ui('Keine Grafik zum Exportieren.'));
    /* Die Empfängerfassung öffnet in der Sprache des Projekts (meta.sprache) */
    const proj = { format: GS.FORMAT, version: 1, meta: E.empfMeta(), grafiken: A.p.grafiken.filter((g) => ref.has(g.id)).map((g) => E.empfGrafik(GS.clone(g))), versionen: [] };
    const Th = T(), used = new Set();
    GS._elkBenutzt = false;
    for (const g of proj.grafiken) { const sz = await GS.resolve(g, { theme: proj.meta.gestaltung, projekt: proj }); sz.els.forEach((e) => { if (e.t === 'icon') used.add(e.ref); }); }
    /* Symbole: alle der Oberfläche, dazu jedes benutzte Symbol in der Fassung jeder Gestaltung (Umschalten beim Empfänger) */
    const sym = {}; GS.SATZ_ORDER.forEach((id) => (sym[id] = { svg: {}, meta: {} }));
    const nimm = (set, key) => { const s = GS.svgVon(set, key); if (s && sym[set]) sym[set].svg[key] = s; };
    const praefix = String(GS.OBERFLAECHE.muster || '{name}').split('{name}')[0];
    if (praefix) Object.keys((GS.icons[GS.OBERFLAECHE.satz] || {}).svg || {}).forEach((k) => { if (k.indexOf(praefix) === 0) nimm(GS.OBERFLAECHE.satz, k); });
    Object.values(GS.OBERFLAECHE.zuordnung || {}).forEach((k) => nimm(GS.OBERFLAECHE.satz, k));
    used.forEach((r) => Object.keys(GS.THEMES).forEach((t) => { const x = GS.iconRef(r, GS.THEMES[t]); if (x) nimm(x.set, x.key); }));
    GS.BEGRIFFE.forEach((b) => { if (used.has(b)) GS.SATZ_ORDER.forEach((id) => nimm(id, GS.schluesselFuer(id, b))); });
    /* ELK nur mitgeben, wenn eine Grafik das automatische Schaubild-Layout nutzt */
    const needElk = GS._elkBenutzt || proj.grafiken.some((g) => g.modul === 'szene' && g.szene && /graph/.test(JSON.stringify(g.szene.layout || '')));
    const scr = (id) => { const el = document.getElementById(id); return el ? el.textContent : ''; };
    const teile = ['lib-d3'].concat(needElk ? ['lib-elk'] : [], ['gs-core'], o.mitZip ? ['lib-office'] : []);
    /* Programmteile komprimiert übernehmen, wie im Studio; der Lader entpackt sie beim Öffnen */
    const gz = teile.map((id) => document.querySelector('script[type="application/x-gs-gzip"][data-ziel="' + id + '"]')).filter(Boolean);
    const lader = scr('gs-lader');
    const kompakt = gz.length === teile.length && lader && window.DecompressionStream;
    const texte = teile.map(scr);
    const hashes = await Promise.all((kompakt ? [lader] : []).concat(texte).map((t) => E.sha(t)));
    const scriptSrc = hashes.every(Boolean) ? hashes.map((h) => "'" + h + "'").join(' ') : "'unsafe-inline'";
    const csp = "default-src 'none'; script-src " + scriptSrc + "; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src data: blob:; worker-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
    const skripte = kompakt ? gz.map((n) => n.outerHTML).join('\n') + '\n<script id="gs-lader">' + lader + '<\/script>' : teile.map((id, i) => '<script id="' + id + '">' + texte[i] + '<\/script>').join('\n');
    const state = { cfg: { modus: 'empfaenger', stufe: o.stufe || 'texte', start: o.start || 'klick', grafiken: ids }, projekt: proj, ansicht: { cur: ids[0] } };
    const json = (x) => JSON.stringify(x).replace(/</g, '\\u003c');
    const fav = document.querySelector('link[rel=icon]');
    const html = '<!doctype html>\n<html lang="' + E.lang(true) + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n<meta name="description" content="' + esc(GS.altText(proj.grafiken.find((g) => g.id === ids[0]) || {})) + '">\n<meta name="generator" content="' + esc(GS.NAME) + ' ' + GS.VERSION + '">\n<title>' + esc(proj.meta.titel || tg('Grafiken')) + '</title>\n' + (fav ? fav.outerHTML + '\n' : '') +
      '<style id="gs-fonts">' + scr('gs-fonts') + '</style>\n<style id="gs-css">' + scr('gs-css') + '</style>\n</head>\n<body>\n<div id="app" aria-busy="true"><div style="display:flex;align-items:center;justify-content:center;height:100vh;color:var(--leit);font-weight:700;font-family:var(--font)">' + esc(tg('Wird geladen …')) + '</div></div>\n' +
      '<script type="application/json" id="app-state">' + json(state) + '<\/script>\n<script type="application/json" id="data-edition">' + scr('data-edition').replace(/<\//g, '<\\/') + '<\/script>\n<script type="application/json" id="data-symbole">' + json(sym) + '<\/script>\n' +
      skripte + '\n</body>\n</html>\n';
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    A.download(blob, (o.welche !== 'aktuell' ? E.pname(tg('interaktiv'), '.html') : E.gname(A.g(), tg('interaktiv'), '.html')));
    A.toast(ui('Interaktives HTML exportiert ({kb} KB, {stufe})', { kb: E.zahlUI(Math.round(blob.size / 1024), 0), stufe: ui(({ aus: 'ohne Bearbeitung', texte: 'Texte und Daten bearbeitbar', voll: 'voll bearbeitbar' })[o.stufe || 'texte'] || 'Texte und Daten bearbeitbar') }));
    return html;
  };

  /* ---------------------------------------------------------------- Dialog */
  /* Formate: Kennung, Name, Beschreibung (deutsch, beim Anzeigen übersetzt; {a} = Name der KI-Brücke), Symbol, nur im Studio */
  E.FORMATE = [
    ['html', 'Interaktives HTML', 'Eigenständige Datei mit Animation, Interaktion und wählbarer Bearbeitung', 'website', true],
    ['svg', 'SVG', 'Vektorgrafik, Text bleibt Text', 'image', false], ['png', 'PNG', 'Rastergrafik bis 4-fache Auflösung', 'image', false],
    ['pdf', 'PDF', 'Vektor, eine Seite oder eine Seite je Schritt', 'file-pdf', true], ['mp4', 'MP4-Video', 'Animation für Teams, Intranet, Präsentation', 'play', true], ['webm', 'WebM-Video', 'Animation, offenes Format', 'play', true],
    ['gif', 'GIF', 'Kurze Animation als Bild', 'image', true], ['pptx', 'PowerPoint (PPTX)', 'Native Formen mit Animation auf einer Folie oder Morph', 'file-ppt', true], ['drawio', 'draw.io', 'Bearbeitbare Formen und Verbinder', 'columns', true],
    ['csv', 'CSV', 'Daten der Grafik, Semikolon getrennt', 'file-csv', false], ['xls', 'Excel', 'Daten der Grafik als Arbeitsmappe', 'file-xls', true], ['json', 'JSON', 'Grafik oder Projekt zum Wiederladen und für {a}', 'code', true]
  ];
  E.formatText = (f) => ui(f[0] === 'csv' && GS.inhalt === 'en' ? 'Daten der Grafik, Komma getrennt' : f[2], { a: GS.ASSISTENT });
  E.dialog = (vor) => {
    const nAusw = A.auswahl ? A.auswahl.size : 0;
    const box = document.createElement('div'); box.className = 'ex-dlg';
    let fmt = A.studio() ? 'html' : 'png';
    const verf = E.FORMATE.filter((f) => A.studio() || !f[4]);
    const opts = { welche: (vor && vor.welche) || (nAusw > 1 ? 'auswahl' : 'aktuell'), zustand: 'ende', scale: 2, transparent: false, schritte: true, morph: true, ablauf: 'anim', pstart: 'klick', perioden: true, stufe: 'texte', start: 'klick', hoehe: 1080, fps: 30, untertitel: true, vtt: true, modus: 'schritte', breite: 960, halten: A.g() ? A.g().anim.halten : 2 };
    /* Auswahl: [Wert, Bezeichnung, Werte der Bezeichnung]; passt der gemerkte Wert nicht zur Liste (etwa Bilder je Sekunde bei GIF), gilt std */
    const sel = (k, list, std) => {
      if (!list.some((x) => String(x[0]) === String(opts[k]))) opts[k] = std != null ? std : list[0][0];
      return '<select data-o="' + k + '" id="ex-o-' + k + '">' + list.map((x) => '<option value="' + esc(x[0]) + '"' + (String(opts[k]) === String(x[0]) ? ' selected' : '') + '>' + esc(ui(x[1], x[2])) + '</option>').join('') + '</select>';
    };
    const feld = (k, label, inhalt) => '<div class="feld"><label for="ex-o-' + k + '">' + esc(ui(label)) + '</label>' + inhalt + '</div>';
    const schalter = (k, label) => '<div class="feld zeile"><input type="checkbox" class="schalter" data-o="' + k + '" id="ex-o-' + k + '"' + (opts[k] ? ' checked' : '') + '><label for="ex-o-' + k + '">' + esc(ui(label)) + '</label></div>';
    const hinweis = (txt) => '<div class="hinweis-box">' + esc(txt) + '</div>';
    const halten = (label) => feld('halten', label, '<input type="text" inputmode="decimal" data-o="halten" id="ex-o-halten" value="' + esc(GS.sprache === 'de' ? String(opts.halten).replace('.', ',') : String(opts.halten)) + '">');
    const welche = (alle) => feld('welche', 'Umfang', sel('welche', [['aktuell', 'Aktuelle Grafik']].concat(nAusw ? [['auswahl', 'Ausgewählte Grafiken ({n})', { n: nAusw }]] : [], [['alle', alle || 'Alle Grafiken des Projekts']])));
    /* Breite der PNG-Datei aus dem Format der gewählten Grafiken (16:9 1.920, 4:3 1.440, A4 1.754 Pixel …) */
    const breite = (f) => {
      const w = [...new Set(E.ausgewaehlt(opts.welche).map((g) => Math.round(GS.formatGr(g).w * f)))].sort((a, b) => a - b);
      if (!w.length) return ui('{w} Pixel breit', { w: E.zahlUI(1920 * f, 0) });
      return w.length === 1 ? ui('{w} Pixel breit', { w: E.zahlUI(w[0], 0) }) : ui('{a} bis {b} Pixel breit', { a: E.zahlUI(w[0], 0), b: E.zahlUI(w[w.length - 1], 0) });
    };
    /* Vorab unter den Optionen: Folienzahl bei PowerPoint und Grafiken, die noch als Annahme gekennzeichnet sind */
    let lauf = 0;
    const vorab = async () => {
      const ziel = box.querySelector('.ex-vorab'); if (!ziel) return;
      const nr = ++lauf; let h = '';
      const gs = fmt === 'json' ? [] : (/^(html|svg|png|pdf|pptx|drawio)$/.test(fmt) ? E.ausgewaehlt(opts.welche) : [A.g()].filter(Boolean));
      if (fmt === 'pptx') {
        const z = await E.pptxFolien(opts); if (nr !== lauf) return;
        h += hinweis(ui('Umfang: {g}, {f}.', { g: GS.tn(z.grafiken, '1 Grafik', '{n} Grafiken'), f: GS.tn(z.folien, '1 Folie', '{n} Folien') }) +
          (z.folge ? ' ' + GS.tn(z.folge, '1 Grafik mit Kamerafahrt oder Schieber wird zu mehreren Folien; „Nur Endzustand“ ergibt eine Folie je Grafik.', '{n} Grafiken mit Kamerafahrt oder Schieber werden zu mehreren Folien; „Nur Endzustand“ ergibt eine Folie je Grafik.') : ''));
      }
      const an = gs.filter((g) => g.kennzeichnung === 'annahme').length;
      if (an) h += '<div class="hinweis-box warn">' + esc(GS.tn(an, '1 Grafik ist als Annahme gekennzeichnet: Werte vor der Weitergabe belegen.', '{n} Grafiken sind als Annahme gekennzeichnet: Werte vor der Weitergabe belegen.')) + '</div>';
      ziel.innerHTML = h;
    };
    const render = () => {
      let o = '';
      const hatPer = A.g() && GS.perioden(A.g()).length > 1;
      switch (fmt) {
        case 'html': o = welche() + feld('stufe', 'Bearbeitung für Empfänger', sel('stufe', [['aus', 'Aus: nur ansehen und bedienen'], ['texte', 'Texte und Daten ändern'], ['voll', 'Voll: auch Schritte, Elemente, Darstellung']])) +
          feld('start', 'Start', sel('start', [['klick', 'Schritt per Klick'], ['auto', 'Automatisch abspielen (Schleife)'], ['scroll', 'Lesefassung mit Scroll-Steuerung']])) +
          hinweis(ui('Die Datei läuft offline ohne Netzwerkzugriff. Eine strikte Inhaltssicherheitsrichtlinie erlaubt nur die eingebetteten Programmteile.') + ' ' + ui('Sie öffnet in der Sprache der Grafiken: {s}.', { s: (GS.SPRACHEN.find((x) => x[0] === GS.inhalt) || [0, GS.inhalt])[1] })); break;
        case 'svg': case 'png': case 'pdf': o = welche() + feld('zustand', 'Zustand', sel('zustand', [['ende', 'Endzustand (alles sichtbar)'], ['aktuell', 'Aktueller Schritt'], ['schritte', 'Jeder Schritt einzeln']])) +
          (fmt === 'png' ? feld('scale', 'Auflösung', sel('scale', [1, 2, 3, 4].map((f) => [f, '{f}-fach ({b})', { f, b: breite(f) }]), 2)) : '') + (fmt !== 'pdf' ? schalter('transparent', 'Transparenter Hintergrund') : ''); break;
        case 'mp4': case 'webm': o = feld('hoehe', 'Auflösung', sel('hoehe', [720, 1080, 1440, 2160].map((h) => { const f = GS.formatGr(A.g()), v = E.videoGr(f.w, f.h, h); return [h, '{p} ({w} × {h})', { p: h === 2160 ? '4K' : h + 'p', w: v.w, h: v.h }]; }), 1080)) + feld('fps', 'Bilder je Sekunde', sel('fps', [[25, '25'], [30, '30'], [50, '50'], [60, '60']], 30)) +
          (hatPer ? feld('modus', 'Ablauf', sel('modus', [['schritte', 'Schritte'], ['perioden', 'Zeitregler (Perioden)']])) : '') + halten('Haltezeit je Schritt in Sekunden') +
          schalter('untertitel', 'Bildunterschriften einbrennen') + schalter('vtt', 'Untertiteldatei (WebVTT) und Sprechertext mitgeben') + hinweis(ui('Das Video wird Bild für Bild aus der Animation berechnet, nicht abgefilmt. MP4 erfordert Chrome oder Edge.')); break;
        case 'gif': o = feld('breite', 'Breite', sel('breite', [[640, '640 Pixel'], [960, '960 Pixel'], [1280, '1280 Pixel']], 960)) + feld('fps', 'Bilder je Sekunde', sel('fps', [[10, '10'], [12, '12'], [15, '15'], [20, '20']], 12)) +
          (hatPer ? feld('modus', 'Ablauf', sel('modus', [['schritte', 'Schritte'], ['perioden', 'Zeitregler']])) : '') + halten('Haltezeit je Schritt'); break;
        case 'pptx': o = welche() + feld('ablauf', 'Ablauf', sel('ablauf', E.ABLAUF)) +
          (opts.ablauf === 'anim' ? feld('pstart', 'Start der Animation', sel('pstart', [['klick', 'Ausgangslage baut sich auf, jeder weitere Schritt per Klick'], ['statisch', 'Ausgangslage steht, jeder weitere Schritt per Klick'], ['auto', 'Alle Schritte laufen automatisch ab']])) + (hatPer ? schalter('perioden', 'Zeitregler als Animation: jede Periode ein Schritt') : '') : '') +
          hinweis((opts.ablauf === 'anim' ? ui('Jeder Schritt wird zu einer Klickgruppe mit nativen PowerPoint-Effekten auf einer einzigen Folie: Einblenden, Wischen, Zoomen, Pfade, Hervorheben. Bewegungen laufen als Animationspfad. Grafiken mit Kamerafahrt oder Schieber werden als Folgefolien mit Morph ausgegeben.') + ' ' : '') + ui('Alle Elemente sind native, bearbeitbare PowerPoint-Formen. Klickfolge, Bildunterschriften und Alternativtext stehen in den Notizen.')); break;
        case 'drawio': o = welche() + schalter('schritte', 'Je Schritt eine Seite'); break;
        case 'json': o = welche('Ganzes Projekt'); break;
        default: o = '<p>' + esc(ui('Exportiert die Daten der aktuellen Grafik.')) + '</p>';
      }
      box.innerHTML = '<div class="optionen" role="group" aria-label="' + esc(ui('Format')) + '">' + verf.map((f) => '<button class="option' + (fmt === f[0] ? ' aktiv' : '') + '" data-f="' + f[0] + '" aria-pressed="' + (fmt === f[0]) + '">' + GS.ikon(f[3]) + '<span><b>' + esc(ui(f[1])) + '</b><span>' + esc(E.formatText(f)) + '</span></span></button>').join('') + '</div><div class="abschnitt ex-optionen">' + o + '<div class="ex-vorab" aria-live="polite"></div></div>';
      box.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { fmt = b.getAttribute('data-f'); render(); const n = box.querySelector('[data-f="' + fmt + '"]'); if (n) n.focus(); }));
      box.querySelectorAll('[data-o]').forEach((el) => (el.onchange = el.oninput = () => { const k = el.getAttribute('data-o'); opts[k] = el.type === 'checkbox' ? el.checked : (/^(scale|hoehe|fps|breite)$/.test(k) ? +el.value : (k === 'halten' ? GS.clamp(GS.num(el.value), 0, 30) : el.value)); if (k === 'ablauf' || (k === 'welche' && fmt === 'png')) { render(); const n = box.querySelector('#ex-o-' + k); if (n) n.focus(); } else if (k === 'welche' || k === 'perioden') vorab(); }));
      vorab();
    };
    A.dialog({ titel: ui('Exportieren'), inhalt: box, breit: true, knoepfe: [[ui('Abbrechen'), null], [ui('Exportieren'), () => { E.ausfuehren(fmt, opts); }, true]] });
    render();
  };
  /* Export ausführen: nie zwei gleichzeitig, Rückmeldung bei längeren Formaten, Fehler als verständliche Meldung */
  E.ausfuehren = async (fmt, o) => {
    o = o || {};
    if (E._laeuft) { A.toast(ui('Ein Export läuft bereits. Bitte warten Sie, bis er abgeschlossen ist.')); return; }
    if (!A.g() && !(fmt === 'json' && o.welche === 'alle')) { A.toast(ui('Keine Grafik zum Exportieren.')); return; }
    E._laeuft = true;
    if (/^(html|svg|png|pdf|pptx|drawio)$/.test(fmt)) A.toast(ui('Export läuft …'));
    try {
      switch (fmt) {
        case 'html': return await E.html(o);
        case 'svg': return await E.svg(o);
        case 'png': return await E.png(o);
        case 'pdf': return await E.pdf(o);
        case 'mp4': case 'webm': return await E.video(Object.assign({}, o, { format: fmt }));
        case 'gif': return await E.gif(o);
        case 'pptx': return await E.pptx(o);
        case 'drawio': return await E.drawio(o);
        case 'csv': return E.csv();
        case 'xls': return await E.excel();
        case 'json': return E.json(o.welche || 'aktuell');
      }
    } catch (e) { console.error(e); A.toast(ui('Export fehlgeschlagen: {f}', { f: (e && e.message) || String(e) })); }
    finally { E._laeuft = false; }
  };
})();
