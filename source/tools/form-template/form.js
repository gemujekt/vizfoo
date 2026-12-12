/* vizfoo · form "__KEY__", created with tools/new-form.js from tools/form-template/form.js.

   This file registers one form (module). The build loads every file in src/forms/ automatically, so you never edit a shared list.
   German is the source language of the code: every visible German text below is also the key of an English entry in
   __KEY__.en.js next to this file. Change a German text here, change the key there too (or run the language tool, see below).

   Rules every form follows (details in DEVELOPMENT.md, "Design rules for every module"):
   - Colors only through color roles of the design ('primary', 'accent', 'accentText', 'muted', 'lineStrong', B.ser(i) …), never hex values.
   - Font sizes only through B.fs('titel' | 'text' | 'label' | 'klein'). Nothing is smaller than 20 px.
   - Visible texts that the form writes into the graphic go through B.t('German text'), warnings through B.warnung('German text').
   - The data column key 'periode' is reserved: it switches on the time slider. Use another key for months or years.
   - Color is never the only signal: add a shape, a line style or a word (here: filled dot = target reached, ring = below).
   - Connectors are straight or right-angled. No shadows.
   - Keep the example short: titles, labels and names must fit in German and English at 20 px.

   Useful commands (in source/):
     python3 build.py                              build dist/vizfoo.html
     node tools/modulbild.js __KEY__               preview image in module-images/__KEY__.png, reports overflow and small text
     node tools/sprache.js pruefen __KEY__         English check: missing translations, German-looking text, overflow
     node tools/sprache.js vorlage forms/__KEY__.js   add missing keys to __KEY__.en.js (keeps your translations) */
'use strict';

