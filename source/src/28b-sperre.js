/* Vizfoo · Freizuhaltende Flächen: Dialog für das Design und für eine einzelne Folie (Berechnung in 04-rahmen.js) */
'use strict';

(() => {
  const A = GS.App, esc = GS.esc, tt = (s, p) => GS.t(s, p);
  const RAND = [['oben', 'Oben'], ['unten', 'Unten'], ['links', 'Links'], ['rechts', 'Rechts']];

  /* Kurzbeschreibung einer Angabe, etwa „unten 90, Ecke oben rechts 300 × 120“ */
  A.sperreText = (o) => {
    if (GS.sperreLeer(o)) return tt('keine');
    const t = RAND.filter((r) => o[r[0]]).map((r) => tt(r[1]).toLowerCase() + ' ' + o[r[0]]);
    GS.ECKEN.forEach((k) => { const e = o.ecken[k[0]]; if (e) t.push(tt('Ecke {e} {b} × {h}', { e: tt(k[1]).toLowerCase(), b: e.b, h: e.h })); });
    if (o.ohne.length) t.push(tt('ohne {l}', { l: o.ohne.map((k) => tt(GS.SPERRE_OHNE.find((x) => x[0] === k)[1])).join(', ') }));
    return t.join(', ');
  };

  /* o: { titel, hinweis, wert, fertig(wert oder null) } */
  A.sperreDialog = (o) => {
    const w = GS.sperreNorm(o.wert || {}) || GS.sperreNorm({});
    const zahl = (id, v, lab) => '<div class="feld"><label for="' + id + '">' + esc(lab) + '</label><input type="number" id="' + id + '" min="0" step="10" value="' + (v || 0) + '"></div>';
    const html = '<p class="hilfe">' + esc(o.hinweis) + '</p>' +
      '<h3>' + esc(tt('Randstreifen')) + '</h3><div class="zwei">' + RAND.map((r) => zahl('sp-' + r[0], w[r[0]], tt(r[1]))).join('') + '</div>' +
      '<h3>' + esc(tt('Rechtecke in den Ecken')) + '</h3><p class="hilfe">' + esc(tt('Etwa für ein Logo: Der Titel und die Fußzeile weichen aus, die Grafik beginnt darunter oder endet darüber.')) + '</p>' +
      GS.ECKEN.map((k) => { const e = w.ecken[k[0]] || {}; return '<div class="zwei">' + zahl('sp-' + k[0] + '-b', e.b, tt('{e}: Breite', { e: tt(k[1]) })) + zahl('sp-' + k[0] + '-h', e.h, tt('{e}: Höhe', { e: tt(k[1]) })) + '</div>'; }).join('') +
      '<h3>' + esc(tt('Die Vorlage schreibt selbst')) + '</h3>' +
      GS.SPERRE_OHNE.map((k) => '<div class="feld zeile"><input type="checkbox" class="schalter" id="sp-ohne-' + k[0] + '"' + (w.ohne.includes(k[0]) ? ' checked' : '') + '><label for="sp-ohne-' + k[0] + '">' + esc(tt(k[1])) + '</label></div>').join('') +
      '<p class="hilfe">' + esc(tt('Angaben in Pixeln einer Folie mit 1920 × 1080 Pixeln; in PowerPoint entspricht 1 cm rund 57 Pixeln. Die Flächen erscheinen in der Bearbeitung gestrichelt und bleiben in allen Exporten leer.')) + '</p>';
    const lesen = (d) => { const v = (id) => +((d.querySelector('#' + id) || {}).value || 0), x = { ecken: {}, ohne: [] };
      RAND.forEach((r) => { x[r[0]] = v('sp-' + r[0]); });
      GS.ECKEN.forEach((k) => { x.ecken[k[0]] = { b: v('sp-' + k[0] + '-b'), h: v('sp-' + k[0] + '-h') }; });
      GS.SPERRE_OHNE.forEach((k) => { if ((d.querySelector('#sp-ohne-' + k[0]) || {}).checked) x.ohne.push(k[0]); });
      return GS.sperreNorm(x); };
    A.dialog({ titel: o.titel, inhalt: html, knoepfe: [[tt('Abbrechen'), null], [tt('Keine Flächen'), () => { o.fertig(null); }], [tt('Übernehmen'), (d) => { const x = lesen(d); o.fertig(GS.sperreLeer(x) ? null : x); }, true]] });
  };

  /* Angabe für das aktuelle Design setzen (null: keine) */
  A.sperreDesignSetzen = (x) => {
    const id = A.p.meta.gestaltung, T = GS.theme(id), n = x && !GS.sperreLeer(GS.sperreNorm(x)) ? GS.sperreNorm(x) : null;
    A.commit(() => { const m = Object.assign({}, A.p.meta.sperren || {}); if (n) m[id] = n; else if (T && T.sperre) m[id] = 'keine'; else delete m[id]; if (Object.keys(m).length) A.p.meta.sperren = m; else delete A.p.meta.sperren; }, { was: 'alles' });
    if (A.thumbCache) A.thumbCache.clear();
  };
  A.sperreDesignDialog = () => {
    const T = GS.theme(A.p.meta.gestaltung), name = GS.Design ? GS.Design.name(T) : T.name;
    A.sperreDialog({ titel: tt('Freizuhaltende Flächen im Design „{n}“', { n: name }), wert: GS.sperreDesign(T, A.p),
      hinweis: tt('Bereiche der Folie, in die eine fremde Vorlage schreibt oder die frei bleiben müssen. Vizfoo ordnet Titel, Grafik und Fußzeile nur in der übrigen Fläche an. Gilt für alle Grafiken mit diesem Design; einzelne Folien können abweichen (Reiter „Grafik“).'),
      fertig: (x) => { A.sperreDesignSetzen(x); A.toast(x ? tt('Freizuhaltende Flächen: {t}', { t: A.sperreText(x) }) : tt('Keine freizuhaltenden Flächen'), tt('Rückgängig'), () => A.undo()); } });
  };

  /* Auswahl im Reiter „Grafik“: wie im Design, keine, eigene */
  A.sperreArt = (g) => (g.sperre === 'keine' ? 'keine' : g.sperre && typeof g.sperre === 'object' ? 'eigen' : 'design');
  A.sperreFeld = (g) => {
    const f = GS.FORMATE[g.format]; if (f && f.folie) return '';
    const d = GS.sperreDesign(GS.theme(A.p.meta.gestaltung), A.p), art = A.sperreArt(g), opt = (v, t) => '<option value="' + v + '"' + (art === v ? ' selected' : '') + '>' + esc(t) + '</option>';
    return '<div class="feld"><label for="gf-s">' + esc(tt('Freizuhaltende Flächen')) + '</label><select id="gf-s" data-act-change="sperre-wahl">' +
      opt('design', tt('Wie im Design ({t})', { t: A.sperreText(d) })) + opt('keine', tt('Keine auf dieser Folie')) + opt('eigen', art === 'eigen' ? tt('Eigene: {t}', { t: A.sperreText(GS.sperreNorm(g.sperre)) }) : tt('Eigene für diese Folie …')) + '</select>' +
      (art === 'eigen' ? '<div class="feld zeile" style="margin-top:6px"><button class="btn klein" data-act="sperre-eigen">' + esc(tt('Flächen dieser Folie ändern …')) + '</button></div>' : '') +
      '<div class="hilfe">' + esc(tt('Bereiche, in die eine Vorlage schreibt. Für alle Folien: Design, „Freizuhaltende Flächen …“.')) + '</div></div>';
  };
  A.sperreFolieDialog = (g) => A.sperreDialog({ titel: tt('Freizuhaltende Flächen dieser Folie'), wert: g.sperre && typeof g.sperre === 'object' ? g.sperre : GS.sperreDesign(GS.theme(A.p.meta.gestaltung), A.p),
    hinweis: tt('Gilt nur für diese Folie und ersetzt die Angabe des Designs, etwa für eine Titelfolie mit großem Logo.'),
    fertig: (x) => { A.commit(() => { g.sperre = x || 'keine'; }, { was: 'alles' }); if (A.thumbCache) A.thumbCache.clear(); A.inspektorRendern(); } });
  A.sperreWahl = (g, v) => {
    if (v === 'eigen') { A.inspektorRendern(); return A.sperreFolieDialog(g); }
    A.commit(() => { if (v === 'keine') g.sperre = 'keine'; else delete g.sperre; }, { was: 'alles' }); if (A.thumbCache) A.thumbCache.clear(); A.inspektorRendern();
  };
})();
