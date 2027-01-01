/* vizfoo · Zwei Fassungen und Entferntes
   Zeigt, was beim Zusammenführen offen blieb (S.fass, Grafiken mit fassung:true im Korb), und was entfernt wurde (S.korb).
   Nichts davon öffnet sich von selbst: ein kleines Zeichen an der Karte und am Feld weist darauf hin. Jede Entscheidung läuft über
   GS.Anschluss.handeln und ist ein Rückgängig-Schritt.
   Austauschbar: GS.Fassungen.name(wer) bezeichnet, von wem eine Fassung stammt; eine Runde setzt dort Personennamen ein. */
'use strict';

(() => {
  const A = GS.App, R = GS.Regelwerk, N = GS.Anschluss, esc = GS.esc, I = (n) => GS.ikon(n);
  const tr = (s, p) => GS.t(s, p), tn = (n, eins, mehr, p) => GS.tn(n, eins, mehr, p);
  const $ = (q, r) => (r || document).querySelector(q), $$ = (q, r) => Array.from((r || document).querySelectorAll(q));
  const F = GS.Fassungen = {};

  /* ================================================================ Bezeichnungen */
  /* Kennungen eigener Fenster: dieses und jene, deren Sicherung hier wiederhergestellt wurde */
  F.eigene = new Set([N.fenster]);
  F.name = (wer) => (F.eigene.has(wer) ? tr('Ihre Fassung') : tr('Fassung aus der Datei'));
  const eigenschaft = (g) => g.titel || A.modulName(g.modul);
  F.folienName = eigenschaft;
  F.nummer = (p, id) => (p.grafiken || []).findIndex((g) => g.id === id) + 1;

  /* Ort einer Änderung in p: { g, teil, nr, bind, text }. bind zählt wie die Eingabefelder („felder.punkte.2.text“, „daten.0.1“) */
  F.ort = (p, pfad, spalte) => {
    if (pfad[0] === 'meta') return { g: null, text: pfad[1] === 'titel' ? tr('Projekttitel') : tr('Projekt-Einstellungen') };
    if (pfad[0] !== 'grafiken' || typeof pfad[1] !== 'string') return { g: null, text: tr('frühere Darstellung') };
    const nach = (l, seg) => { const i = R.finde(l, seg); return i < 0 ? null : l[i]; };
    const folie = nach(p.grafiken || [], pfad[1]);
    if (!folie) return { g: null, text: tr('entfernte Folie') };
    let g = folie, rest = pfad.slice(2);
    if (rest[0] === 'teile' && rest[1]) { g = nach(folie.teile || [], rest[1]); rest = rest.slice(2); }
    const nr = F.nummer(p, folie.id), teil = g && g !== folie ? g : null;
    if (!g) return { g: folie, nr, text: tr('entfernter Teil') };
    let o = g; const weg = [];
    for (const seg of rest) {
      const k = o == null ? -1 : R.finde(o, seg);
      weg.push(k === -1 ? '?' : seg !== k && weg[weg.length - 1] === 'extras' ? o[k].id : k); o = k === -1 || o == null ? undefined : o[k];
    }
    let bind = weg.join('.');
    if (spalte !== undefined && g.daten) bind += '.' + (g.daten.spalten || []).findIndex((s) => s[R.K] === spalte);
    const name = !rest.length ? tr('Art der Darstellung') : bind.includes('?') ? tr('Weitere Angaben') : A.vergleichOrt(g, bind);
    bind = bind.replace(/^daten\.zeilen\.(\d+)\.(-?\d+)$/, 'daten.$1.$2');
    return { g: folie, teil, nr, bind, name, text: teil ? tr('{o}, Folie {n}, Feld {f}', { o: name, n: nr, f: (teil.feld || 0) + 1 }) : tr('{o}, Folie {n}', { o: name, n: nr }) };
  };
  /* Wert lesbar machen */
  F.wertText = (w) => {
    if (w === true) return tr('Ja'); if (w === false) return tr('Nein');
    if (w === '' || w == null) return tr('(leer)');
    if (typeof w === 'number') return A.mitInhalt(GS.inhalt, () => GS.fmt(w));
    if (typeof w !== 'object') return String(w);
    const out = [], lauf = (x) => { if (out.length > 40) return; if (Array.isArray(x)) x.forEach(lauf); else if (x && typeof x === 'object') Object.values(x).forEach(lauf); else if (x !== '' && x != null) out.push(String(x)); };
    lauf(R.entpacke(w)); return out.join(' · ') || tr('(leer)');
  };

  /* ================================================================ Offene Fassungen */
  const lebend = (S, id) => {
    const i = S.p.grafiken.findIndex((g) => g.id === id); if (i >= 0) return { g: S.p.grafiken[i], pfad: ['grafiken', '#' + id], folie: S.p.grafiken[i], nr: i + 1 };
    const f = GS.folieVon(S.p, id); return f ? { g: f.teile.find((t) => t.id === id), pfad: ['grafiken', '#' + f.id, 'teile', '#' + id], folie: f, nr: F.nummer(S.p, f.id) } : null;
  };
  /* Alle offenen Entscheidungen, in der Reihenfolge der Folien; ohne Ort zuletzt.
     { art: 'wert', adr, x, f, ort, wo } einzelner Wert · { art: 'folie', k, da } ganze Folie oder ganzer Teil */
  F.liste = () => {
    const S = N.S && A.buch ? N.S() : null, out = []; if (!S) return out;
    Object.keys(S.fass).forEach((adr) => {
      const f = S.fass[adr], ort = R.fassungsOrt(S, adr), wo = F.ort(S.p, f.pfad, f.spalte);
      f.l.forEach((x) => { if (ort && R.zeichen(ort.jetzt) === R.zeichen(x.wert)) return; out.push({ art: 'wert', key: adr + '|' + R.zeichen(x.wert), adr, f, x, ort, wo, gid: ort && wo.g ? wo.g.id : null, nr: ort ? wo.nr || 0 : 1e6 }); });
    });
    S.korb.forEach((k) => {
      if (!k.fassung || !k.inhalt || !k.inhalt.modul) return;
      const da = k.von ? lebend(S, k.von) : null;
      out.push({ art: 'folie', key: k.id, k, da, gid: da ? da.folie.id : null, nr: da ? da.nr : 1e6 });
    });
    return out.sort((a, b) => a.nr - b.nr);
  };
  F.anzahl = (gid) => F.liste().filter((x) => gid === undefined || x.gid === gid).length;

  /* ---------------------------------------------------------------- Entscheiden */
  /* nach N.handeln: Betroffenes zeichnen, auch bei offenem Dialog (dort hält N.zeichnen den Inspektor zurück) */
  F.handeln = (ops) => {
    const z = N.handeln(ops); N.zeichnen(z);
    if ($('.dlg-hg')) A.inspektorRendern();
    return z;
  };
  /* Folie als eigenständige Kopie hinter eine andere setzen; Teile verlieren Feld und Größe */
  const alsFolie = (g, nach) => {
    const c = R.entpacke(R.jklon(R.packe(g))); c.id = GS.uid('g'); delete c[R.F]; delete c.feld; delete c.massstab; delete c.platz;
    R.kennzeichnen(c, '');
    return { id: c.id, op: ['e', ['grafiken'], c.id, nach || null, R.packe(c)] };
  };
  const letzte = () => { const l = N.S().p.grafiken; return l.length ? l[l.length - 1].id : null; };
  /* Stand mit der anderen Fassung, ohne ihn zu übernehmen (Vorschau, Kopie als eigene Folie) */
  const probe = (it) => { const S = R.klonStand(N.S()); R.anwenden(S, { ops: F.ops(it, 'andere'), wer: N.fenster }); return S; };
  /* p ohne diese Folien; Verweise anderer Folien darauf (Kacheln eines Lagebilds) verschwinden mit */
  F.ohneFolien = (p, ids) => {
    const q = R.klon(p), alt = A.p; q.grafiken = q.grafiken.filter((g) => !ids.includes(g.id));
    A.p = q; try { A.verweiseEntfernen(ids); } finally { A.p = alt; } return q;
  };
  /* Vorschlag einer KI aus einer Runde. k.ki: 'neu' (neue Folie), 'aend' (geänderte Folie), 'weg' (Folie entfernen).
     Übernommen wird nur, was die KI geändert hat: der Unterschied zu dem Stand, den sie gesehen hat (k.basis). Steht an einer Stelle
     inzwischen etwas anderes, bleiben beide als zwei Fassungen. fest: mit Kennzeichnung (F.kiMarke, nur in einer Runde) */
  const kiOps = (S, it, wahl, fest) => {
    const k = it.k, weg = ['x', [], k.id], marke = fest && F.kiMarke;
    if (wahl === 'beide' || (wahl === 'folie' && k.ki !== 'neu')) return [alsFolie(marke ? Object.assign(R.klon(k.inhalt), { ki: marke(null, [], k.wer) }) : k.inhalt, it.da ? it.da.folie.id : letzte()).op, weg];
    if (wahl !== 'andere' && wahl !== 'folie') return [weg];
    if (k.ki === 'neu') {
      const g = R.klon(k.inhalt); if (marke) g.ki = marke(null, [], k.wer);
      return [['e', ['grafiken'], g.id, k.nach == null ? null : S.p.grafiken.some((x) => x.id === k.nach) ? k.nach : letzte(), R.packe(g)], weg];
    }
    if (!it.da || it.da.g !== it.da.folie) return [weg];
    if (k.ki === 'weg') return R.ableiten(R.klon(S.p), F.ohneFolien(S.p, [k.von])).concat([weg]);
    const a = R.entpacke(R.jklon(k.basis)), b = R.klon(k.inhalt); if (!R.istO(a) || a.id !== k.von || b.id !== k.von) return [weg];      /* unvollständig oder für eine andere Folie */
    a[R.F] = b[R.F] = k.form;
    const ops = R.ableiten({ grafiken: [a] }, { grafiken: [b] });
    if (marke) ops.push(['s', ['grafiken', '#' + k.von, 'ki'], marke(it.da.g, ops, k.wer), R.zeichen(it.da.g.ki)]);
    return ops.concat([weg]);
  };
  F.kiName = () => tr('Vorschlag der KI');
  F.kiTitel = (it) => (it.k.ki === 'neu' ? tr('Vorschlag der KI: neue Folie') : it.k.ki === 'weg' ? tr('Vorschlag der KI: Folie {n} entfernen', { n: it.da ? it.da.nr : '' }) : tr('Vorschlag der KI: Folie {n}', { n: it.da ? it.da.nr : '' }));
  /* Änderungen zu einer Entscheidung: 'diese' (die geltende bleibt), 'andere', 'beide', 'weg' (verwerfen), 'folie' (als Folie einfügen) */
  F.ops = (it, wahl) => {
    const S = N.S();
    if (it.art === 'wert') {
      const weg = ['f', [], it.adr, [R.zeichen(it.x.wert)]];
      if (wahl === 'andere') return R.entscheiden(S, it.adr, it.f.l.indexOf(it.x)).slice(0, -1).concat([weg]);
      if (wahl === 'beide') { const g = probe(it).p.grafiken.find((x) => x.id === it.gid); return [alsFolie(g, it.gid).op, weg]; }
      return [weg];
    }
    if (it.k.ki) return kiOps(S, it, wahl, false);
    const weg = ['x', [], it.k.id];
    if (wahl === 'andere' && it.da) {
      /* ohne Kennungen: Das Ableiten ordnet Zeilen und Einträge nach Inhalt und Stelle zu, geändert wird nur, was sich unterscheidet */
      const n = JSON.parse(JSON.stringify(it.k.inhalt)), p2 = R.klon(S.p), wo = R.gehe(p2, it.da.pfad.slice(0, -1)).o;
      n.id = it.da.g.id; if (it.da.g.feld !== undefined) n.feld = it.da.g.feld;
      wo[wo.findIndex((g) => g.id === n.id)] = n;
      return R.ableiten(R.klon(S.p), p2).concat([weg]);
    }
    if (wahl === 'beide' || wahl === 'folie') return [alsFolie(it.k.inhalt, it.da ? it.da.folie.id : letzte()).op, weg];
    return [weg];
  };
  F.entscheide = (it, wahl) => {
    const ki = it.art === 'folie' && it.k.ki;
    F.handeln(ki ? kiOps(N.S(), it, wahl, true) : F.ops(it, wahl));
    const text = ki && wahl !== 'beide' ? (wahl === 'andere' || wahl === 'folie' ? tr('Vorschlag der KI übernommen') : tr('Vorschlag der KI verworfen')) : wahl === 'andere' ? tr('Die andere Fassung gilt') : wahl === 'beide' ? tr('Beide Fassungen stehen als Folien hintereinander') : wahl === 'folie' ? tr('Als Folie eingefügt') : wahl === 'weg' ? tr('Fassung verworfen') : tr('Die geltende Fassung bleibt');
    A.toast(text, tr('Rückgängig'), () => { A.undo(); if (F._neu) F._neu(); });
  };

  /* ---------------------------------------------------------------- Vorschau */
  /* Bild einer Folie aus p; der betroffene Wert bekommt einen Rahmen */
  F.bild = async (p, gid, bind, breite) => {
    const g = GS.grafikVon(p, gid); if (!g) return '';
    const w = breite || 640;
    try {
      const sz = await GS.resolve(g, { theme: p.meta.gestaltung, projekt: p });
      const svg = GS.SVG.string(GS.endFrame(sz), GS.theme(p.meta.gestaltung), { w, h: Math.round(w * sz.H / sz.W) });
      const els = bind ? sz.els.filter((e) => e.bind === bind || (e.id === bind && !e.kontext)) : [];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      els.forEach((e) => { const b = GS.bboxEl(e); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
      const pz = (v, g0) => (Math.max(0, Math.min(1, v / g0)) * 100).toFixed(2) + '%', r = 10;
      const rahmen = els.length ? '<span class="fa-rahmen" style="left:' + pz(x0 - r, sz.W) + ';top:' + pz(y0 - r, sz.H) + ';width:' + pz(x1 - x0 + 2 * r, sz.W) + ';height:' + pz(y1 - y0 + 2 * r, sz.H) + '"></span>' : '';
      return svg + rahmen;
    } catch (e) { console.warn(e); return ''; }
  };

  /* ---------------------------------------------------------------- Dialog */
  const kopiere = async (t) => {
    try { await navigator.clipboard.writeText(t); }
    catch (e) { const n = document.createElement('textarea'); n.value = t; $('.dlg-hg .dlg').appendChild(n); n.select(); document.execCommand('copy'); n.remove(); }
    A.toast(tr('Text kopiert'));
  };
  const texte = (g) => { const out = []; ['titel', 'untertitel'].forEach((k) => g[k] && out.push(g[k])); if (g.felder) out.push(F.wertText(g.felder)); ((g.daten || {}).zeilen || []).forEach((z) => out.push(z.join('\t'))); return out.filter(Boolean).join('\n'); };
  /* Bezeichnungen der beiden Seiten; heißen beide gleich, unterscheidet die Oberfläche nach „gilt“ und „andere“ */
  const werGilt = (it) => {
    const wer = F.schreiber && F.schreiber(it); if (wer) return wer;      /* eine Runde weiß, wer zuletzt geschrieben hat */
    if (it.art === 'folie') return N.fenster;
    const z = R.zeichen(it.ort.jetzt), l = A.buch.pakete || [];
    for (let i = l.length - 1; i >= 0; i--) if (l[i].art !== 'r') for (const op of l[i].ops) if ((op[0] === 's' && op[1].join('/') === it.adr && R.zeichen(op[2]) === z) || (op[0] === 'z' && op[1].join('/') + '/' + op[2] === it.adr && R.zeichen(op[3]) === z)) return l[i].wer || l[i].f;
    return F.eigene.has(it.x.wer) ? '' : N.fenster;
  };
  F.oeffnen = (o) => {
    let l = F.liste(); if (!l.length) return A.toast(tr('Es sind keine Fassungen offen.'));
    const meld = $('.toast'); if (meld) meld.classList.remove('zeigen');
    let i = Math.max(0, l.findIndex((x) => (o && o.key ? x.key === o.key : o && o.adr ? x.adr === o.adr : o && o.gid ? x.gid === o.gid : true))), lauf = 0;
    const box = document.createElement('div'); box.className = 'fa'; box.setAttribute('aria-live', 'polite');
    const blaettern = document.createElement('div'); blaettern.className = 'fa-blaettern';
    const d = A.dialog({ titel: tr('Zwei Fassungen'), inhalt: box, breit: true, kopf: blaettern, knoepfe: [[tr('Später entscheiden'), null]], zu: () => { F._neu = null; } });
    d.classList.add('fa-dlg');
    const titel = $('.dlg-kopf h2', d), hilfe = $('.dlg-fuss .links-t', d);
    const zeig = async (fokus) => {
      const nr = ++lauf; l = F.liste();
      if (!l.length) { d.zu(); return; }
      i = Math.max(0, Math.min(i, l.length - 1));
      const it = l[i], S = N.S(), ki = it.art === 'folie' ? it.k.ki : '', ohne = it.art === 'wert' ? !it.ort : !it.da || ki === 'weg', kiFort = ki && ki !== 'neu' && !it.da;
      titel.textContent = ki && !kiFort ? F.kiTitel(it) : it.art === 'wert' ? (ohne ? tr('Fassung ohne Platz') : tr('Zwei Fassungen: {o}', { o: it.wo.text })) : ohne ? tr('Fassung einer entfernten Folie') : tr('Zwei Fassungen: Folie {n}', { n: it.da.nr });
      d.setAttribute('aria-label', titel.textContent);
      blaettern.innerHTML = l.length < 2 ? '' : '<button type="button" class="btn klein nur-ic" data-b="-1" aria-label="' + esc(tr('Vorige Fassung')) + '" title="' + esc(tr('Vorige Fassung')) + '">' + I('chevron-small-left') + '</button><span>' + esc(tr('{i} / {n}', { i: i + 1, n: l.length })) + '</span><button type="button" class="btn klein nur-ic" data-b="1" aria-label="' + esc(tr('Nächste Fassung')) + '" title="' + esc(tr('Nächste Fassung')) + '">' + I('chevron-small-right') + '</button>';
      $$('[data-b]', blaettern).forEach((b) => (b.onclick = () => { i = (i + +b.getAttribute('data-b') + l.length) % l.length; zeig('[data-b="' + b.getAttribute('data-b') + '"]'); }));
      const knopf = (w, t, prim) => '<button type="button" class="btn' + (prim ? ' primaer' : '') + '" data-w="' + w + '">' + esc(t) + '</button>';
      const karte = (seite, name, gilt, wert, knoepfe) => '<section class="fa-karte" data-seite="' + seite + '"' + (name ? ' aria-label="' + esc(name) + '"' : '') + '><h3>' + esc(name) + (gilt ? '<span class="sev hinweis">' + esc(tr('gilt gerade')) + '</span>' : '') + '</h3><div class="fa-bild" aria-hidden="true"></div>' + (wert ? '<p class="fa-wert">' + wert + '</p>' : '') + '<div class="fa-tun">' + knoepfe + '</div></section>';
      const text = (w) => '<b>' + esc(it.wo.name || it.wo.text) + ':</b> ' + esc(F.wertText(w));
      hilfe.innerHTML = '';
      if (ohne) {
        /* liegt die Folie unter „Entfernt“, lässt sie sich gleich hier zurückholen */
        const weg = it.art === 'wert' ? F.entfernt().find((x) => x.k.pfad.length === 1 && '#' + x.k.id === it.f.pfad[1]) : null;
        const wert = it.art === 'wert' ? '<b>' + esc(weg ? tr('Folie „{t}“', { t: weg.titel }) : it.wo.text) + ':</b> ' + esc(F.wertText(it.x.wert)) : esc(eigenschaft(it.k.inhalt));
        box.innerHTML = '<p class="fa-hilfe">' + esc(ki === 'neu' ? tr('Die KI schlägt eine neue Folie vor. Sie gehört erst dazu, wenn jemand sie übernimmt.') : ki === 'weg' && !kiFort ? tr('Die KI schlägt vor, diese Folie zu entfernen. Übernommen steht sie unter „Entfernt“ und lässt sich zurückholen.') : weg ? tr('Die Folie, zu der diese Eingabe gehört, wurde entfernt. Holen Sie die Folie zurück, um zu entscheiden, oder kopieren Sie den Text.') : it.art === 'wert' ? tr('Die Stelle, für die diese Eingabe gedacht war, gibt es nicht mehr. Sie können den Text kopieren und anderswo einfügen.') : tr('Die Folie, zu der diese Fassung gehört, wurde entfernt. Sie können die Fassung als eigene Folie einfügen.')) + '</p><div class="fa-paar einzeln">' +
          karte('andere', ki ? F.kiName(it.k.wer) : F.name(it.art === 'wert' ? it.x.wer : it.k.wer), false, wert, (ki && !kiFort ? knopf('andere', tr('Übernehmen'), true) : it.art === 'folie' ? knopf('folie', tr('Als Folie einfügen'), true) : '') + (weg ? knopf('zurueck', tr('Folie zurückholen'), true) : '') + (ki ? '' : knopf('kopie', tr('Text kopieren'), it.art === 'wert' && !weg)) + knopf('weg', tr('Verwerfen'))) + '</div>';
        if (it.art === 'wert') $('.fa-bild', box).remove();
        else F.bild({ meta: S.p.meta, grafiken: [it.k.inhalt] }, it.k.inhalt.id, null).then((svg) => { if (nr === lauf) $('.fa-bild', box).innerHTML = svg; });
      } else {
        const S2 = probe(it), p2 = S2.p, gilt = werGilt(it), wer = it.art === 'wert' ? it.x.wer : it.k.wer;
        let a = F.name(gilt), b = F.name(wer); if (ki) { a = tr('Jetzt'); b = F.kiName(wer); } else if (a === b || !gilt) { if (F.eigene.has(wer)) { a = tr('Geltende Fassung'); } else { a = tr('Geltende Fassung'); b = tr('Andere Fassung'); } }
        const v = it.art === 'folie' ? GS.Datei.unterschied({ p: S.p, fass: {}, korb: [] }, { p: p2, fass: {}, korb: [] }) : null, orte = v && v.geaendert[0] ? v.geaendert[0].orte : [];
        const ab = v ? '<b>' + esc(tr('Unterschiede:')) + '</b> ' + esc(orte.slice(0, 5).join('; ') + (orte.length > 5 ? ' …' : '')) : '';
        box.innerHTML = '<div class="fa-paar">' + karte('diese', a, !ki, v ? '' : text(it.ort.jetzt), ki ? '' : knopf('diese', tr('Diese behalten'), true)) + karte('andere', b, false, v ? '' : text(it.x.wert), ki ? knopf('andere', tr('Übernehmen'), true) + knopf('weg', tr('Verwerfen')) : knopf('andere', tr('Andere nehmen'))) + '</div>' + (ki && Object.keys(S2.fass).some((q) => !S.fass[q]) ? '<p class="fa-hilfe">' + esc(tr('An einer Stelle hat inzwischen jemand weitergeschrieben. Dort bleibt der jetzige Text, und der Vorschlag steht als zweite Fassung daneben.')) + '</p>' : '') + (ab ? '<p class="fa-wert fa-unter">' + ab + '</p>' : '');
        if (it.gid) { hilfe.innerHTML = '<button type="button" class="btn" data-w="beide">' + I('duplicate') + esc(tr('Beide als Folien behalten')) + '</button>'; }
        else $$('.fa-bild', box).forEach((n) => n.remove());
        if (it.gid) {
          const ziel = it.art === 'folie' ? it.da.g.id : (it.wo.teil || it.wo.g).id, bind = it.art === 'wert' ? it.wo.bind : null;
          Promise.all([F.bild(S.p, ziel, bind), F.bild(p2, ziel, bind)]).then((bilder) => { if (nr === lauf) $$('.fa-bild', box).forEach((n, k) => { n.innerHTML = bilder[k]; }); });
        }
      }
      $$('[data-w]', d).forEach((b) => (b.onclick = () => {
        const w = b.getAttribute('data-w');
        if (w === 'kopie') return kopiere(it.art === 'wert' ? F.wertText(it.x.wert) : texte(it.k.inhalt));
        if (w === 'zurueck') F.zurueckholen(F.entfernt().find((x) => '#' + x.k.id === it.f.pfad[1])); else F.entscheide(it, w);
        zeig('.fa-tun .btn');
      }));
      if (fokus) { const n = $(fokus, d) || $('.fa-tun .btn', d); if (n) n.focus(); }
    };
    F._neu = () => { if (document.contains(box)) zeig(); };
    zeig('.fa-tun .btn');
    return d;
  };

  /* ================================================================ Zeichen an Karte und Feld */
  F.zeichnen = () => {
    if (!A.p || !A.studio || !A.studio()) return;
    const l = F.liste(), zahl = new Map(); l.forEach((x) => x.gid && !(F.kiEigen && F.kiEigen() && x.k && x.k.ki) && zahl.set(x.gid, (zahl.get(x.gid) || 0) + 1));
    $$('.liste .karte-g').forEach((k) => {
      const n = zahl.get(k.getAttribute('data-id')) || 0; let b = $('.fa-marke', k);
      if (!n) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'fa-marke'; b.setAttribute('data-act', 'g-fassungen'); k.appendChild(b); }
      const t = tn(n, 'Zwei Fassungen: 1 Stelle ansehen', 'Zwei Fassungen: {n} Stellen ansehen');
      b.innerHTML = I('files') + '<span aria-hidden="true">' + n + '</span>'; b.title = t; b.setAttribute('aria-label', t);
    });
    F.felderZeichnen(l);
  };
  F.felderZeichnen = (l) => {
    const box = $('.inspektor'), g = A.g(); if (!box || !g) return;
    $$('.fa-feld', box).forEach((n) => n.remove()); $$('.fa-offen', box).forEach((n) => n.classList.remove('fa-offen'));
    (l || F.liste()).forEach((it) => {
      if (it.art !== 'wert' || !it.ort || !it.wo.bind || (it.wo.teil || it.wo.g || {}).id !== g.id) return;
      const b = it.wo.bind; let m, n;
      if ((m = /^daten\.(\d+)\.(\d+)$/.exec(b))) n = $('table.daten [data-r="' + m[1] + '"][data-c="' + m[2] + '"]', box);
      else if ((m = /^schritte\.(\d+)\.(\w+)$/.exec(b))) n = $('[data-act-input="schritt"][data-k="' + m[1] + '"][data-f="' + m[2] + '"]', box);
      else if ((m = /^extras\.(.+)$/.exec(b))) n = $('[data-pfad$="' + CSS.escape(m[1]) + '"]', box);
      else n = $('[data-act-input][data-pfad="' + CSS.escape(b) + '"], [data-act-change][data-pfad="' + CSS.escape(b) + '"]', box);
      if (!n) return;
      n.classList.add('fa-offen');
      const wo = n.closest('td') || n.closest('.feld') || n.parentNode, k = document.createElement('button'), t = tr('Zwei Fassungen ansehen: {o}', { o: it.wo.name });
      if ($('.fa-feld', wo)) return;
      k.type = 'button'; k.className = 'fa-feld'; k.innerHTML = I('files'); k.title = t; k.setAttribute('aria-label', t); k.setAttribute('data-act', 'fassung-feld'); k.setAttribute('data-key', it.key);
      wo.classList.add('fa-ort'); wo.appendChild(k);
    });
  };

  /* ================================================================ Entfernt */
  /* Einträge für die Liste: { k, art, titel, zusatz, bild, holen } */
  F.entfernt = () => {
    if (!A.buch || !N.S) return [];
    const S = N.S(), p = S.p, out = [];
    S.korb.forEach((k) => {
      if (k.fassung || !k.inhalt || (k.zurueck && !k.spaet && !k.geaendert)) return;
      const name = k.pfad[k.pfad.length - 1], spaet = k.spaet || k.geaendert;
      if (k.umbau) {
        const da = spaet && lebend(S, k.umbau); if (!da) return;
        const x = da.g, gesehen = {}; Object.keys(x).forEach((q) => { gesehen[q] = R.zeichen(x[q]); });
        const n = R.klon(k.inhalt); delete n[R.F]; R.kennzeichnen(n, ''); if (x.feld !== undefined) n.feld = x.feld;
        return void out.push({ k, art: tr('Frühere Darstellung von Folie {n}', { n: da.nr }), titel: eigenschaft(k.inhalt), bild: k.inhalt, gid: da.folie.id, holen: () => [['u', da.pfad, R.packe(n), R.zeichen(x), gesehen], ['x', [], k.id]] });
      }
      if (name === 'grafiken' && k.pfad.length === 1) {
        if (F.nummer(p, k.id)) return;
        return void out.push({ k, art: tr('Folie'), titel: eigenschaft(k.inhalt), bild: k.inhalt, gid: k.id, holen: () => [['e', ['grafiken'], k.id, k.nach || null, R.packe(k.inhalt)]] });
      }
      if (name === 'teile') {
        const f = p.grafiken.find((g) => '#' + g.id === k.pfad[1]); if (GS.folieVon(p, k.id)) return;
        const platz = f && f.modul === 'folie' ? GS.range(GS.aufteilung(f).felder.length).filter((i) => !GS.teilIn(f, i)) : [], feld = platz.includes(k.inhalt.feld) ? k.inhalt.feld : platz[0];
        const eintrag = { k, art: tr('Teil einer Folie'), titel: eigenschaft(k.inhalt), bild: { ...k.inhalt, id: 'v' + k.id }, gid: f ? f.id : null };
        if (feld !== undefined) eintrag.holen = () => [['e', k.pfad, k.id, k.nach || null, R.packe(k.inhalt)]].concat(feld !== k.inhalt.feld ? [['s', k.pfad.concat('#' + k.id, 'feld'), feld, R.zeichen(k.inhalt.feld)]] : []);
        else { const c = alsFolie(k.inhalt, f ? f.id : letzte()); eintrag.gid = c.id; eintrag.knopf = tr('Als eigene Folie einfügen'); eintrag.holen = () => [c.op, ['x', [], k.id]]; }
        return void out.push(eintrag);
      }
      if (!spaet || k.pfad[0] !== 'grafiken') return;
      /* Zeilen, Spalten, Einträge, Schritte: nur, wenn nach dem Entfernen noch daran gearbeitet wurde und der Ort noch da ist */
      const r = R.gehe(p, k.pfad), wo = F.ort(p, k.pfad.slice(0, -1)); if (!Array.isArray(r.o) || !wo.g || r.o.some((x) => x && (x[R.K] === k.id || x.id === k.id))) return;
      const vor = r.o.length ? r.o[r.o.length - 1] : null, art = name === 'zeilen' ? tr('Zeile, Folie {n}', { n: wo.nr }) : name === 'spalten' ? tr('Spalte, Folie {n}', { n: wo.nr }) : name === 'schritte' ? tr('Schritt, Folie {n}', { n: wo.nr }) : tr('Eintrag, Folie {n}', { n: wo.nr });
      const e = ['e', k.pfad, k.id, vor ? vor[R.K] || vor.id : null, R.packe(k.inhalt)]; if (k.sp) e.push(k.sp);
      out.push({ k, art, titel: F.wertText(R.packe(k.inhalt)), gid: wo.g.id, holen: () => [e] });
    });
    /* Haben zwei Personen dasselbe Feld gefüllt, zeigt die Folie nur den ersten Teil; der zweite bekommt hier seinen Platz */
    p.grafiken.forEach((f, i) => {
      if (f.modul !== 'folie') return;
      const belegt = new Set(), frei = GS.range(GS.aufteilung(f).felder.length).filter((n) => !GS.teilIn(f, n)), pfad = ['grafiken', '#' + f.id, 'teile'];
      GS.teile(f).forEach((t) => {
        if (!belegt.has(t.feld)) { belegt.add(t.feld); return; }
        const raus = ['w', pfad, t.id, R.zeichen(t)], feld = frei.shift(), x = { k: { id: t.id, pfad }, art: tr('Teil ohne Platz, Folie {n}', { n: i + 1 }), titel: eigenschaft(t), bild: { ...t, id: 'v' + t.id }, gid: f.id, weg: raus };
        if (feld !== undefined) { x.knopf = tr('In freies Feld setzen'); x.holen = () => [['s', pfad.concat('#' + t.id, 'feld'), feld, R.zeichen(t.feld)]]; }
        else { const c = alsFolie(t, f.id); x.gid = c.id; x.knopf = tr('Als eigene Folie einfügen'); x.holen = () => [c.op, raus, ['x', [], t.id]]; }
        out.push(x);
      });
    });
    return out.reverse();
  };
  F.zurueckholen = (x) => {
    F.handeln(x.holen());
    const g = x.gid && A.p.grafiken.some((q) => q.id === x.gid) ? x.gid : null;
    if (g) { A.waehle(g); A.listeRendern(); }
    A.toast(tr('Zurückgeholt'), tr('Rückgängig'), () => A.undo());
  };
  /* Endgültig: aus dem Korb und aus der Vorgeschichte des Buchs; sonst stünde der Inhalt weiter in der Datei */
  F.endgueltig = (l) => {
    A.dialog({ titel: tn(l.length, 'Endgültig entfernen?', '{n} Einträge endgültig entfernen?'), schmal: true,
      inhalt: '<p>' + esc(l.length === 1 ? tr('„{t}“ lässt sich danach nicht mehr zurückholen.', { t: l[0].titel.slice(0, 80) }) : tr('Die Einträge lassen sich danach nicht mehr zurückholen.')) + '</p><p>' + esc(tr('Speichern Sie anschließend. In Kopien der Datei und in gesicherten Ständen kann der Inhalt noch stehen.')) + '</p>',
      knoepfe: [[tr('Abbrechen'), null], [tr('Endgültig entfernen'), () => {
        N.abgeben(A.undoS[A.undoS.length - 1]);
        N.paket([].concat(...l.map((x) => (x.weg ? [x.weg] : []).concat([['x', [], x.k.id]]))));
        N.zeichnen(N.nachfuehren());
        if (!N.runde) GS.Buch.falten(A.buch, 'alles');
        A.setDirty(true); A.toast(tr('Endgültig entfernt'));
      }, true]] });
  };
  F.offen = false;
  F.entferntZeichnen = () => {
    const links = $('.links'); if (!links || !A.studio()) return;
    const l = F.entfernt(); let box = $('.entfernt', links);
    if (!l.length) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('section'); box.className = 'entfernt'; links.insertBefore(box, $('.links-fuss', links)); }
    const vorher = document.activeElement && box.contains(document.activeElement) ? document.activeElement.getAttribute('data-e') : null;
    box.setAttribute('aria-label', tr('Entfernt'));
    box.innerHTML = '<button type="button" class="en-kopf" data-e="kopf" aria-expanded="' + F.offen + '" aria-controls="gs-entfernt">' + I(F.offen ? 'chevron-small-bottom' : 'chevron-small-right') + '<span>' + esc(tr('Entfernt ({n})', { n: l.length })) + '</span></button>' +
      '<div id="gs-entfernt"' + (F.offen ? '' : ' hidden') + '><ul>' + l.map((x, i) => '<li><div class="en-zeile">' + (x.bild ? '<div class="en-bild" data-i="' + i + '" aria-hidden="true"></div>' : '') + '<div class="en-text"><b title="' + esc(x.titel) + '">' + esc(x.titel) + '</b><small>' + esc(x.art) + '</small></div></div>' +
        '<div class="en-tun"><button type="button" class="btn klein" data-e="h' + i + '">' + I('undo') + esc(x.knopf || tr('Zurückholen')) + '</button><button type="button" class="btn klein nur-ic gefahr" data-e="w' + i + '" title="' + esc(tr('Endgültig entfernen')) + '" aria-label="' + esc(tr('Endgültig entfernen: {t}', { t: x.titel.slice(0, 60) })) + '">' + I('trash') + '</button></div></li>').join('') + '</ul>' +
        (l.length > 1 ? '<button type="button" class="btn klein flach en-alle" data-e="alle">' + esc(tr('Alle endgültig entfernen …')) + '</button>' : '') + '</div>';
    $$('[data-e]', box).forEach((b) => (b.onclick = () => {
      const e = b.getAttribute('data-e');
      if (e === 'kopf') { F.offen = !F.offen; F.entferntZeichnen(); return; }
      if (e === 'alle') return F.endgueltig(l);
      const x = l[+e.slice(1)]; if (e[0] === 'h') F.zurueckholen(x); else F.endgueltig([x]);
    }));
    if (F.offen) (async () => { for (const n of $$('.en-bild', box)) { const svg = await A.thumb(l[+n.getAttribute('data-i')].bild); if (!document.contains(n)) return; n.innerHTML = svg; } })();
    if (vorher) { const n = $('[data-e="' + vorher + '"]', box) || $('.en-kopf', box); n.focus(); }
  };

  /* ================================================================ Anschluss an die Oberfläche */
  /* Zahlen für die Meldung nach dem Speichern: was die Datei außer dem Sichtbaren noch enthält */
  F.reste = () => { const e = F.entfernt(); return { fassungen: F.liste().length, folien: e.filter((x) => x.k.pfad.length === 1 && !x.k.umbau).length, anderes: e.filter((x) => x.k.pfad.length > 1 || x.k.umbau).length }; };
  F.befehle = () => {
    const n = F.anzahl(), e = F.entfernt().length, out = [];
    if (n) out.push([tr('Zwei Fassungen ansehen ({n})', { n }), tr('Offene Stellen nach dem Zusammenführen entscheiden'), () => F.oeffnen(), tr('konflikt vergleichen')]);
    if (e) out.push([tr('Entferntes ansehen ({n})', { n: e }), tr('Zurückholen oder endgültig entfernen'), () => { F.offen = true; if (!A.paneele.links) A.paneelUmschalten('links', true); F.entferntZeichnen(); const k = $('.entfernt .en-kopf'); if (k) k.focus(); }, tr('papierkorb gelöscht')]);
    return out;
  };
  let wartet = null;
  F.auffrischen = () => { if (wartet) return; wartet = setTimeout(() => { wartet = null; F.zeichnen(); F.entferntZeichnen(); }, 40); };
  N.horcher.push(F.auffrischen);
  const liste0 = A.listeRendern, inspektor0 = A.inspektorRendern, aktion0 = A.aktion;
  A.listeRendern = function () { const r = liste0.apply(this, arguments); F.auffrischen(); return r; };
  A.inspektorRendern = function () { const r = inspektor0.apply(this, arguments); if (A.p && A.studio()) F.felderZeichnen(); return r; };
  A.aktion = (act, b, ev) => {
    if (act === 'g-fassungen') return F.oeffnen({ gid: b.closest('.karte-g').getAttribute('data-id') });
    if (act === 'fassung-feld') return F.oeffnen({ key: b.getAttribute('data-key') });
    return aktion0(act, b, ev);
  };
})();