GS.modul({
  key: '__KEY__',                    // unique key, also stored in project files; never change it after a release
  gruppe: '__GROUP__',               // group in the library, one of GS.GRUPPEN in src/01-szene.js
  name: 'Rangfolge mit Zielmarke',   // name in the library (German; English in __KEY__.en.js)
  symbol: 'ziel',                    // icon term of the library entry (see editions/neutral/symbols/symbols.json, "begriffe")
  kurz: 'Werte je Zeile als Punkte auf einer Linie, mit einer senkrechten Zielmarke. Gefüllte Punkte erreichen das Ziel, Ringe liegen darunter.',

  /* Data table: columns with key (k), label and type ('text', 'zahl' = number). Users edit it in the "Data" tab. */
  daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }] },

  /* Fields in the "Content" tab. typ: 'text', 'area' (long text), 'zahl' (number), 'bool', 'auswahl' (choice, opt: [[value, label], …]), 'liste' …
     std is the default value; hilfe is a short hint below the field. */
  felder: [
    { k: 'ziel', typ: 'zahl', label: 'Zielwert', std: '', hilfe: 'leer = ohne Zielmarke' },
    { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Punkte, Tage' },
    { k: 'sortieren', typ: 'bool', label: 'Absteigend sortieren', std: true }
  ],

  /* Animation plans: the first one is the default. B.plan tells build() which one is active. */
  plaene: [['std', 'Ziel, dann Werte, dann Abweichungen'], ['alles', 'Alles auf einmal']],

  /* Sample content for a new graphic. Titles are statements (action titles); the source says "Beispieldaten" (sample data). */
  beispiel: {
    titel: 'Fünf von sieben Standorten erreichen das Ziel',
    untertitel: 'Kundenzufriedenheit je Standort, Punkte von 100, 2026',
    quelle: 'Kundenbefragung, Beispieldaten',
    felder: { ziel: 75 },
    daten: {
      spalten: [{ k: 'name', label: 'Standort', typ: 'text' }, { k: 'wert', label: 'Punkte', typ: 'zahl' }],
      zeilen: [['Hamburg', 86], ['Berlin', 81], ['Köln', 79], ['München', 77], ['Leipzig', 76], ['Bremen', 71], ['Dresden', 64]]
    }
  },

  /* build(g, B) draws the graphic. g is the graphic (fields in g.felder, data in g.daten), B is the builder:
     B.box is the free area below title and subtitle, B.zeilen() the data rows as objects ({ name, wert, _i }),
     B.f / B.fn / B.fb read a field as text / number / boolean. Every element gets a unique id and a step (st). */
  build(g, B) {
    const D = GS.D, T = B.T, box = B.box;
    let rows = B.zeilen().map((r) => Object.assign({}, r, { v: GS.num(r.wert) })).filter((r) => isFinite(r.v));
    if (!rows.length) return B.warnung('Keine Daten.');
    if (B.fb('sortieren', true)) rows = rows.slice().sort((a, b) => b.v - a.v);

    const ein = D.einheit(B), dec = D.dec(B, rows.map((r) => r.v));
    const zielRoh = B.f('ziel', ''), ziel = zielRoh === '' ? null : GS.num(zielRoh), mitZiel = ziel != null && isFinite(ziel);
    const fz = (v) => GS.mitEinheit(GS.fmt(v, dec), ein);          // number with unit in the language of the graphic
    const lab = B.fs('label'), sm = B.fs('klein');

    /* Steps of the plan 'std': 1 target, 2 values, 3 rows below the target. Plan 'alles' shows everything in step 0. */
    const std = B.plan === 'std', unter = mitZiel ? rows.filter((r) => r.v < ziel) : [];
    const stZiel = std && mitZiel ? B.schritt(1, B.t('Zielmarke')) : 0;
    const stWerte = std ? B.schritt(stZiel + 1, B.t('Werte je Zeile')) : 0;
    if (std && unter.length) B.schritt(stWerte + 1, B.t('Unter dem Ziel'));

    /* Layout: names on the left, value labels on the right, the scale in between */
    const nameW = Math.min(box.w * 0.3, GS.max(rows.map((r) => GS.textW(r.name, lab, 400, T))) + 24);
    const hi = GS.max(rows.map((r) => r.v).concat(mitZiel ? [ziel] : [])), lo = Math.min(0, GS.min(rows.map((r) => r.v)));
    const wertW = GS.max(rows.map((r) => GS.textW(fz(r.v), lab, 700, T))) + 40;
    const kopf = mitZiel ? sm * 2 : 0, fuss = unter.length ? sm * 2 : 0, x0 = box.x + nameW, x1 = box.x + box.w - wertW;
    const zeileH = Math.min(96, (box.h - kopf - fuss) / rows.length), y0 = box.y + kopf, rad = Math.max(8, Math.min(14, zeileH * 0.22));
    const X = GS.lin(lo, hi > lo ? hi : lo + 1, x0, x1);

    /* Baseline (role 'achse' marks it as axis for export and checks) */
    B.line({ id: 'basis', role: 'achse', x1: X(lo), y1: y0, x2: X(lo), y2: y0 + zeileH * rows.length, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });

    /* Target marker: vertical dashed line with a label above it */
    if (mitZiel) {
      const xz = X(ziel);
      B.line({ id: 'ziel', role: 'referenz', x1: xz, y1: y0 - 6, x2: xz, y2: y0 + zeileH * rows.length, stroke: 'accent', sw: 3, dash: 'fein', st: stZiel, ef: 'zeichnen', ori: 'oben', dim: false });
      B.text({ id: 'ziel:t', x: xz, y: box.y, anchor: 'middle', text: B.t('Ziel {v}', { v: fz(ziel) }), size: sm, weight: 700, color: 'accentText', st: stZiel, ef: 'einblenden', dim: false });
    }

    rows.forEach((r, i) => {
      const cy = y0 + zeileH * (i + 0.5), xv = X(r.v), erreicht = !mitZiel || r.v >= ziel, grp = 'z' + r._i;
      const tip = GS.tip(r.name, [fz(r.v), mitZiel ? (erreicht ? B.t('Ziel erreicht') : B.t('unter dem Ziel')) : null]);
      B.text({ id: 'name:' + r._i, x: box.x, y: cy, vAnchor: 'middle', w: nameW - 16, text: r.name, size: lab, color: 'text', maxLines: 1, st: 0, ef: 'einblenden', grp });
      B.line({ id: 'stiel:' + r._i, x1: X(lo), y1: cy, x2: xv, y2: cy, stroke: 'lineStrong', sw: 3, st: stWerte, ord: i, ef: 'zeichnen', ori: 'links', grp });
      B.circle({ id: 'punkt:' + r._i, cx: xv, cy, r: rad, fill: erreicht ? 'primary' : 'bg', stroke: 'primary', sw: erreicht ? 0 : 4, st: stWerte, ord: i, dl: 0.4, ef: 'wachsen', grp });
      B.text({ id: 'wert:' + r._i, x: xv + rad + 12, y: cy, vAnchor: 'middle', text: fz(r.v), size: lab, weight: 700, color: 'text', st: stWerte, ord: i, dl: 0.5, ef: 'zaehlen', zahl: D.zahl(r.v, dec, ein), grp });
      /* invisible hit area: tooltip, and a click in the graphic jumps to the value in the data table (bind) */
      B.rect({ id: 'hit:' + r._i, x: box.x, y: cy - zeileH / 2, w: box.w, h: zeileH, hit: true, st: stWerte, tip, bind: D.cellBind(r, B, 'wert'), grp });
    });

    /* Step 3: a note below the target line, and the rows below the target are highlighted (everything else is dimmed).
       A step only exists if at least one element appears in it (st), so the note is what creates step 3. */
    if (unter.length) {
      const st = std ? stWerte + 1 : 0, txt = B.tn(unter.length, '1 Wert unter dem Ziel', '{n} Werte unter dem Ziel'), w = GS.textW(txt, sm, 700, T) + 2;
      B.text({ id: 'unter', x: GS.clamp(X(ziel) - w / 2, box.x, box.x + box.w - w), y: y0 + zeileH * rows.length + sm * 0.6, w, text: txt, size: sm, weight: 700, color: 'accentText', st, ef: 'einblenden' });
      if (std) B.hebe(st, ['unter'].concat(...unter.map((r) => ['punkt:' + r._i, 'wert:' + r._i, 'name:' + r._i])));
    }
  }
});
