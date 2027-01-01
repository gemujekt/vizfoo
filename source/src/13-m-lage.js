/* vizfoo · Module: Kennzahlen, Status und Risiko (10) und das zusammengesetzte Lagebild */
'use strict';

(() => {
  const fb = (v) => v === true || v === 'true' || v === 'ja' || v === 1 || v === '1';
  const STATUS = [['gut', 'im Plan'], ['warnung', 'gefährdet'], ['kritisch', 'kritisch'], ['offen', 'offen']];
  GS.STATUS = STATUS;
  /* Statusmarke: Form und Wort, nie nur Farbe */
  GS.statusMarke = (B, id, cx, cy, status, base, size) => {
    const T = B.T, c = T.status[status] || T.status.offen, r = size || 13;
    const b = Object.assign({ ef: 'wachsen', wvon: 0 }, base || {});
    if (status === 'gut') B.circle(Object.assign({ id, cx, cy, r, fill: c }, b));
    else if (status === 'warnung') B.poly(Object.assign({ id, pts: [[cx, cy - r * 1.1], [cx + r * 1.15, cy + r * 0.9], [cx - r * 1.15, cy + r * 0.9]], closed: true, fill: c }, b));
    else if (status === 'kritisch') B.rect(Object.assign({ id, x: cx - r * 0.9, y: cy - r * 0.9, w: r * 1.8, h: r * 1.8, fill: c }, b));
    else B.circle(Object.assign({ id, cx, cy, r: r - 2, fill: 'bg', stroke: c, sw: 4 }, b));
  };
  /* Statuswort in der Inhaltssprache (Wörterbuch des Moduls, sonst allgemein) */
  const statusText = (B, s) => B.t((STATUS.find((x) => x[0] === s) || STATUS[3])[1]);
  /* Statusangabe lesen: Schlüssel (gut, warnung, kritisch, offen), eigene Beschriftung aus den Optionen der Spalte
     ([['kritisch', 'hoch'], …]) oder ein Stufenwort (hoch, mittel, niedrig als Bewertung eines Risikos).
     Liefert { s: Schlüssel für Form und Farbe, text: gezeigtes Wort, fremd: unbekanntes Wort }. */
  const STUFEN = { kritisch: /^(hoch|high|sehr hoch|very high|rot|red|kritisch|critical)$/i, warnung: /^(mittel|medium|moderate|gelb|yellow|amber|erhöht|elevated)$/i, gut: /^(niedrig|gering|low|grün|green|unkritisch)$/i, offen: /^(offen|open|unbekannt|unknown|n\/a|-|–)?$/i };
  GS.statusStufe = (w) => Object.keys(STUFEN).find((q) => q !== 'offen' && STUFEN[q].test(String(w == null ? '' : w).trim())) || null;
  GS.statusLesen = (B, v, opt) => {
    const w = String(v == null ? '' : v).trim(), o = Array.isArray(opt) ? opt.filter((x) => Array.isArray(x) && STATUS.some((y) => y[0] === x[0])) : [];
    const eigen = (k) => { const x = o.find((y) => y[0] === k), std = STATUS.find((y) => y[0] === k); return x && x[1] && String(x[1]) !== std[1] ? String(x[1]) : statusText(B, k); };
    const frei = w && Array.isArray(opt) ? opt.find((x) => Array.isArray(x) && x[1] && !STATUS.some((y) => y[0] === x[0]) && String(x[0]).trim().toLowerCase() === w.toLowerCase()) : null;
    if (frei) { const fk = GS.statusStufe(frei[0]) || GS.statusStufe(frei[1]); if (fk) return { s: fk, text: String(frei[1]) }; }
    if (STATUS.some((x) => x[0] === w)) return { s: w, text: eigen(w) };
    const ueber = o.find((x) => String(x[1]).trim().toLowerCase() === w.toLowerCase()); if (ueber && w) return { s: ueber[0], text: String(ueber[1]) };
    const std = STATUS.find((x) => [x[1], B.t(x[1])].some((t) => t.toLowerCase() === w.toLowerCase())); if (std && w) return { s: std[0], text: eigen(std[0]) };
    const k = Object.keys(STUFEN).find((q) => STUFEN[q].test(w));
    if (k) return { s: k, text: w || eigen('offen') };
    return { s: 'offen', text: w, fremd: true };
  };

  /* ================================================================ 51 Kennzahlkachel mit Verlaufslinie */
  GS.modul({
    key: 'kpi', gruppe: 'zahlen', name: 'Kennzahlkachel mit Verlaufslinie', symbol: 'kennzahl',
    kurz: 'Kennzahlen als Kacheln mit großem Wert, Veränderung und kleinem Verlauf; deltaText steht unter dem Wert, mit delta als Vergleich, ohne delta als Erläuterung.',
    felder: [{ k: 'kacheln', typ: 'liste', label: 'Kacheln', sub: [{ k: 'titel', typ: 'text', label: 'Kennzahl' }, { k: 'wert', typ: 'zahl', label: 'Wert' }, { k: 'einheit', typ: 'text', label: 'Einheit' }, { k: 'delta', typ: 'zahl', label: 'Veränderung', hilfe: 'leer = Wert minus vorletzter Punkt im Verlauf' }, { k: 'deltaText', typ: 'text', label: 'Vergleich oder Erläuterung' }, { k: 'verlauf', typ: 'text', label: 'Verlauf (Werte ; getrennt)', hilfe: 'Der letzte Punkt ist immer der aktuelle Wert.' }, { k: 'ziel', typ: 'zahl', label: 'Ziel' }, { k: 'gut', typ: 'auswahl', label: 'Gut ist', opt: [['hoch', 'hoch'], ['niedrig', 'niedrig']] }] }],
    plaene: [['std', 'Gemeinsamer Aufbau'], ['einzeln', 'Kachel für Kachel'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das SOC erkennt schneller und schließt mehr Fälle automatisch', untertitel: 'Kennzahlen Erkennung und Reaktion, September 2026', quelle: 'SOC-Bericht, Beispieldaten',
      felder: { kacheln: [
        { titel: 'Zeit bis zur Erkennung', wert: 18, einheit: 'min', delta: '', deltaText: 'ggü. Vormonat', verlauf: '41;36;33;29;24;18', ziel: 20, gut: 'niedrig' },
        { titel: 'Automatisch geschlossen', wert: 91, einheit: '%', delta: '', deltaText: 'ggü. Vormonat', verlauf: '78;80;84;85;87;91', ziel: 90, gut: 'hoch' },
        { titel: 'Offene kritische Fälle', wert: 3, einheit: '', delta: '', deltaText: 'ggü. Vormonat', verlauf: '6;4;5;2;2;3', ziel: 0, gut: 'niedrig' },
        { titel: 'Abdeckung der Regeln', wert: 72, einheit: '%', delta: '', deltaText: 'ggü. Vormonat', verlauf: '51;55;58;61;63;72', ziel: 80, gut: 'hoch' }] }
    },
    build(g, B) {
      const T = B.T, kl = B.liste('kacheln'); if (!kl.length) return B.warnung('Keine Kacheln.');
      const box = B.box, n = kl.length, cols = n <= 4 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols), gap = 28;
      const cw = (box.w - gap * (cols - 1)) / cols, ch = Math.min(rows === 1 ? 600 : box.h, (box.h - gap * (rows - 1)) / rows), y0 = box.y + (box.h - rows * ch - (rows - 1) * gap) / 2;
      const lab = B.fs('label'), sm = B.fs('klein'), big = Math.min(GS.FS.gross, B.fs(GS.FS.gross), ch * 0.3);
      kl.forEach((k, i) => {
        const x = box.x + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap);
        const st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, k.titel);
        /* Wert steuert die Kachel: der Verlauf endet beim Wert, die Veränderung folgt aus dem vorletzten Punkt, wenn sie nicht eingetragen ist */
        const v = GS.num(k.wert), vl0 = GS.nums(k.verlauf), vl = vl0.length ? vl0.slice(0, -1).concat([v]) : vl0;
        const d = k.delta === '' || k.delta == null ? (vl.length > 1 ? GS.round(v - vl[vl.length - 2], 6) : null) : GS.num(k.delta), ein = k.einheit || '', dec = GS.decFor([v]);
        const gutHoch = k.gut !== 'niedrig', good = d == null ? null : (gutHoch ? d >= 0 : d <= 0);
        /* Veränderung eines Prozentwerts in Prozentpunkten; Währungen stehen im Englischen vor der Zahl (EUR 8.4m), dann ohne eigene Einheitenzeile */
        const einD = String(ein).trim() === '%' ? B.t('Pkt.') : ein, et = GS.einheitTeile(ein);
        const base = { st, ord: i, kat: k.titel, tip: GS.tip(k.titel, [GS.mitEinheit(GS.fmt(v, dec), ein), d != null ? B.t('Veränderung: {v}', { v: GS.mitEinheit(GS.fmtS(d, GS.decFor([d])), einD) }) + ' ' + (k.deltaText || '') : null, k.ziel !== '' && k.ziel != null ? B.t('Ziel: {v}', { v: GS.mitEinheit(GS.fmt(GS.num(k.ziel)), ein) }) : null]) };
        B.rect(Object.assign({ id: 'k:' + i, x, y, w: cw, h: ch, fill: 'panel3', rx: 6 }, base));
        B.text(Object.assign({ id: 'k:' + i + ':t', x: x + 24, y: y + 22, w: cw - 48, text: k.titel || '', size: lab, weight: 700, color: 'muted', maxLines: 2, bind: 'felder.kacheln.' + i + '.titel' }, base));
        const vy = y + 22 + lab * 2.7;
        const vTxt = et.praefix ? GS.mitEinheit(GS.fmt(v, dec), ein) : GS.fmt(v, dec), vS = et.praefix ? Math.max(B.fs('text'), Math.min(big, big * (cw - 48) / GS.textW(vTxt, big, 700, T))) : big;
        const vt = B.text(Object.assign({ id: 'k:' + i + ':v', x: x + 24, y: vy, text: vTxt, size: vS, weight: 700, color: 'title', ef: 'zaehlen', zahl: et.praefix ? { wert: v, dec, praefix: et.praefix, suffix: et.suffix } : { wert: v, dec }, bind: 'felder.kacheln.' + i + '.wert' }, base));
        if (ein && !et.praefix) B.text(Object.assign({ id: 'k:' + i + ':e', x: vt.x + GS.textW(GS.fmt(v, dec), big, 700, T) + 8, y: vy + big * 0.45, text: ein, size: B.fs('text'), color: 'muted' }, base));
        if (d != null) B.text(Object.assign({ id: 'k:' + i + ':d', x: x + 24, y: vy + big * 1.25, w: cw - 48, text: (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '■ ') + GS.mitEinheit(GS.fmtS(d, GS.decFor([d])), einD) + (k.deltaText ? '  ' + k.deltaText : ''), size: sm, weight: 700, color: good ? 'posText' : 'negText', maxLines: 1, dl: 0.5 }, base));
        else if (k.deltaText) B.text(Object.assign({ id: 'k:' + i + ':d', x: x + 24, y: vy + big * 1.25, w: cw - 48, text: k.deltaText, size: sm, color: 'muted', maxLines: 2, dl: 0.5, bind: 'felder.kacheln.' + i + '.deltaText' }, base));
        if (vl.length > 1) {
          const sx0 = x + 24, sx1 = x + cw - 24, sy1 = y + ch - 30, sy0 = vy + big * 1.25 + sm * 3.2;
          const zl = k.ziel === '' || k.ziel == null ? null : GS.num(k.ziel), all = vl.concat(zl != null ? [zl] : []);
          const ys = GS.lin(GS.min(all), GS.max(all) === GS.min(all) ? GS.max(all) + 1 : GS.max(all), sy1, sy0), xs = (j) => sx0 + j * (sx1 - sx0) / (vl.length - 1);
          if (zl != null) { B.line(Object.assign({ id: 'k:' + i + ':z', x1: sx0, y1: ys(zl), x2: sx1, y2: ys(zl), stroke: 'lineStrong', sw: 2, dash: 'fein', dl: 0.3 }, base)); B.text(Object.assign({ id: 'k:' + i + ':zt', x: sx1, y: ys(zl) - sm * 1.25, anchor: 'end', text: B.t('Ziel {v}', { v: GS.mitEinheit(GS.fmt(zl), ein) }), size: sm, color: 'muted', dl: 0.3 }, base)); }
          B.poly(Object.assign({ id: 'k:' + i + ':s', pts: vl.map((w, j) => [xs(j), ys(w)]), stroke: 'primary', sw: 4, ef: 'zeichnen', cap: 'round', dl: 0.2 }, base));
          B.circle(Object.assign({ id: 'k:' + i + ':sp', cx: xs(vl.length - 1), cy: ys(vl[vl.length - 1]), r: 7, fill: 'primary', ef: 'wachsen', wvon: 0, dl: 1.0 }, base));
        }
      });
    }
  });

  /* ================================================================ 52 Statusliste mit Ampel */
  GS.modul({
    key: 'status', gruppe: 'risiko', name: 'Statusliste mit Ampel', symbol: 'ampel',
    kurz: 'Themen mit Status (Form und Wort), Kommentar, Verantwortung und Termin; status ist gut, warnung, kritisch oder offen, wort ersetzt das gezeigte Statuswort (etwa hoch, blockiert).',
    felder: [{ k: 'eintraege', typ: 'liste', label: 'Einträge', sub: [{ k: 'text', typ: 'text', label: 'Thema' }, { k: 'status', typ: 'auswahl', label: 'Status', opt: STATUS }, { k: 'wort', typ: 'text', label: 'Eigenes Statuswort (optional)', hilfe: 'ersetzt „im Plan“, „gefährdet“, „kritisch“ oder „offen“, etwa durch „hoch“ oder „niedrig“' }, { k: 'kommentar', typ: 'text', label: 'Kommentar' }, { k: 'verantwortlich', typ: 'text', label: 'Verantwortlich' }, { k: 'termin', typ: 'text', label: 'Termin' }] }],
    plaene: [['std', 'Gemeinsamer Aufbau'], ['einzeln', 'Zeile für Zeile'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei von sechs NIS2-Arbeitspaketen sind gefährdet, eines ist kritisch', untertitel: 'Status der NIS2-Umsetzung, Stand September 2026', quelle: 'Programmbüro, Beispiel',
      felder: { eintraege: [
        { text: 'IKT-Risikomanagementrahmen', status: 'gut', kommentar: 'Richtlinie verabschiedet', verantwortlich: 'Informationssicherheit', termin: 'erledigt' },
        { text: 'Informationsregister', status: 'warnung', kommentar: 'Unterauftragnehmer unvollständig', verantwortlich: 'Auslagerungsmanagement', termin: '30.11.2026' },
        { text: 'Vorfallmeldung', status: 'gut', kommentar: 'Meldewege getestet', verantwortlich: 'SOC', termin: 'erledigt' },
        { text: 'Resilienztests', status: 'kritisch', kommentar: 'Testplan fehlt, Dienstleister zögert', verantwortlich: 'IT-Betrieb', termin: '31.10.2026' },
        { text: 'Drittparteienrisiko', status: 'warnung', kommentar: 'Ausstiegsstrategien in Arbeit', verantwortlich: 'Einkauf', termin: '15.12.2026' },
        { text: 'Informationsaustausch', status: 'offen', kommentar: 'Teilnahme an Plattform geprüft', verantwortlich: 'Informationssicherheit', termin: 'Q1 2027' }] }
    },
    build(g, B) {
      const T = B.T, el = B.liste('eintraege'); if (!el.length) return B.warnung('Keine Einträge.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = el.length;
      const cols = [{ k: 'status', t: 'Status', w: 0.15 }, { k: 'text', t: 'Thema', w: 0.27 }, { k: 'kommentar', t: 'Kommentar', w: 0.3 }, { k: 'verantwortlich', t: 'Verantwortlich', w: 0.17 }, { k: 'termin', t: 'Termin', w: 0.11 }];
      /* leere Spalten entfallen, die Statusspalte ist so breit wie ihr längstes Wort: so bleibt die Liste auch in einem schmalen Feld lesbar */
      cols.forEach((c) => { if (['kommentar', 'verantwortlich', 'termin'].includes(c.k) && !el.some((e) => String(e[c.k] || '').trim())) c.w = 0; });
      const wortB = GS.max(el.map((e) => GS.textW(String(e.wort || '').trim() || statusText(B, e.status || 'offen'), sm, 700, T))) + 62;
      cols[0].w = GS.clamp(wortB / box.w, cols[0].w, 0.34);
      const wSum = GS.sum(cols.map((c) => c.w)); cols.forEach((c) => { c.w /= wSum; });
      const headH = lab * 1.8, rh = Math.min(96, (box.h - headH) / n);
      let cx = box.x; cols.forEach((c) => { c.x = cx; c.ww = box.w * c.w; cx += c.ww; if (c.ww) B.text({ id: 'h:' + c.k, maxLines: 1, x: c.x + 8, y: box.y, w: c.ww - 16, text: B.t(c.t), size: lab, weight: 700, color: 'muted', st: 0, dim: false }); });
      B.line({ id: 'h:l', x1: box.x, y1: box.y + headH - 6, x2: box.x + box.w, y2: box.y + headH - 6, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      el.forEach((e, i) => {
        const y = box.y + headH + i * rh, st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, e.text);
        const s = e.status || 'offen', wort = String(e.wort || '').trim() || statusText(B, s), base = { st, ord: i, kat: s, tip: GS.tip(e.text, [wort, e.kommentar]) };
        GS.statusMarke(B, 'r:' + i + ':m', cols[0].x + 22, y + rh / 2, s, base);
        B.text(Object.assign({ id: 'r:' + i + ':s', x: cols[0].x + 46, y, w: cols[0].ww - 50, h: rh, text: wort, maxLines: 2, size: sm, weight: 700, color: s === 'kritisch' ? 'negText' : 'text', va: 'middle' }, base));
        B.text(Object.assign({ id: 'r:' + i + ':t', x: cols[1].x + 8, y, w: cols[1].ww - 16, h: rh, text: e.text || '', size: lab, weight: 700, va: 'middle', bind: 'felder.eintraege.' + i + '.text' }, base));
        if (cols[2].ww) B.text(Object.assign({ id: 'r:' + i + ':k', x: cols[2].x + 8, y, w: cols[2].ww - 16, h: rh, text: e.kommentar || '', size: sm, va: 'middle', bind: 'felder.eintraege.' + i + '.kommentar' }, base));
        if (cols[3].ww) B.text(Object.assign({ id: 'r:' + i + ':v', x: cols[3].x + 8, y, w: cols[3].ww - 16, h: rh, text: e.verantwortlich || '', size: sm, color: 'muted', va: 'middle' }, base));
        if (cols[4].ww) B.text(Object.assign({ id: 'r:' + i + ':d', x: cols[4].x + 8, y, w: cols[4].ww - 16, h: rh, text: e.termin || '', size: sm, color: 'muted', va: 'middle' }, base));
        B.line(Object.assign({ id: 'r:' + i + ':l', x1: box.x, y1: y + rh, x2: box.x + box.w, y2: y + rh, stroke: 'line', sw: 2, role: 'tabelle' }, base));
      });
    }
  });

  /* ================================================================ 53 Zielerreichung mit Fortschritt */
  GS.modul({
    key: 'ziele', gruppe: 'vergleich', name: 'Zielerreichung mit Fortschritt', symbol: 'ziel',
    kurz: 'Fortschritt je Ziel als Balken bis 100 %, mit Ist und Ziel.',
    felder: [{ k: 'ziele', typ: 'liste', label: 'Ziele', sub: [{ k: 'text', typ: 'text', label: 'Ziel' }, { k: 'ist', typ: 'zahl', label: 'Ist' }, { k: 'ziel', typ: 'zahl', label: 'Ziel' }, { k: 'einheit', typ: 'text', label: 'Einheit' }, { k: 'niedriger', typ: 'bool', label: 'Niedriger ist besser' }] }],
    plaene: [['std', 'Gemeinsamer Aufbau'], ['einzeln', 'Ziel für Ziel'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei von fünf Jahreszielen sind nach neun Monaten zu mindestens 75 % erreicht', untertitel: 'Zielerreichung Sicherheitsprogramm 2026, Stand September', quelle: 'Programmbericht, Beispieldaten',
      felder: { ziele: [{ text: 'Konten mit Passkey', ist: 3400, ziel: 4000, einheit: '' }, { text: 'Anwendungen hinter Zugriffsproxy', ist: 41, ziel: 60, einheit: '' }, { text: 'Server mit EDR', ist: 1180, ziel: 1200, einheit: '' }, { text: 'Getestete Wiederanläufe', ist: 4, ziel: 12, einheit: '' }, { text: 'Geschulte Führungskräfte', ist: 210, ziel: 250, einheit: '' }] }
    },
    build(g, B) {
      const T = B.T, zl = B.liste('ziele'); if (!zl.length) return B.warnung('Keine Ziele.');
      const box = B.box, lab = B.fs('label'), txt = B.fs('text'), sm = B.fs('klein'), n = zl.length;
      const labW = Math.min(box.w * 0.34, GS.max(zl.map((z) => GS.textW(z.text || '', txt, 700, T))) + 30), pw = 240;
      const x0 = box.x + labW, x1 = box.x + box.w - pw, rh = Math.min(100, box.h / n), y0 = box.y + (box.h - rh * n) / 2, bh = rh * 0.42;
      const xs = GS.lin(0, 1.2, x0, x1);
      B.line({ id: 'z100', x1: xs(1), y1: y0 - 10, x2: xs(1), y2: y0 + n * rh, stroke: 'text', sw: 2, dash: 'fein', st: 0, dim: false, role: 'referenz' });
      B.text({ id: 'z100:t', x: xs(1), y: y0 - 14 - sm * 1.2, anchor: 'middle', text: GS.mitEinheit('100', '%'), size: sm, color: 'muted', st: 0, dim: false });
      const ja = (v) => v === true || v === 1 || /^(true|ja|yes|1)$/i.test(String(v));
      B.luecke(zl.filter((z) => GS.zahlLesen(z.ist) == null || GS.zahlLesen(z.ziel) == null).length);
      zl.forEach((z, i) => {
        /* niedriger ist besser: Ziel durch Ist (8 Tage statt höchstens 4 sind 50 %); bei Ziel 0 zählt nur, ob es eingehalten ist */
        const nied = ja(z.niedriger), ist = GS.zahlLesen(z.ist), z0 = GS.zahlLesen(z.ziel), fehlt = ist == null || z0 == null, zi = z0, f = fehlt ? 0 : !nied ? ist / (zi || 1) : ist > 0 && zi > 0 ? zi / ist : ist <= zi ? 1 : 0;
        const y = y0 + i * rh + rh / 2, st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, z.text);
        const col = f >= 1 ? T.c.pos : (f >= 0.75 ? T.c.primary : T.c.neg);
        const wt = (v) => (v == null ? '–' : GS.mitEinheit(GS.fmt(v), z.einheit)), base = { st, ord: i, tip: GS.tip(z.text, [B.t('Ist: {v}', { v: wt(ist) }), nied ? B.t('Ziel: höchstens {v}', { v: wt(zi) }) : B.t('Ziel: {v}', { v: wt(zi) }), fehlt ? null : B.t('{p} erreicht', { p: GS.mitEinheit(GS.fmt(f * 100), '%') })]) };
        B.text(Object.assign({ id: 'l:' + i, x: box.x, y, vAnchor: 'middle', w: labW - 24, text: z.text || '', size: txt, weight: 700, maxLines: 2, bind: 'felder.ziele.' + i + '.text' }, base));
        B.rect(Object.assign({ id: 't:' + i, x: x0, y: y - bh / 2, w: xs(1) - x0, h: bh, fill: 'panel2', rx: bh / 2, dim: false }, base));
        if (fehlt) { B.text(Object.assign({ id: 'p:' + i, x: x1 + 18, y, vAnchor: 'middle', text: '–', size: txt, weight: 700, color: 'muted' }, base)); return; }
        B.rect(Object.assign({ id: 'b:' + i, x: x0, y: y - bh / 2, w: Math.max(bh, xs(Math.min(f, 1.2)) - x0), h: bh, fill: col, rx: bh / 2, ef: 'wachsen', ori: 'links' }, base));
        B.text(Object.assign({ id: 'p:' + i, x: x1 + 18, y: y - txt * 0.7, vAnchor: 'middle', text: GS.mitEinheit(GS.fmt(f * 100), '%'), size: txt, weight: 700, color: f >= 0.75 ? 'text' : 'negText', ef: 'zaehlen', zahl: { wert: f * 100, dec: 0, suffix: GS.einheitSuffix('%') }, dl: 0.3 }, base));
        B.text(Object.assign({ id: 'v:' + i, x: x1 + 18, y: y + txt * 0.6, vAnchor: 'middle', text: B.t(nied ? '{a}, höchstens {b}' : '{a} von {b}', { a: GS.fmt(ist), b: wt(zi) }), size: sm, color: 'muted', dl: 0.35, maxW: pw - 20 }, base));
      });
    }
  });

  /* ================================================================ 54 Rangliste Top N */
  GS.modul({
    key: 'rangliste', gruppe: 'vergleich', name: 'Rangliste Top N', symbol: 'kennzahl',
    kurz: 'Tabellarische Rangfolge mit Balken und Platzveränderung; mit Zeitregler als Rennen.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }, { k: 'vorher', label: 'Wert vorher', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'topn', typ: 'zahl', label: 'Anzahl', std: 8 }, { k: 'einheit', typ: 'text', label: 'Einheit', std: '' }, { k: 'mehrIstSchlecht', typ: 'bool', label: 'Hohe Werte sind schlecht', std: true }],
    plaene: [['std', 'Gemeinsamer Aufbau'], ['einzeln', 'Platz für Platz von unten'], ['alles', 'Alles auf einmal']],
    perioden: true,
    beispiel: {
      titel: 'Drei Anwendungen vereinen drei Viertel aller offenen kritischen Schwachstellen', untertitel: 'Offene kritische Schwachstellen je Anwendung, Top 8', quelle: 'Schwachstellenscanner, Beispieldaten',
      daten: { spalten: [{ k: 'name', label: 'Anwendung', typ: 'text' }, { k: 'wert', label: 'Offen', typ: 'zahl' }, { k: 'vorher', label: 'Vormonat', typ: 'zahl' }],
        zeilen: [['Kundenportal', 38, 31], ['Datenplattform', 29, 33], ['Altsystem Archiv', 24, 25], ['Lagersystem', 9, 14], ['Personalsystem', 7, 4], ['Intranet', 6, 6], ['CRM', 5, 9], ['Reisekosten', 2, 3], ['Wiki', 1, 2]] }
    },
    build(g, B) {
      const T = B.T, ein = B.f('einheit', ''), schlecht = B.fb('mehrIstSchlecht', true);
      let rows = B.zeilen().map((r) => ({ r, n: String(r.name), v: GS.num(r.wert), p: GS.zahlLesen(r.vorher) }));
      if (!rows.length) return B.warnung('Keine Daten.');
      const prevRank = new Map(rows.filter((x) => x.p != null).slice().sort((a, b) => b.p - a.p).map((x, i) => [x.n, i + 1]));
      rows.sort((a, b) => b.v - a.v); rows = rows.slice(0, Math.max(1, Math.round(B.fn('topn', 8))));
      const box = B.box, lab = B.fs('label'), txt = B.fs('text'), sm = B.fs('klein'), n = rows.length, headH = lab * 1.8;
      const rh = Math.min(84, (box.h - headH) / n), rankW = 70, nameW = Math.min(box.w * 0.3, GS.max(rows.map((x) => GS.textW(x.n, txt, 700, T))) + 30), valW = 150, chW = 160;
      const bx0 = box.x + rankW + nameW, bx1 = box.x + box.w - valW - chW, xs = GS.lin(0, GS.max(rows.map((x) => x.v)) || 1, bx0, bx1);
      [['Platz', box.x], ['Name', box.x + rankW], ['Wert', bx1 + 20], ['Veränderung', box.x + box.w - chW + 10]].forEach((h, i) => B.text({ id: 'h:' + i, x: h[1], y: box.y, text: B.t(h[0]), size: lab, weight: 700, color: 'muted', st: 0, dim: false }));
      B.line({ id: 'h:l', x1: box.x, y1: box.y + headH - 6, x2: box.x + box.w, y2: box.y + headH - 6, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      rows.forEach((x, i) => {
        const y = box.y + headH + i * rh + rh / 2, st = B.plan === 'einzeln' ? n - i : 0; if (B.plan === 'einzeln') B.schritt(n - i, B.t('Platz {n}', { n: i + 1 }));
        const pr = prevRank.get(x.n), dRank = pr ? pr - (i + 1) : null, dv = x.p != null ? x.v - x.p : null;
        const base = { st, ord: n - i, tip: GS.tip((i + 1) + '. ' + x.n, [GS.mitEinheit(GS.fmt(x.v), ein), dv != null ? B.t('Veränderung: {v}', { v: GS.fmtS(dv) }) : null, pr ? B.t('vorher Platz {p}', { p: pr }) : null]) };
        B.text(Object.assign({ id: 'rk:' + x.n, x: box.x, y, vAnchor: 'middle', text: String(i + 1), size: txt, weight: 700, color: 'title' }, base));
        B.text(Object.assign({ id: 'nm:' + x.n, x: box.x + rankW, y, vAnchor: 'middle', w: nameW - 20, text: x.n, size: txt, weight: i < 3 ? 700 : 400, maxLines: 1, bind: GS.D.cellBind(x.r, B, 'name') }, base));
        B.rect(Object.assign({ id: 'br:' + x.n, x: bx0, y: y - rh * 0.22, w: Math.max(2, xs(x.v) - bx0), h: rh * 0.44, fill: i < 3 ? 'primary' : GS.mix(T.c.primary, T.c.bg, 0.55), ef: 'wachsen', ori: 'links', bind: GS.D.cellBind(x.r, B, 'wert') }, base));
        B.text(Object.assign({ id: 'vl:' + x.n, x: bx1 + 20, y, vAnchor: 'middle', text: GS.mitEinheit(GS.fmt(x.v), ein), size: txt, weight: 700, ef: 'zaehlen', zahl: GS.D.zahl(x.v, GS.decFor([x.v]), ein), dl: 0.3 }, base));
        if (dv != null) { const good = schlecht ? dv <= 0 : dv >= 0; B.text(Object.assign({ id: 'dv:' + x.n, x: box.x + box.w - chW + 10, y, vAnchor: 'middle', text: (dv > 0 ? '▲ ' : dv < 0 ? '▼ ' : '■ ') + GS.fmtS(dv) + (dRank ? '  ' + (dRank > 0 ? B.t('(+{r} Pl.)', { r: dRank }) : B.t('({r} Pl.)', { r: dRank, a: -dRank })) : ''), size: sm, weight: 700, color: dv === 0 ? 'muted' : good ? 'posText' : 'negText', dl: 0.4 }, base)); }
        B.line(Object.assign({ id: 'ln:' + x.n, x1: box.x, y1: y + rh / 2, x2: box.x + box.w, y2: y + rh / 2, stroke: 'line', sw: 1.5, role: 'tabelle', dim: false }, base));
      });
    }
  });

  /* ================================================================ 55 Risiko-Heatmap 5×5 */
  GS.modul({
    key: 'risikomatrix', gruppe: 'risiko', name: 'Risiko-Heatmap 5×5', symbol: 'risiko',
    kurz: 'Risiken nach Eintrittswahrscheinlichkeit und Auswirkung; mit Maßnahmen wandern sie zum Restrisiko.',
    felder: [{ k: 'risiken', typ: 'liste', label: 'Risiken', sub: [{ k: 'nr', typ: 'text', label: 'Nr.' }, { k: 'text', typ: 'text', label: 'Risiko' }, { k: 'w', typ: 'zahl', label: 'Wahrscheinlichkeit 1 bis 5' }, { k: 's', typ: 'zahl', label: 'Auswirkung 1 bis 5' }, { k: 'w2', typ: 'zahl', label: 'Wahrscheinlichkeit nach Maßnahmen' }, { k: 's2', typ: 'zahl', label: 'Auswirkung nach Maßnahmen' }] },
      { k: 'xTitel', typ: 'text', label: 'Achse waagerecht', std: 'Auswirkung' }, { k: 'yTitel', typ: 'text', label: 'Achse senkrecht', std: 'Eintrittswahrscheinlichkeit' }, { k: 'appetit', typ: 'zahl', label: 'Risikoappetit (Produkt bis)', std: 9 }],
    plaene: [['std', 'Bruttorisiko, dann Restrisiko'], ['alles', 'Nur Restrisiko']],
    beispiel: {
      titel: 'Nach den Maßnahmen liegen nur noch zwei von sieben Risiken über dem Risikoappetit', untertitel: 'Top-IKT-Risiken, Brutto- und Restrisiko', quelle: 'IKT-Risikoregister, Beispiel',
      felder: { appetit: 7, risiken: [
        { nr: 'R1', text: 'Ransomware im Rechenzentrum', w: 3, s: 5, w2: 2, s2: 4 }, { nr: 'R2', text: 'Ausfall Cloud-Anbieter', w: 2, s: 5, w2: 2, s2: 3 }, { nr: 'R3', text: 'Diebstahl von Zugangsdaten', w: 5, s: 3, w2: 3, s2: 2 },
        { nr: 'R4', text: 'Fehlkonfiguration Cloud', w: 4, s: 4, w2: 2, s2: 3 }, { nr: 'R5', text: 'Lieferkettenangriff', w: 2, s: 4, w2: 2, s2: 4 }, { nr: 'R6', text: 'Innentäter', w: 2, s: 3, w2: 1, s2: 3 }, { nr: 'R7', text: 'KI-Agent mit zu viel Rechten', w: 4, s: 4, w2: 2, s2: 3 }] }
    },
    build(g, B) {
      const T = B.T, rl = B.liste('risiken'), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), ap = B.fn('appetit', 9);
      /* kompakt in kleinen Kacheln: kleinere Liste direkt neben der Matrix */
      const kompakt = box.w < 1100 || box.h < 560, lsz = kompakt ? sm : lab, listMin = kompakt ? box.w * 0.4 : 440, axW = sm * 1.5, gs = Math.min(box.h - sm * 3, box.w - listMin - axW - 60);
      const gx = box.x + axW + 30, gy = box.y + sm * 2, cs = (gs - sm * 2) / 5;
      const cls = (p) => (p <= 4 ? 0 : p <= 9 ? 1 : p <= 14 ? 2 : 3);
      for (let w = 1; w <= 5; w++) for (let s = 1; s <= 5; s++) { const c = T.risk[cls(w * s)]; B.rect({ id: 'c:' + w + ':' + s, x: gx + (s - 1) * cs + 2, y: gy + (5 - w) * cs + 2, w: cs - 4, h: cs - 4, fill: c, st: 0, dim: false, ord: w + s, tip: GS.tip(B.t('Wahrscheinlichkeit {w}, Auswirkung {s}', { w, s }), [B.t(w * s > ap ? 'Risikowert {p}, über dem Appetit' : 'Risikowert {p}', { p: w * s })]) }); }
      /* Risikoappetit als Grenzlinie in der Matrix: trennt Zellen mit Produkt bis zum Appetit von denen darüber */
      for (let w = 1; w <= 5; w++) for (let s = 1; s <= 5; s++) {
        if (w * s <= ap) continue;
        const x = gx + (s - 1) * cs, y = gy + (5 - w) * cs, lb = { stroke: 'text', sw: 3, st: 0, dim: false, ord: 30, role: 'referenz' };
        if (s > 1 && w * (s - 1) <= ap) B.line(Object.assign({ id: 'ap:l:' + w + ':' + s, x1: x, y1: y, x2: x, y2: y + cs }, lb));
        if (w > 1 && (w - 1) * s <= ap) B.line(Object.assign({ id: 'ap:u:' + w + ':' + s, x1: x, y1: y + cs, x2: x + cs, y2: y + cs }, lb));
      }
      GS.range(5).forEach((i) => { B.text({ id: 'ax:' + i, x: gx + i * cs + cs / 2, y: gy + 5 * cs + 8, anchor: 'middle', text: String(i + 1), size: sm, color: 'muted', st: 0, dim: false }); B.text({ id: 'ay:' + i, x: gx - 12, y: gy + (4 - i) * cs + cs / 2, vAnchor: 'middle', anchor: 'end', text: String(i + 1), size: sm, color: 'muted', st: 0, dim: false }); });
      B.text({ id: 'xt', x: gx + 5 * cs / 2, y: gy + 5 * cs + 8 + sm * 1.3, anchor: 'middle', text: B.f('xTitel', '') + ' →', size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'yt', x: gx, y: box.y, text: '↑ ' + B.f('yTitel', ''), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      const zwei = B.plan !== 'alles', occ = new Map();
      const slot = (w, s, key) => { const k = (key || '') + w + ':' + s; const n = occ.get(k) || 0; occ.set(k, n + 1); const tot = cnt.get(k) || 1, m = tot > 4 ? 3 : 2, p0 = m === 3 ? 0.2 : 0.3, d = m === 3 ? 0.3 : 0.4; const col = tot === 1 ? 0.5 : p0 + (n % m) * d, row = tot <= m && tot > 1 ? 0.5 : (tot === 1 ? 0.5 : p0 + Math.floor(n / m) * d); return [gx + (s - 1) * cs + cs * col, gy + (5 - w) * cs + cs * row]; };
      const cnt = new Map(); const zaehle = (key, w, s) => { const k = key + GS.clamp(Math.round(GS.num(w)), 1, 5) + ':' + GS.clamp(Math.round(GS.num(s)), 1, 5); cnt.set(k, (cnt.get(k) || 0) + 1); };
      rl.forEach((r) => { zaehle('a', r.w, r.s); if (r.w2 !== '' && r.w2 != null && r.s2 !== '' && r.s2 != null) zaehle('b', r.w2, r.s2); });
      const pos1 = rl.map((r) => slot(GS.clamp(Math.round(GS.num(r.w)), 1, 5), GS.clamp(Math.round(GS.num(r.s)), 1, 5), 'a'));
      occ.clear();
      const has2 = (r) => r.w2 !== '' && r.w2 != null && r.s2 !== '' && r.s2 != null;
      const pos2 = rl.map((r, i) => (has2(r) ? slot(GS.clamp(Math.round(GS.num(r.w2)), 1, 5), GS.clamp(Math.round(GS.num(r.s2)), 1, 5), 'b') : pos1[i]));
      if (zwei) { B.schritt(0, B.t('Bruttorisiko')); B.schritt(1, B.t('Restrisiko nach Maßnahmen')); }
      const mr = Math.min(26, cs * (kompakt ? 0.21 : 0.19)), mLab = (nr) => (kompakt && mr < 16 ? String(nr).replace(/^[A-Za-z]+/, '') : nr), mSize = kompakt && mr < 16 ? Math.max(11, Math.round(mr * 1.15)) : Math.max(20, Math.round(mr * 0.8));
      rl.forEach((r, i) => {
        const nr = r.nr || 'R' + (i + 1), p1 = pos1[i], p2 = pos2[i], moves = zwei && (p1[0] !== p2[0] || p1[1] !== p2[1]);
        const tip = GS.tip(nr + '  ' + (r.text || ''), [B.t('brutto: {a} × {b} = {p}', { a: GS.num(r.w), b: GS.num(r.s), p: GS.num(r.w) * GS.num(r.s) }), has2(r) ? B.t('netto: {a} × {b} = {p}', { a: GS.num(r.w2), b: GS.num(r.s2), p: GS.num(r.w2) * GS.num(r.s2) }) : null]);
        const p0 = zwei ? p1 : p2;
        if (moves) { const ec = p1[1] === p2[1] ? [p2[0] + (p1[0] > p2[0] ? mr + 4 : -mr - 4), p2[1]] : [p2[0], p2[1] + (p1[1] > p2[1] ? mr + 4 : -mr - 4)]; const pts = p1[0] === p2[0] || p1[1] === p2[1] ? [p1, ec] : [p1, [p2[0], p1[1]], ec]; B.poly({ id: 'mv:' + i, pts, stroke: 'text', sw: 2, dash: 'fein', arrow: 'end', st: 1, ord: i, op: 0.6, ef: 'zeichnen', role: 'connector' }); }
        B.circle({ id: 'rk:' + i, cx: p0[0], cy: p0[1], r: mr, fill: T.dark ? T.c.text : T.grau.g1000, stroke: 'bg', sw: 3, st: 0, ord: i, ef: 'wachsen', wvon: 0, tip, zv: moves ? { 1: { cx: p2[0], cy: p2[1] } } : undefined, zvdl: i * 0.1, ziehen: { art: 'risiko', i }, kat: nr });
        B.text({ id: 'rk:' + i + ':t', x: p0[0] - mr, y: p0[1] - mr, w: 2 * mr, h: 2 * mr, text: mLab(nr), size: mSize, weight: 700, color: T.c.bg, align: 'center', va: 'middle', st: 0, ord: i, tip, zv: moves ? { 1: { x: p2[0] - mr, y: p2[1] - mr } } : undefined, zvdl: i * 0.1, min: kompakt ? 9 : 14 });
      });
      const lx = gx + 5 * cs + (kompakt ? 28 : 64), listW = Math.min(kompakt ? 9999 : 620, box.x + box.w - lx), lh = Math.min(lsz * 2.4, (gs - lsz * 3) / Math.max(1, rl.length));
      rl.forEach((r, i) => {
        const nr = r.nr || 'R' + (i + 1), y = gy + i * lh, over1 = GS.num(r.w) * GS.num(r.s) > ap, over2 = has2(r) ? GS.num(r.w2) * GS.num(r.s2) > ap : over1;
        B.text({ id: 'li:' + i + ':n', x: lx, y, w: lsz * 2.4, text: nr, size: lsz, weight: 700, st: 0, ord: i });
        B.text({ id: 'li:' + i + ':t', x: lx + lsz * 2.6, y, w: listW - lsz * 2.6, text: r.text || '', size: lsz, color: (zwei ? over1 : over2) ? 'negText' : 'text', weight: (zwei ? over1 : over2) ? 700 : 400, st: 0, ord: i, maxLines: 1, zv: zwei ? { 1: { color: over2 ? T.c.negText : T.c.text, weight: over2 ? 700 : 400 } } : undefined, bind: 'felder.risiken.' + i + '.text' });
      });
      B.text({ id: 'li:hinweis', x: lx, y: gy + rl.length * lh + 14, w: listW, text: B.t('Linie und Hervorhebung: über dem Risikoappetit (Produkt größer {a})', { a: GS.fmt(ap) }), size: sm, color: 'muted', st: 0, dim: false });
    }
  });

  /* ================================================================ 56 ATT&CK-Abdeckungsmatrix */
  GS.modul({
    key: 'attack', gruppe: 'risiko', name: 'ATT&CK-Abdeckungsmatrix', symbol: 'erkennung',
    kurz: 'Taktiken als Spalten, Techniken als Kacheln; die Erkennungsabdeckung wird sichtbar.',
    daten: { spalten: [{ k: 'taktik', label: 'Taktik', typ: 'text' }, { k: 'technik', label: 'Technik', typ: 'text' }, { k: 'abdeckung', label: 'Abdeckung', typ: 'auswahl', opt: [['voll', 'voll'], ['teilweise', 'teilweise'], ['keine', 'keine']] }] },
    felder: [],
    plaene: [['taktik', 'Taktik für Taktik'], ['alles', 'Alles auf einmal']],
    filter: 'taktik',
    beispiel: {
      titel: 'Bei Ausbreitung und Datenabfluss fehlen die meisten Erkennungen', untertitel: 'Abdeckung relevanter Techniken nach MITRE ATT&CK durch Erkennungsregeln', quelle: 'Detection Engineering, Beispieldaten',
      daten: { spalten: [{ k: 'taktik', label: 'Taktik', typ: 'text' }, { k: 'technik', label: 'Technik', typ: 'text' }, { k: 'abdeckung', label: 'Abdeckung', typ: 'auswahl' }],
        zeilen: [['Erstzugriff', 'T1566 Phishing', 'voll'], ['Erstzugriff', 'T1078 Gültige Konten', 'teilweise'], ['Erstzugriff', 'T1190 Öffentliche Anwendung', 'voll'],
          ['Ausführung', 'T1059 Skriptinterpreter', 'voll'], ['Ausführung', 'T1204 Nutzerausführung', 'teilweise'],
          ['Persistenz', 'T1098 Kontomanipulation', 'teilweise'], ['Persistenz', 'T1136 Konto anlegen', 'voll'],
          ['Rechteausweitung', 'T1068 Ausnutzung', 'keine'], ['Rechteausweitung', 'T1484 Gruppenrichtlinie', 'teilweise'],
          ['Zugangsdaten', 'T1003 Speicher auslesen', 'voll'], ['Zugangsdaten', 'T1539 Sitzungscookie', 'keine'], ['Zugangsdaten', 'T1110 Erraten', 'voll'],
          ['Ausbreitung', 'T1021 Fernzugriff', 'teilweise'], ['Ausbreitung', 'T1550 Token weitergeben', 'keine'], ['Ausbreitung', 'T1570 Werkzeugtransfer', 'keine'],
          ['Datenabfluss', 'T1567 Webdienst', 'keine'], ['Datenabfluss', 'T1041 Steuerkanal', 'teilweise'], ['Wirkung', 'T1486 Verschlüsselung', 'voll'], ['Wirkung', 'T1490 Wiederherstellung verhindern', 'teilweise']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const tak = Array.from(new Set(rows.map((r) => String(r.taktik))));
      const st3 = { voll: { f: T.c.primary, t: 'voll', sym: '●' }, teilweise: { f: T.seq[2], t: 'teilweise', sym: '◐' }, keine: { f: T.dark ? T.c.panel3 : T.grau.g100, t: 'keine', sym: '○' } };
      B.legende([{ name: B.t('voll abgedeckt'), color: st3.voll.f }, { name: B.t('teilweise'), color: st3.teilweise.f }, { name: B.t('keine Erkennung'), color: st3.keine.f, stroke: T.c.grenze }], { rechts: true });
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = tak.length, gap = 12, cw = (box.w - gap * (n - 1)) / n;
      const maxT = GS.max(tak.map((t) => rows.filter((r) => String(r.taktik) === t).length)), headH = lab * 2.6 + 50, ch = Math.min(96, (box.h - headH - 8 * (maxT - 1)) / maxT);
      tak.forEach((t, i) => {
        const x = box.x + i * (cw + gap), list = rows.filter((r) => String(r.taktik) === t), st = B.plan === 'taktik' ? i + 1 : 0; if (B.plan === 'taktik') B.schritt(i + 1, t);
        const cov = GS.sum(list.map((r) => (r.abdeckung === 'voll' ? 1 : r.abdeckung === 'teilweise' ? 0.5 : 0))) / list.length;
        B.text({ id: 'tk:' + i, x, y: box.y, w: cw, h: lab * 2.5, text: t, size: lab, weight: 700, color: 'title', align: 'center', va: 'middle', st, ord: 0, filt: { feld: 'taktik', wert: t }, kat: t });
        B.rect({ id: 'tk:' + i + ':b0', x, y: box.y + lab * 2.6, w: cw, h: 10, fill: 'panel2', st, ord: 0, dim: false });
        B.rect({ id: 'tk:' + i + ':b', x, y: box.y + lab * 2.6, w: cw * cov, h: 10, fill: cov >= 0.66 ? 'pos' : cov >= 0.4 ? 'primary' : 'neg', st, ord: 0, ef: 'wachsen', ori: 'links', tip: GS.tip(t, [B.t('{p} Abdeckung', { p: GS.mitEinheit(GS.fmt(cov * 100), '%') })]) });
        B.text({ id: 'tk:' + i + ':p', x, y: box.y + lab * 2.6 + 12, w: cw, text: GS.mitEinheit(GS.fmt(Math.round(cov * 100)), '%'), size: sm, color: 'muted', align: 'center', st, ord: 0 });
        list.forEach((r, j) => {
          const s = st3[r.abdeckung] || st3.keine, y = box.y + headH + j * (ch + 8);
          const base = { st, ord: 1 + j, kat: t, tip: GS.tip(r.technik, [t, B.t('Abdeckung: {a}', { a: B.t(s.t) })]) };
          B.rect(Object.assign({ id: 'te:' + i + ':' + j, x, y, w: cw, h: ch, fill: s.f, stroke: r.abdeckung === 'keine' ? 'grenze' : null, sw: r.abdeckung === 'keine' ? 2 : 0, dash: r.abdeckung === 'keine' ? 'fein' : null, rx: 4, ef: 'gleiten', bind: GS.D.cellBind(r, B, 'abdeckung') }, base));
          B.text(Object.assign({ id: 'te:' + i + ':' + j + ':t', x: x + 10, y: y + 4, w: cw - 20, h: ch - 8, text: s.sym + ' ' + r.technik, size: sm, color: GS.auf(s.f, T), va: 'middle', ef: 'gleiten', bind: GS.D.cellBind(r, B, 'technik') }, base));
        });
      });
    }
  });

  /* ================================================================ 57 Ereignisticker */
  GS.modul({
    key: 'ticker', gruppe: 'plan', name: 'Laufende Meldungen (Ticker)', symbol: 'vorfall',
    kurz: 'Laufende Meldungen von oben; neue schieben ältere nach unten.',
    felder: [{ k: 'ereignisse', typ: 'liste', label: 'Ereignisse (chronologisch)', sub: [{ k: 'zeit', typ: 'text', label: 'Zeit' }, { k: 'text', typ: 'text', label: 'Meldung' }, { k: 'schwere', typ: 'auswahl', label: 'Schwere', opt: [['hoch', 'hoch'], ['mittel', 'mittel'], ['niedrig', 'niedrig']] }, { k: 'quelle', typ: 'text', label: 'Quelle' }] }, { k: 'sichtbar', typ: 'zahl', label: 'Sichtbare Meldungen', std: 6 }],
    plaene: [['einzeln', 'Meldung für Meldung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Lage am Morgen: ein Vorfall in Bearbeitung, zwei Warnungen von außen', untertitel: 'Ereignisticker Sicherheitslage, 14. Mai 2026', quelle: 'SOC und Lagebild, Beispiel',
      felder: { sichtbar: 6, ereignisse: [
        { zeit: '06:40', text: 'Kritische Lücke in VPN-Gateway veröffentlicht', schwere: 'hoch', quelle: 'Hersteller' }, { zeit: '07:05', text: 'Prüfung: zwei Gateways betroffen, Patch verfügbar', schwere: 'mittel', quelle: 'Schwachstellenmanagement' },
        { zeit: '07:31', text: 'Alarm: Anmeldung aus ungewöhnlichem Land', schwere: 'hoch', quelle: 'SIEM' }, { zeit: '07:48', text: 'Konto gesperrt, Fall eröffnet', schwere: 'mittel', quelle: 'SOC' },
        { zeit: '08:15', text: 'Behördliche Warnung zu Betrugsmails', schwere: 'mittel', quelle: 'Behörde' }, { zeit: '08:40', text: 'Patch auf erstem Gateway eingespielt', schwere: 'niedrig', quelle: 'Netzbetrieb' }, { zeit: '09:10', text: 'Zweites Gateway gepatcht, Lücke geschlossen', schwere: 'niedrig', quelle: 'Netzbetrieb' }] }
    },
    build(g, B) {
      const T = B.T, el = B.liste('ereignisse'); if (!el.length) return B.warnung('Keine Ereignisse.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = el.length, vis = GS.clamp(Math.round(B.fn('sichtbar', 6)), 1, 20);
      const rh = Math.min(120, box.h / vis), einz = B.plan === 'einzeln';
      const sc = { hoch: T.c.neg, mittel: T.status.warnung, niedrig: T.c.lineStrong };
      el.forEach((e, i) => {
        if (einz) B.schritt(i + 1, (e.zeit || '') + ' ' + (e.text || ''));
        const k0 = einz ? i + 1 : 0, rowAt = (k) => (einz ? k - 1 - i : n - 1 - i); // Zeile 0 = oben
        const zv = {}; const yOf = (row) => box.y + row * rh;
        if (einz) for (let k = i + 2; k <= n; k++) { const row = rowAt(k); zv[k] = { y: yOf(row) }; }
        const auS = einz ? i + 1 + vis : (n - 1 - i >= vis ? 0 : null);
        if (!einz && n - 1 - i >= vis) return;
        const y0 = yOf(einz ? 0 : rowAt(0)), c = sc[e.schwere] || T.c.lineStrong;
        const base = { st: k0, ord: 0, aus: einz && auS <= n ? auS : undefined, tip: GS.tip((e.zeit || '') + '  ' + (e.text || ''), [e.quelle, B.t('Schwere: {s}', { s: B.t(e.schwere || 'niedrig') })]) };
        const mk = (o, dzv) => B[o.t](Object.assign(o, base, { zv: einz ? Object.fromEntries(Object.keys(zv).map((k) => [k, dzv(zv[k].y)])) : undefined, ef: 'gleiten', ori: 'oben' }));
        mk({ t: 'rect', id: 'tk:' + i + ':f', x: box.x, y: y0 + 4, w: box.w, h: rh - 8, fill: 'panel3', rx: 4 }, (y) => ({ y: y + 4 }));
        mk({ t: 'circle', id: 'tk:' + i + ':a', cx: box.x + 14, cy: y0 + rh / 2, r: 7, fill: c }, (y) => ({ cy: y + rh / 2 }));
        mk({ t: 'text', id: 'tk:' + i + ':z', x: box.x + 28, y: y0 + 4, w: 130, h: rh - 8, text: e.zeit || '', size: lab, weight: 700, color: 'title', va: 'middle' }, (y) => ({ y: y + 4 }));
        mk({ t: 'text', id: 'tk:' + i + ':t', x: box.x + 170, y: y0 + 4, w: box.w - 170 - 300, h: rh - 8, text: e.text || '', size: lab, weight: e.schwere === 'hoch' ? 700 : 400, va: 'middle', bind: 'felder.ereignisse.' + i + '.text' }, (y) => ({ y: y + 4 }));
        mk({ t: 'text', id: 'tk:' + i + ':q', x: box.x + box.w - 290, y: y0 + 4, w: 270, h: rh - 8, text: (e.quelle || '') + '  ·  ' + B.t(e.schwere || 'niedrig'), size: sm, color: e.schwere === 'hoch' ? 'negText' : 'muted', align: 'right', va: 'middle' }, (y) => ({ y: y + 4 }));
      });
    }
  });

  /* ================================================================ 58 Tabelle mit Balken und Kennzeichen */
  GS.modul({
    key: 'tabelle', gruppe: 'vergleich', name: 'Tabelle mit Balken und Kennzeichen', symbol: 'inventar',
    kurz: 'Tabelle mit horizontalen Linien, eingebettetem Balken für eine Zahlenspalte und Status als Kennzeichen (gut, warnung, kritisch, offen; auch hoch, mittel, niedrig; eigene Wörter über opt der Spalte, etwa [["kritisch", "hoch"]] oder [["hoch", "high"]]).',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }], frei: 'beliebig' },
    felder: [{ k: 'balken', typ: 'text', label: 'Spalte mit Balken (Kennung)', std: '' }, { k: 'statusSpalte', typ: 'text', label: 'Spalte mit Status (Kennung)', std: '' }, { k: 'sortieren', typ: 'text', label: 'Absteigend sortieren nach (Kennung)', std: '' }],
    plaene: [['std', 'Gemeinsamer Aufbau'], ['einzeln', 'Zeile für Zeile'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei kritische Dienstleister haben noch keine getestete Ausstiegsstrategie', untertitel: 'Kritische IKT-Dienstleister nach Vertragsvolumen', quelle: 'Informationsregister, Beispieldaten',
      felder: { balken: 'volumen', statusSpalte: 'status', sortieren: 'volumen' },
      daten: { spalten: [{ k: 'name', label: 'Dienstleister', typ: 'text' }, { k: 'funktion', label: 'Funktion', typ: 'text' }, { k: 'volumen', label: 'Volumen in Tsd. Euro', typ: 'zahl' }, { k: 'land', label: 'Standort', typ: 'text' }, { k: 'status', label: 'Ausstieg getestet', typ: 'auswahl', opt: STATUS }],
        zeilen: [['Cloud-Anbieter', 'Plattform', 4200, 'EU', 'warnung'], ['Lagerverwaltungssoftware', 'Kernsystem', 3100, 'DE', 'kritisch'], ['Zahlungsdienst', 'Zahlungen', 1250, 'DE', 'gut'], ['Rechenzentrum Nord', 'Betrieb', 980, 'DE', 'kritisch'], ['Monitoring-Dienst', 'Überwachung', 310, 'EU', 'gut']] }
    },
    build(g, B) {
      const T = B.T; let rows = B.zeilen(); const sp = B.spalten(); if (!rows.length || !sp.length) return B.warnung('Keine Daten.');
      const bk = B.f('balken', ''), sk = B.f('statusSpalte', ''), so = B.f('sortieren', '');
      if (so && sp.some((s) => s.k === so)) { const w = (r) => { const n = GS.zahlLesen(r[so]); return n == null ? -Infinity : n; }; rows = rows.slice().sort((a, b) => (w(a) === w(b) ? 0 : w(b) - w(a))); }
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = rows.length, headH = lab * 2.4, rh = Math.min(80, (box.h - headH) / n);
      const wts = sp.map((s) => (s.k === bk ? 2.4 : s.typ === 'zahl' ? 1 : s.k === sk ? 1.3 : 1.6)), tot = GS.sum(wts);
      let cx = box.x; const cols = sp.map((s, i) => { const c = { s, x: cx, w: box.w * wts[i] / tot }; cx += c.w; return c; });
      const bmax = bk ? GS.max(rows.map((r) => GS.num(r[bk]))) || 1 : 1;
      cols.forEach((c, i) => B.text({ id: 'h:' + i, x: c.x + 10, y: box.y, w: c.w - 20, h: headH - 8, text: c.s.label || c.s.k, size: lab, weight: 700, color: 'muted', va: 'bottom', align: c.s.typ === 'zahl' && c.s.k !== bk ? 'right' : 'left', st: 0, dim: false }));
      B.line({ id: 'h:l', x1: box.x, y1: box.y + headH, x2: box.x + box.w, y2: box.y + headH, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      const fremd = new Set();
      rows.forEach((r, i) => {
        const y = box.y + headH + i * rh, st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, String(r[sp[0].k]));
        const base = { st, ord: i, kat: String(r[sp[0].k]) };
        cols.forEach((c, j) => {
          const v = r[c.s.k], bind = GS.D.cellBind(r, B, c.s.k);
          /* leere Zahlenzelle: in der Tabelle sichtbar als Strich, ohne Balken */
          if (c.s.typ === 'zahl' && GS.zahlLesen(v) == null) B.text(Object.assign({ id: 'z:' + i + ':' + j, x: c.x + 10, y, w: c.w - 20, h: rh, text: '–', size: lab, color: 'muted', va: 'middle', align: c.s.k === bk ? 'left' : 'right', bind }, base));
          else if (c.s.k === bk) {
            const n2 = GS.num(v), bw = (c.w - 130) * n2 / bmax;
            B.rect(Object.assign({ id: 'z:' + i + ':' + j + ':b', x: c.x + 10, y: y + rh * 0.3, w: Math.max(2, bw), h: rh * 0.4, fill: 'primary', ef: 'wachsen', ori: 'links', bind }, base));
            B.text(Object.assign({ id: 'z:' + i + ':' + j, x: c.x + 20 + bw, y: y, h: rh, w: 110, text: GS.fmt(n2), size: lab, va: 'middle', ef: 'zaehlen', zahl: { wert: n2, dec: GS.decFor([n2]) }, dl: 0.3 }, base));
          } else if (c.s.k === sk) {
            const sl = GS.statusLesen(B, v, c.s.opt); if (sl.fremd) fremd.add(sl.text);
            GS.statusMarke(B, 'z:' + i + ':' + j + ':m', c.x + 24, y + rh / 2, sl.s, base, 11);
            B.text(Object.assign({ id: 'z:' + i + ':' + j, x: c.x + 46, y, w: c.w - 56, h: rh, text: sl.text, size: sm, weight: 700, color: sl.s === 'kritisch' ? 'negText' : 'text', va: 'middle', maxLines: 2, bind }, base));
          } else B.text(Object.assign({ id: 'z:' + i + ':' + j, x: c.x + 10, y, w: c.w - 20, h: rh, text: c.s.typ === 'zahl' ? GS.fmt(GS.num(v)) : String(v == null ? '' : v), size: lab, weight: j === 0 ? 700 : 400, va: 'middle', align: c.s.typ === 'zahl' ? 'right' : 'left', maxLines: 2, bind }, base));
        });
        B.line(Object.assign({ id: 'z:' + i + ':l', x1: box.x, y1: y + rh, x2: box.x + box.w, y2: y + rh, stroke: 'line', sw: 1.5, role: 'tabelle', dim: false }, base));
      });
      if (fremd.size) B.warnung('Status „{w}“ ist kein bekannter Wert und erscheint ohne Farbe; bekannt sind gut, warnung, kritisch, offen sowie hoch, mittel, niedrig.', { w: Array.from(fremd).slice(0, 3).join('“, „') });
    }
  });

  /* ================================================================ 59 Standortschema */
  GS.modul({
    key: 'standorte', gruppe: 'struktur', name: 'Standortschema', symbol: 'lokal',
    kurz: 'Schematische Karte ohne Geodaten: Regionen, Standorte und Verbindungen mit Status.',
    felder: [{ k: 'regionen', typ: 'liste', label: 'Regionen', sub: [{ k: 'text', typ: 'text', label: 'Region' }, { k: 'x', typ: 'zahl', label: 'x (0 bis 100)' }, { k: 'y', typ: 'zahl', label: 'y (0 bis 100)' }, { k: 'w', typ: 'zahl', label: 'Breite' }, { k: 'h', typ: 'zahl', label: 'Höhe' }] },
      { k: 'standorte', typ: 'liste', label: 'Standorte', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'x', typ: 'zahl', label: 'x (0 bis 100)' }, { k: 'y', typ: 'zahl', label: 'y (0 bis 100)' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['rz', 'Rechenzentrum'], ['buero', 'Büro'], ['cloud', 'Cloud-Region'], ['dienstleister', 'Dienstleister']] }, { k: 'status', typ: 'auswahl', label: 'Status', opt: STATUS }] },
      { k: 'verbindungen', typ: 'liste', label: 'Verbindungen', sub: [{ k: 'von', typ: 'text', label: 'Von' }, { k: 'nach', typ: 'text', label: 'Nach' }, { k: 'text', typ: 'text', label: 'Beschriftung' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['primaer', 'primär'], ['backup', 'Ersatzweg']] }] }],
    plaene: [['std', 'Regionen, Standorte, Verbindungen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Beide Rechenzentren laufen, die Ersatzverbindung nach Süd ist gestört', untertitel: 'Lage der Standorte und Verbindungen, 14. Mai 2026, 09:30 Uhr', quelle: 'Netzbetrieb, Beispiel',
      felder: { regionen: [{ text: 'Region Nord', x: 2, y: 4, w: 46, h: 50 }, { text: 'Region Süd', x: 52, y: 40, w: 46, h: 56 }, { text: 'Cloud (EU)', x: 2, y: 62, w: 40, h: 34 }],
        standorte: [{ id: 'rz1', text: 'Rechenzentrum Nord', x: 14, y: 22, art: 'rz', status: 'gut' }, { id: 'hq', text: 'Zentrale', x: 34, y: 40, art: 'buero', status: 'gut' }, { id: 'rz2', text: 'Rechenzentrum Süd', x: 70, y: 62, art: 'rz', status: 'gut' }, { id: 'f2', text: 'Filiale Süd', x: 88, y: 84, art: 'buero', status: 'warnung' }, { id: 'cl', text: 'Cloud-Region Mitte', x: 18, y: 80, art: 'cloud', status: 'gut' }, { id: 'dl', text: 'Dienstleister Betrieb', x: 80, y: 18, art: 'dienstleister', status: 'offen' }],
        verbindungen: [{ von: 'rz1', nach: 'rz2', text: 'Spiegelung', art: 'primaer' }, { von: 'hq', nach: 'rz1', art: 'primaer' }, { von: 'hq', nach: 'rz2', text: 'Ersatzweg gestört', art: 'backup' }, { von: 'rz2', nach: 'f2', art: 'primaer' }, { von: 'rz1', nach: 'cl', text: 'Express-Verbindung', art: 'primaer' }, { von: 'dl', nach: 'rz1', text: 'Fernwartung', art: 'backup' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const X = (v) => box.x + GS.clamp(GS.num(v), 0, 100) / 100 * box.w, Y = (v) => box.y + GS.clamp(GS.num(v), 0, 100) / 100 * box.h;
      const s1 = B.plan === 'alles' ? 0 : 1, s2 = B.plan === 'alles' ? 0 : 2; B.schritt(0, B.t('Regionen')); B.schritt(1, B.t('Standorte')); B.schritt(2, B.t('Verbindungen'));
      B.liste('regionen').forEach((r, i) => { B.rect({ id: 'rg:' + i, x: X(r.x), y: Y(r.y), w: GS.num(r.w) / 100 * box.w, h: GS.num(r.h) / 100 * box.h, fill: 'panel3', stroke: 'line', sw: 2, rx: 10, st: 0, dim: false }); B.text({ id: 'rg:' + i + ':t', x: X(r.x) + 18, y: Y(r.y) + 12, text: r.text || '', size: lab, weight: 700, color: 'muted', st: 0, dim: false, bind: 'felder.regionen.' + i + '.text' }); });
      const sl = B.liste('standorte'), ids = GS.listeIds(sl, 's'), R = new Map(), sym = { rz: 'server', buero: 'organisation_haus', cloud: 'cloud', dienstleister: 'partner' };
      /* Höhe nach dem längsten Namen: ein zweizeiliger Name samt Statuszeile bleibt im Kasten */
      const nw = 250, nh = GS.max([76].concat(sl.map((s) => GS.knotenMass(B, { text: s.text, untertext: statusText(B, s.status || 'offen'), symbol: 'lokal' }, { w: nw, iconSize: 36 }).h)));
      sl.forEach((s, i) => R.set(ids[i], { x: X(s.x) - nw / 2, y: Y(s.y) - nh / 2, w: nw, h: nh }));
      /* Beschriftung einer Verbindung an der ersten Stelle ab der Mitte, die kein Standort (mit Statusmarke) und keine andere Beschriftung verdeckt */
      const belegt = [...R.values()].map((r) => ({ x: r.x - 8, y: r.y - 20, w: r.w + 24, h: r.h + 28 }));
      B.liste('verbindungen').forEach((v, i) => {
        const a = R.get(String(v.von)), b = R.get(String(v.nach)); if (!a || !b) return;
        const bk = v.art === 'backup', pts = GS.route(a, b, {});
        const tw = v.text ? GS.textW(v.text, sm, 400, T) + 14 : 0, lq = (t) => { const m = GS.polyPunkt(pts, t); return { x: m[0] - tw / 2, y: m[1] - sm * 0.75, w: tw, h: sm * 1.5 }; };
        const lb = v.text ? [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82].map(lq).find((q) => GS.S.frei(belegt, q)) || lq(0.5) : null; if (lb) belegt.push(lb);
        GS.kanteZeichnen(B, { id: 'vb' + i, von: String(v.von), nach: String(v.nach), text: v.text, dash: bk ? 'dash' : null }, { pts, label: lb }, { st: s2, ord: i }, { stroke: bk ? 'lineStrong' : 'primary', sw: bk ? 3 : 5, arrow: null });
      });
      sl.forEach((s, i) => {
        const r = R.get(ids[i]), stt = s.status || 'offen';
        GS.knotenZeichnen(B, { id: ids[i], text: s.text, untertext: statusText(B, stt), symbol: sym[s.art] || 'lokal', art: 'standard', bindText: 'felder.standorte.' + i + '.text', tip: GS.tip(s.text, [statusText(B, stt)]) }, r, { st: s1, ord: i }, { iconSize: 36 });
        GS.statusMarke(B, 'sm:' + ids[i], r.x + r.w - 4, r.y + 4, stt, { st: s1, ord: i, dl: 0.3 }, 12);
      });
    }
  });

  /* ================================================================ 60 Altersstruktur */
  GS.modul({
    key: 'alter', gruppe: 'anteile', name: 'Altersstruktur', symbol: 'frist',
    kurz: 'Offene Punkte nach Altersklasse und Schwere, mit Markierung über der Frist.',
    daten: { spalten: [{ k: 'klasse', label: 'Altersklasse', typ: 'text' }, { k: 'kritisch', label: 'Kritisch', typ: 'zahl' }, { k: 'hoch', label: 'Hoch', typ: 'zahl' }, { k: 'mittel', label: 'Mittel', typ: 'zahl' }, { k: 'niedrig', label: 'Niedrig', typ: 'zahl' }] },
    felder: [{ k: 'frist', typ: 'zahl', label: 'Frist überschritten ab Klasse (Nummer)', std: 3 }, { k: 'fristText', typ: 'text', label: 'Beschriftung', std: 'über der Frist' }],
    plaene: [['std', 'Gemeinsamer Aufbau'], ['einzeln', 'Klasse für Klasse'], ['alles', 'Alles auf einmal']],
    perioden: true,
    beispiel: {
      titel: '61 Schwachstellen sind älter als 30 Tage, davon 9 kritische', untertitel: 'Offene Schwachstellen nach Alter und Schweregrad', quelle: 'Schwachstellenmanagement, Beispieldaten', felder: { frist: 3, fristText: 'über SLA (30 Tage)' },
      daten: { spalten: [{ k: 'klasse', label: 'Alter', typ: 'text' }, { k: 'kritisch', label: 'Kritisch', typ: 'zahl' }, { k: 'hoch', label: 'Hoch', typ: 'zahl' }, { k: 'mittel', label: 'Mittel', typ: 'zahl' }, { k: 'niedrig', label: 'Niedrig', typ: 'zahl' }],
        zeilen: [['bis 7 Tage', 14, 38, 61, 40], ['8 bis 30 Tage', 11, 29, 52, 33], ['31 bis 90 Tage', 6, 14, 18, 9], ['über 90 Tage', 3, 4, 5, 2]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const R = GS.D.reihen(B); B.luecke(GS.sum(rows.map((r) => R.filter((s) => GS.zahlLesen(r[s.k]) == null).length)));
      const cols = R.map((r, i) => [T.c.neg, T.status.warnung, T.seq[3], T.seq[1]][i] || B.ser(i));
      B.legende(R.map((r, i) => ({ name: r.label, color: cols[i], grp: r.k })));
      const box = B.box, lab = B.fs('label'), txt = B.fs('text'), sm = B.fs('klein'), n = rows.length, fr = B.fn('frist', 99) - 1;
      const labW = Math.min(box.w * 0.22, GS.max(rows.map((r) => GS.textW(String(r.klasse), txt, 700, T))) + 30), totW = 120;
      const tot = rows.map((r) => GS.sum(R.map((s) => GS.num(r[s.k])))), xs = GS.lin(0, GS.max(tot) || 1, box.x + labW, box.x + box.w - totW);
      const rh = Math.min(110, box.h / n), y0 = box.y + (box.h - rh * n) / 2, bh = rh * 0.58;
      rows.forEach((r, i) => {
        const y = y0 + i * rh + rh / 2, st = B.plan === 'einzeln' ? i + 1 : 0, over = fr >= 0 && i >= fr; if (B.plan === 'einzeln') B.schritt(i + 1, String(r.klasse));
        const base = { st, ord: i, kat: String(r.klasse) };
        B.text(Object.assign({ id: 'kl:' + i, x: box.x, y, vAnchor: 'middle', w: labW - 20, text: String(r.klasse), size: txt, weight: over ? 700 : 400, color: over ? 'negText' : 'text', bind: GS.D.cellBind(r, B, 'klasse') }, base));
        let acc = 0;
        R.forEach((s, j) => {
          if (GS.zahlLesen(r[s.k]) == null) return;
          const v = GS.num(r[s.k]), x = xs(acc), w = xs(acc + v) - x; acc += v;
          B.rect(Object.assign({ id: 'sg:' + String(r.klasse) + ':' + s.k, x, y: y - bh / 2, w: Math.max(0, w), h: bh, fill: cols[j], stroke: 'bg', sw: 2, ef: 'wachsen', ori: 'links', grp: s.k, tip: GS.tip(String(r.klasse) + '  ·  ' + s.label, [String(v)]), bind: GS.D.cellBind(r, B, s.k) }, base));
          if (w > GS.textW(String(v), sm, 700, T) + 12) B.text(Object.assign({ id: 'sv:' + String(r.klasse) + ':' + s.k, x, y: y - bh / 2, w, h: bh, text: String(v), size: sm, weight: 700, color: GS.auf(cols[j], T), align: 'center', va: 'middle', grp: s.k, dl: 0.3 }, base));
        });
        B.text(Object.assign({ id: 'tot:' + i, x: xs(tot[i]) + 14, y, vAnchor: 'middle', text: GS.fmt(tot[i]), size: txt, weight: 700, ef: 'zaehlen', zahl: { wert: tot[i], dec: 0 }, dl: 0.4 }, base));
      });
      if (fr >= 0 && fr < n) {
        const yb = y0 + fr * rh + 4, ye = y0 + n * rh - 4, xb = box.x + 6;
        const over = rows.slice(fr), sum = GS.sum(over.map((r) => GS.sum(R.map((s) => GS.num(r[s.k])))));
        const stF = B.plan === 'einzeln' ? n + 1 : 0; if (B.plan === 'einzeln') B.schritt(n + 1, B.f('fristText', B.t('über der Frist')));
        B.rect({ id: 'frist', x: box.x - 6, y: yb, w: box.w + 12, h: ye - yb, fill: null, stroke: 'grenze', sw: 3, dash: 'dash', rx: 8, st: stF, ef: 'zeichnen' });
        B.text({ id: 'frist:t', x: box.x + box.w - 6, y: yb - sm * 1.5, anchor: 'end', text: GS.fmt(sum) + ' ' + B.f('fristText', ''), size: lab, weight: 700, color: 'negText', st: stF, dl: 0.4, fill: T.c.bg });
        void xb;
      }
    }
  });

  /* ================================================================ Lagebild (Komposition) */
  GS.modul({
    key: 'lagebild', gruppe: 'frei', name: 'Lagebild (mehrere Grafiken)', symbol: 'kennzahl',
    kurz: 'Mehrere Grafiken des Projekts in einem Raster, mit gemeinsamem Filter und Zeitregler.',
    felder: [{ k: 'spalten', typ: 'zahl', label: 'Spalten', std: 3 }, { k: 'zeilen', typ: 'zahl', label: 'Zeilen', std: 2 },
      { k: 'kacheln', typ: 'liste', label: 'Kacheln', sub: [{ k: 'grafik', typ: 'grafik', label: 'Grafik' }, { k: 'spalte', typ: 'zahl', label: 'Spalte' }, { k: 'zeile', typ: 'zahl', label: 'Zeile' }, { k: 'breite', typ: 'zahl', label: 'Breite (Spalten)' }, { k: 'hoehe', typ: 'zahl', label: 'Höhe (Zeilen)' }, { k: 'titel', typ: 'text', label: 'Titel der Kachel (leer = Untertitel der Grafik)' }] }],
    plaene: [['kachel', 'Kachel für Kachel'], ['alles', 'Alles auf einmal']],
    beispiel: { titel: 'Lagebild Informationssicherheit', untertitel: '', quelle: '', kennzeichnung: 'beispiel', felder: { spalten: 3, zeilen: 2, kacheln: [] } },
    async build(g, B) {
      const T = B.T, proj = B.ctx.projekt || { grafiken: [] }, kl = B.liste('kacheln');
      const box = B.box, C = Math.max(1, Math.round(B.fn('spalten', 3))), Rn = Math.max(1, Math.round(B.fn('zeilen', 2))), gap = 28;
      const cw = (box.w - gap * (C - 1)) / C, ch = (box.h - gap * (Rn - 1)) / Rn;
      if (!kl.length) { B.text({ id: 'leer', x: box.x, y: box.y, w: box.w, h: box.h, text: B.t('Fügen Sie im Feld „Kacheln“ Grafiken aus diesem Projekt hinzu.'), size: B.fs('text'), color: 'muted', align: 'center', va: 'middle' }); return; }
      let auto = 0;
      for (let i = 0; i < kl.length; i++) {
        const k = kl[i], g1 = (proj.grafiken || []).find((x) => x.id === k.grafik);
        if (!g1 || g1.modul === 'lagebild' || g1.modul === 'szene' && !g1.szene) continue;
        const Z = GS.Zeichenschutz, m = GS.MODULE[g1.modul], g2 = Z.begrenze(g1).g;
        let c = k.spalte ? Math.round(GS.num(k.spalte)) - 1 : auto % C, r = k.zeile ? Math.round(GS.num(k.zeile)) - 1 : Math.floor(auto / C); auto++;
        const bw = Math.max(1, Math.round(GS.num(k.breite) || 1)), bh = Math.max(1, Math.round(GS.num(k.hoehe) || 1));
        const x = box.x + c * (cw + gap), y = box.y + r * (ch + gap), w = bw * cw + (bw - 1) * gap, h = bh * ch + (bh - 1) * gap;
        const st = B.plan === 'kachel' ? i + 1 : 0; if (B.plan === 'kachel') B.schritt(i + 1, k.titel || g2.untertitel || g2.titel);
        const i0 = B.root.els.length;
        B.rect({ id: 'k' + i + ':f', x, y, w, h, fill: 'panel3', rx: 6, st, dim: false, link: { grafik: g2.id } });
        const tt = B.text({ id: 'k' + i + ':t', x: x + 20, y: y + 14, w: w - 40, text: k.titel || g2.untertitel || g2.titel || '', size: B.fs('label'), weight: 700, color: 'title', maxLines: 2, st, bind: 'felder.kacheln.' + i + '.titel' });
        const kf = GS.clamp(Math.min(w / 1700, h / 820) * 1.25, 0.72, 1);
        const sub = B.sub({ x: x + 20, y: tt.y + tt.h + 14, w: w - 40, h: y + h - (tt.y + tt.h + 14) - 16 }, 'k' + i + ':', g2, kf);
        sub.plan = 'alles';
        if (!m || Z.gesperrt(g1)) Z.kasten(sub, sub.box, GS.tg(Z.TEXTE[m ? 'gesperrt' : 'unbekannt']));
        else try { await m.build(g2, sub); } catch (e) { B.warnung('Kachel {n}: {f}', { n: i + 1, f: e.message }); }
        B.root.els.slice(i0).forEach((e) => { e.st = st; e.kachel = i; e.aus = undefined; if (e.zv) { const keys = Object.keys(e.zv).map(Number); const last = Math.max(...keys); e.zv = { [st]: Object.assign({}, ...keys.filter((q) => q <= last).map((q) => e.zv[q])) }; } });
      }
    }
  });
})();
