/* vizfoo · Speichern, das vereint statt überschreibt
   Vor jedem Schreiben liest vizfoo die Datei noch einmal und führt fremde Änderungen über das Buch (20c-buch.js) mit den eigenen
   zusammen; danach liest es sie zur Kontrolle erneut. Erst dann steht dort „Gespeichert“. Dazu: gemeinsame Datei beobachten, eine Fassung
   einarbeiten (Ablegen oder Menü), Speichern unter, als eigene Präsentation, bereinigte Kopie.
   Der Verweis auf die Datei (A.handle) lebt nur in diesem Fenster und wird nie im Browser abgelegt: Eine andere lokale Datei könnte ihn
   sonst benutzen. Gemerkt wird nur, ob jemand den Weg über „Öffnen“ schon kennt.
   Läuft eine Runde, liefert A.standDatei ihr Buch: Speichern schreibt dann eine Kopie, ohne A.buch zu berühren. */
'use strict';

(() => {
  const A = GS.App, R = GS.Regelwerk, B = GS.Buch, N = GS.Anschluss, F = GS.Fassungen, esc = GS.esc;
  const tr = (s, p) => GS.t(s, p), tn = (n, eins, mehr, p) => GS.tn(n, eins, mehr, p);
  const $ = (q, r) => (r || document).querySelector(q), $$ = (q, r) => Array.from((r || document).querySelectorAll(q));
  const D = GS.Datei = { TAKT: 5000, VERSUCHE: 3, KENNT: GS.PRODUKT + '-speicherweg', laeuft: null };
  const inRunde = () => !!(N.runde || (GS.Runde && GS.Runde.aktiv));
  A.handle = null;

  /* ================================================================ Zustand der Datei in diesem Fenster
     name: Dateiname · marke: Änderungszeit beim letzten Lesen oder Schreiben · ges: was beim letzten Speichern sicher in der Datei stand
     versionen: Kennzeichen aller hier schon gesehenen gesicherten Stände (Gelöschtes kommt nicht zurück) · gemeldet: zuletzt genannte Reste */
  const leer = () => ({ name: null, marke: null, ges: null, versionen: new Set(), gemeldet: '' });
  D.z = leer();
  D.merken = () => ({ handle: A.handle, ausDatei: A.ausDatei, z: D.z });
  D.setzen = (x) => { A.handle = x ? x.handle : null; A.ausDatei = x ? x.ausDatei : false; D.z = x ? x.z : leer(); D.zeileWeg(); };
  /* Name der Datei: bekannt oder aus der Adresse */
  D.ausAdresse = () => { const n = location.pathname.split('/').pop() || ''; try { return decodeURIComponent(n); } catch (e) { return n; } };
  D.name = () => (A.handle && A.handle.name) || D.z.name || (A.ausDatei ? D.ausAdresse() : '');
  const vonPlatte = () => A.ausDatei && location.protocol === 'file:';

  /* ================================================================ Lesen */
  /* Text einer vizfoo-Datei (HTML oder JSON) in { projekt, buch, empf, versionen } zerlegen; null, wenn keine Präsentation darin steht.
     Mit Buch gilt das Projekt, wie es dasteht; ohne Buch oder nach einer Änderung von Hand bereitet A.normalize es vor wie beim Öffnen,
     damit beide Fenster dieselben Kennungen ableiten */
  D.ausStand = (st) => {
    if (!st || !st.projekt || !Array.isArray(st.projekt.grafiken) || !st.projekt.grafiken.length) return null;
    const empf = !!(st.cfg && st.cfg.modus === 'empfaenger'), roh = JSON.stringify(st.projekt), normal = () => A.normalize(JSON.parse(roh));
    let buch;
    if (st.buch && !empf) { buch = B.lesen(st.buch, JSON.parse(roh)); if (!buch.neuer && buch.herkunft) buch = B.lesen(st.buch, normal()); }
    else buch = B.lesen(null, normal());
    return { projekt: st.projekt, buch, empf, neuer: !!buch.neuer, versionen: Array.isArray(st.projekt.versionen) ? st.projekt.versionen : [] };
  };
  D.lesen = (text) => {
    const t = String(text || '').replace(/^\uFEFF/, '').trimStart();
    try {
      if (t[0] === '{') { const o = JSON.parse(t); return D.ausStand(o.projekt ? o : GS.formatBekannt(o.format) ? { projekt: o } : null); }
      const m = /<script type="application\/json" id="app-state">([\s\S]*?)<\/script>/.exec(t);
      return m && m[1].trim() ? D.ausStand(JSON.parse(m[1])) : null;
    } catch (e) { console.warn('Datei nicht lesbar', e); return null; }
  };
  const inhaltVon = async (h) => { const f = await h.getFile(); return { text: await f.text(), marke: f.lastModified, leer: !f.size }; };

  /* ================================================================ Unterschied zweier Stände */
  /* { neu, entfernt: [{g, nr}], geaendert: [{alt, g, nr, orte}], kopf: [Ort], reihenfolge, zahl, fassungen } */
  D.unterschied = (vor, nach) => {
    const a = R.klon(vor.p), b = R.klon(nach.p), ga = a.grafiken || [], gb = b.grafiken || [];
    const ia = new Set(ga.map((g) => g.id)), ib = new Set(gb.map((g) => g.id)), je = new Map(), kopf = new Set();
    const u = { neu: [], entfernt: [], geaendert: [], kopf: [], reihenfolge: false, zahl: 0, fassungen: 0 };
    ga.forEach((g, i) => { if (!ib.has(g.id)) u.entfernt.push({ g, nr: i + 1 }); });
    gb.forEach((g, i) => { if (!ia.has(g.id)) u.neu.push({ g, nr: i + 1 }); });
    R.ableiten(a, b).forEach((op) => {
      const p = op[1], t = op[0];
      if (p[0] === 'meta') { kopf.add(F.ort(b, p).text); return; }
      if (p.length === 1) { if (t === 'v' || t === 'o') u.reihenfolge = true; return; }
      const id = p[1].slice(1); if (!ia.has(id) || !ib.has(id)) return;
      if (!je.has(id)) je.set(id, new Set());
      const o = t === 'e' || t === 'w' ? F.ort(t === 'e' ? b : a, p.concat('#' + op[2])) : F.ort(t === 'l' ? a : b, p, t === 'z' ? op[2] : undefined);
      const teil = o.teil ? tr('Feld {n}: {o}', { n: (o.teil.feld || 0) + 1, o: o.name }) : o.name || o.text;
      je.get(id).add(t === 'e' ? tr('{o} (neu)', { o: teil }) : t === 'w' ? tr('{o} (entfernt)', { o: teil }) : teil);
    });
    gb.forEach((g, i) => { if (je.has(g.id)) u.geaendert.push({ g, alt: ga.find((x) => x.id === g.id), nr: i + 1, orte: [...je.get(g.id)] }); });
    u.kopf = [...kopf];
    u.zahl = u.geaendert.reduce((s, x) => s + x.orte.length, 0) + u.kopf.length + (u.reihenfolge ? 1 : 0);
    const offen = (S) => Object.values(S.fass || {}).reduce((s, f) => s + f.l.length, 0) + (S.korb || []).filter((k) => k.fassung).length;
    u.fassungen = Math.max(0, offen(nach) - offen(vor));
    u.leer = !u.zahl && !u.neu.length && !u.entfernt.length && !u.fassungen;
    return u;
  };
  /* „3 Änderungen, 1 neue Folie, 1 Folie entfernt“ */
  D.satz = (u) => [u.zahl ? tn(u.zahl, '1 Änderung', '{n} Änderungen') : '', u.neu.length ? tn(u.neu.length, '1 neue Folie', '{n} neue Folien') : '',
    u.entfernt.length ? tn(u.entfernt.length, '1 Folie entfernt', '{n} Folien entfernt') : '', u.fassungen ? tn(u.fassungen, '1 offene Fassung', '{n} offene Fassungen') : ''].filter(Boolean).join(', ');
  /* Übersicht mit Vorschaubildern; geänderte Folien zeigen vorher und nachher */
  D.uebersicht = (u) => {
    const box = document.createElement('div'); box.className = 'ue';
    const zeile = (art, klasse, x, text) => '<li><div class="ue-bild" aria-hidden="true">' + (x.alt ? '<span data-g="alt:' + esc(x.g.id) + '"></span>' + GS.ikon('arrow-right') : '') + '<span data-g="neu:' + esc(x.g.id) + '"></span></div>' +
      '<div class="ue-text"><span class="sev ' + klasse + '">' + esc(art) + '</span><b>' + esc(tr('Folie {n}: {t}', { n: x.nr, t: F.folienName(x.g) })) + '</b>' + (text ? '<small>' + esc(text) + '</small>' : '') + '</div></li>';
    const orte = (l) => l.slice(0, 6).join(' · ') + (l.length > 6 ? ' · ' + tn(l.length - 6, '1 weitere', '{n} weitere') : '');
    box.innerHTML = '<ul class="ue-liste">' + u.entfernt.map((x) => zeile(tr('Entfernt'), 'fehler', x, tr('Bleibt unter „Entfernt“ aufgehoben'))).join('') + u.neu.map((x) => zeile(tr('Neu'), 'hinweis', x, '')).join('') + u.geaendert.map((x) => zeile(tr('Geändert'), 'warnung', x, orte(x.orte))).join('') + '</ul>' +
      (u.kopf.length || u.reihenfolge ? '<p class="ue-kopf"><b>' + esc(tr('Außerdem:')) + '</b> ' + esc(u.kopf.concat(u.reihenfolge ? [tr('Reihenfolge der Folien')] : []).join(' · ')) + '</p>' : '') +
      (u.fassungen ? '<p class="ue-kopf">' + GS.ikon('files') + '<span>' + esc(tn(u.fassungen, 'An 1 Stelle gibt es zwei Fassungen. Beide bleiben erhalten, Sie entscheiden später.', 'An {n} Stellen gibt es zwei Fassungen. Beide bleiben erhalten, Sie entscheiden später.')) + '</span></p>' : '');
    const bilder = new Map(); u.entfernt.concat(u.neu, u.geaendert).forEach((x) => { bilder.set('neu:' + x.g.id, x.g); if (x.alt) bilder.set('alt:' + x.g.id, x.alt); });
    setTimeout(async () => { for (const n of $$('[data-g]', box)) { if (!document.contains(box)) return; n.innerHTML = await A.thumb(bilder.get(n.getAttribute('data-g'))); } }, 0);
    return box;
  };

  /* ================================================================ Einarbeiten */
  /* Eigene Eingabe abschließen: Feld verlassen, Editor auf der Bühne schließen, Rest als Paket abgeben */
  const abschliessen = () => {
    if (GS.Buehne && GS.Buehne.ed) GS.Buehne.editorZu(true);
    const f = document.activeElement;
    if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && !f.closest('.dlg')) { const m = N.fokusMerken(); f.blur(); N.fokusHolen(m); }
    N.abgeben(A.undoS[A.undoS.length - 1]);
  };
  const vkey = (v) => [v.name, v.zeit, R.streu(String(v.daten || ''))].join('|');
  /* Gesicherte Stände beider Dateien ohne Doppel sammeln; auch ältere Rückgängig-Schritte kennen sie danach */
  D.versionenSammeln = (l) => {
    const hier = new Set(A.p.versionen.map(vkey)), neu = [];
    (l || []).forEach((v) => { if (!v || typeof v.daten !== 'string') return; const k = vkey(v); if (!hier.has(k) && !D.z.versionen.has(k)) { hier.add(k); neu.push(v); } });
    hier.forEach((k) => D.z.versionen.add(k));
    if (!neu.length) return 0;
    const ein = (x) => x.concat(neu).sort((a, b) => (String(a.zeit) < String(b.zeit) ? -1 : 1));
    A.p.versionen = ein(A.p.versionen); A.undoS.concat(A.redoS).forEach((e) => { if (e.ver) e.ver = ein(e.ver); });
    N.fremdZahl++;                      /* Schnappschüsse von vorher kennen die neuen Stände nicht */
    return neu.length;
  };
  /* Was würde das Einarbeiten ändern? { art, r, u } ohne Wirkung */
  D.pruefe = (l) => {
    if (l.neuer) return { art: 'neuer' };
    const S = N.S(), probe = (ops) => { const x = R.klonStand(S); R.anwenden(x, { ops, wer: B.neuesFenster() }); return x; };
    if (inRunde()) {
      const Q = GS.Runde || {};
      if (l.buch.id === Q.id && l.buch.ueb === Q.ueb) { const x = B.fuerRunde(l.buch, S); return { art: x.anzahl ? 'vereint' : 'gleich', u: D.unterschied(S, probe(x.ops)) }; }
      if (B.vereinen({ id: Q.id, S, basis: S, pakete: [], ueb: 'runde' }, l.buch).art === 'fremd') return { art: 'fremd' };
      return { art: 'vergleich', u: D.unterschied(S, probe(B.vergleichsOps({ S }, l.buch))) };
    }
    const r = B.vereinen(A.buch, l.buch);
    if (r.art === 'fremd') return { art: 'fremd', r };
    return { art: r.art, r, u: D.unterschied(S, r.art === 'vergleich' ? probe(r.ops) : r.buch.S) };
  };
  /* Ergebnis von D.pruefe übernehmen: ein Rückgängig-Schritt für alles. Rückgabe: der Schritt oder null, wenn sich nichts Sichtbares ändert */
  D.uebernehmen = (e, l) => {
    if (inRunde()) {
      const r = GS.Runde.einarbeiten(l.buch); if (!r || r.art === 'gleich' || r.art === 'fremd') return null;
      A.aktualisieren('alles'); return A.undoS[A.undoS.length - 1] || null;
    }
    const vor = R.klonStand(A.buch.S), cur = A.cur;
    D.versionenSammeln(l.versionen);
    if (e.art === 'vereint') A.buch = e.r.buch;
    else if (e.art === 'vergleich' && e.r.ops.length) B.anhaengen(A.buch, D.dateiFenster || (D.dateiFenster = B.neuesFenster()), e.r.ops);
    else return null;
    if (e.u.leer) { N.nachfuehren(); N.melden(); return null; }
    N.fremdZahl++;                      /* ab hier gilt Rückgängig über Umkehrungen */
    const z = N.nachfuehren(), schritt = { cur, zeit: Date.now(), ops: N.umkehrung(vor, A.buch.S) };
    A.undoS.push(schritt); A.redoS = []; A.toastWeg();
    A.setDirty(true); N.zeichnen(z);
    N.melden();
    return schritt;
  };
  D.zuruecknehmen = (schritt) => { if (A.undoS[A.undoS.length - 1] === schritt) A.undo(); else A.toast(tr('Inzwischen wurde weitergearbeitet. Nehmen Sie die Schritte mit „Rückgängig“ einzeln zurück.')); };
  D.ansehen = (u, titel) => dialog({ titel, inhalt: D.uebersicht(u) });

  /* ================================================================ Meldungen */
  /* Meldung mit mehreren Knöpfen am Platz der kurzen Meldungen; sie bleibt länger und solange Zeiger oder Fokus darauf ruht */
  D.meldung = (text, knoepfe) => {
    const t = $('.toast'); if (!t) return;
    A._toastZiel = null; clearTimeout(A._toast);
    t.innerHTML = '<span>' + esc(text) + '</span>' + (knoepfe || []).map((k, i) => '<button type="button" data-m="' + i + '">' + esc(k[0]) + '</button>').join('') + '<button type="button" class="zu" data-m="zu" aria-label="' + esc(tr('Meldung schließen')) + '" title="' + esc(tr('Meldung schließen')) + '">' + GS.ikon('close') + '</button>';
    const weg = () => { clearTimeout(A._toast); t.classList.remove('zeigen'); };
    const warte = (ms) => { clearTimeout(A._toast); A._toast = setTimeout(() => { if (t.contains(document.activeElement)) warte(3000); else weg(); }, ms); };
    $$('[data-m]', t).forEach((b) => (b.onclick = () => { const k = (knoepfe || [])[+b.getAttribute('data-m')]; weg(); if (k) k[1](); }));
    t.onpointerenter = () => clearTimeout(A._toast); t.onpointerleave = () => warte(4000);
    t.classList.add('zeigen'); warte(knoepfe && knoepfe.length ? 14000 : 4000);
  };
  /* Ruhige Zeile über der Bühne, bis jemand handelt oder sie schließt: { art, warn, text(), knopf(), tun() } */
  D.zeile = (o) => {
    const m = $('.mitte'); if (!m) return;
    let z = $('.datei-zeile', m); if (z && z._art === o.art && z._lang === GS.sprache) return;
    if (!z) { z = document.createElement('div'); z.className = 'datei-zeile'; z.setAttribute('role', 'status'); m.insertBefore(z, m.firstChild); }
    z._art = o.art; z._lang = GS.sprache;
    z.innerHTML = GS.ikon(o.warn ? 'exclamation-circle' : 'reload') + '<span>' + esc(o.text()) + '</span>' + (o.knopf ? '<button type="button" class="btn klein" data-tun>' + esc(o.knopf()) + '</button>' : '') +
      '<button type="button" class="btn klein flach nur-ic" data-zu aria-label="' + esc(tr('Hinweis schließen')) + '" title="' + esc(tr('Hinweis schließen')) + '">' + GS.ikon('close') + '</button>';
    D._zeile = o;
    if (o.knopf) $('[data-tun]', z).onclick = () => { D.zeileWeg(); o.tun(); };
    $('[data-zu]', z).onclick = () => D.zeileWeg();
  };
  D.zeileWeg = () => { D._zeile = null; const z = $('.datei-zeile'); if (z) z.remove(); };
  const top0 = A.topRendern;
  A.topRendern = function () { const r = top0.apply(this, arguments); if (D._zeile) D.zeile(D._zeile); return r; };   /* nach einem Sprachwechsel */

  /* Dialog, in dem die Eingabetaste gleich den Hauptknopf trifft */
  const dialog = (o) => { const d = A.dialog(o), b = $('.dlg-fuss .primaer', d); if (b) b.setAttribute('data-fokus', ''); return d; };
  const alsNeue = () => [tr('Als neue Datei speichern'), () => { D.speichern(true); }, true];
  const titelVon = (l) => (l.projekt.meta || {}).titel || tr('Ohne Titel');
  const HINDERNIS = {
    fremd: (f, l) => [tr('Das ist eine andere Präsentation'), tr('In „{f}“ steht „{t}“. vizfoo hat dort nichts geschrieben.', { f, t: titelVon(l) })],
    neuer: (f) => [tr('Die Datei stammt aus einer neueren Fassung'), tr('„{f}“ wurde mit einer neueren Fassung von vizfoo gespeichert. Damit nichts verloren geht, schreibt diese Fassung nicht hinein.', { f }), tr('Speichern Sie Ihren Stand als neue Datei. Öffnen Sie dann „{f}“ und ziehen Sie Ihre Datei dort in das Fenster.', { f })],
    keine: (f) => [tr('In der Datei steht keine vizfoo-Präsentation'), tr('In „{f}“ kann vizfoo nicht speichern. Der Inhalt der Datei ist unverändert.', { f })],
    weg: (f) => [tr('Die Datei ist nicht mehr da'), tr('„{f}“ wurde verschoben, umbenannt oder gelöscht.', { f })],
    recht: (f) => [tr('Nicht gespeichert'), tr('Der Browser darf „{f}“ nicht ändern. Erlauben Sie das Schreiben beim nächsten Versuch, oder speichern Sie Ihre Arbeit als neue Datei.', { f })]
  };
  D.hindernis = (art, name, l) => {
    const [titel, ...saetze] = HINDERNIS[art](name, l), kn = [[tr('Abbrechen'), null]];
    if (art === 'recht') kn.push([tr('Noch einmal versuchen'), () => { D.speichern(false); }]);
    else if (art !== 'neuer' && window.showOpenFilePicker) kn.push([tr('Andere Datei wählen'), () => { D.starten(D.waehlen); }]);
    dialog({ titel, schmal: true, inhalt: saetze.map((x) => '<p>' + esc(x) + '</p>').join(''), knoepfe: kn.concat([alsNeue()]) });
    return false;
  };

  /* ================================================================ Schreiben */
  const TYP = () => [{ description: GS.NAME + ' (HTML)', accept: { 'text/html': ['.html'] } }], MIME = { type: 'text/html;charset=utf-8' };
  const abgebrochen = (e) => !!e && e.name === 'AbortError';
  const schreibeText = async (h, html) => {
    const w = await h.createWritable();
    try { await w.write(new Blob([html], MIME)); await w.close(); }
    catch (e) { try { await w.abort(); } catch (x) { /* schon zu */ } throw e; }
  };
  const fertig = (s) => { if (A.stand === s.stand) { A.setDirty(false); if (GS.Sicherung) GS.Sicherung.gespeichert(); } };
  const standBilden = (st) => {
    A.p.meta.stand = A.zeitpunkt(); D.versionenSammeln([]);
    const html = A.serialisieren(st); return { html, stand: A.stand, ges: inRunde() ? null : { ...A.buch.S.ges } };
  };
  /* Schreiben samt Kontrolle; null: Jemand anderes hat gleichzeitig geschrieben */
  const schreibe = async (h, st) => {
    const s = standBilden(st); await schreibeText(h, s.html);
    if (h.getFile) {
      const n = await inhaltVon(h);
      if (n.text !== s.html) { const l = s.ges && D.lesen(n.text); if (!l || l.neuer || l.buch.id !== A.buch.id || !B.deckt(l.buch.S.ges, s.ges)) return null; }
      D.z.marke = n.marke; D.z.ges = s.ges;
    }
    D.z.name = h.name; return s;
  };
  const herunterladen = (name) => {
    const s = standBilden();
    A.download(new Blob([s.html], MIME), name); D.z.name = name; fertig(s);
    A.toast(A.handle ? tr('Als Download gespeichert: {name}', { name }) : tr('Als Download gespeichert: {name}. Diese Datei enthält Ihre Arbeit; öffnen Sie künftig sie.', { name }));
    return true;
  };
  D.erlaubt = async (h) => {
    if (!h.queryPermission) return true;
    if (await h.queryPermission({ mode: 'readwrite' }) === 'granted') return true;
    return !!h.requestPermission && await h.requestPermission({ mode: 'readwrite' }) === 'granted';
  };

  /* Meldung nach dem Speichern. Reste (offene Fassungen, Entferntes) nennt vizfoo nur, wenn sich ihre Zahl seit der letzten Meldung geändert hat */
  D.melden = (name, gem) => {
    if (gem && gem.schritt) {
      const kn = [[tr('Ansehen'), () => D.ansehen(gem.u, tr('Aus der Datei übernommen'))]];
      if (gem.u.fassungen) kn.push([tr('Zwei Fassungen'), () => F.oeffnen()]);
      kn.push([tr('Zurücknehmen'), () => D.zuruecknehmen(gem.schritt)]);
      return D.meldung(tr('Gespeichert. Aus der Datei übernommen: {l}.', { l: D.satz(gem.u) }), kn);
    }
    const r = F.reste(), kennz = r.fassungen + r.folien + r.anderes ? JSON.stringify(r) : '', neu = kennz && kennz !== D.z.gemeldet; D.z.gemeldet = kennz;
    if (!neu) return A.toast(tr('Gespeichert: {name}', { name }));
    const l = [r.fassungen ? tn(r.fassungen, '1 offene Fassung', '{n} offene Fassungen') : '', r.folien ? tn(r.folien, '1 entfernte Folie', '{n} entfernte Folien') : '', r.anderes ? tn(r.anderes, '1 entferntes Element', '{n} entfernte Elemente') : ''].filter(Boolean);
    D.meldung(l.length < 2 ? tr('Gespeichert. Die Datei enthält noch {l}.', { l: l[0] }) : tr('Gespeichert. Die Datei enthält noch {l} und {m}.', { l: l.slice(0, -1).join(', '), m: l[l.length - 1] }), [[tr('Bereinigte Kopie speichern'), () => D.kopieDialog()]]);
  };

  /* Während einer Runde: Stand der Runde mit dem vereinen, was in der Datei steht, nur für die Ausgabe; null bei anderer Präsentation.
     Das eigene Buch von vor der Runde kennt beide Seiten und verbindet sie; A.buch selbst bleibt unverändert */
  const rundenStand = (l) => {
    const st = A.standDatei(), b0 = st.buch && B.lesen(st.buch, JSON.parse(JSON.stringify(st.projekt))); if (!b0 || b0.neuer) return st;
    let r = { art: '' };
    if (A.buch && A.buch.id === b0.id && A.buch.S.ges[b0.ueb]) { const h = B.vereinen(A.buch, l.buch); if (h.art === 'vereint' || h.art === 'gleich') r = B.vereinen(h.buch, b0); }
    if (r.art !== 'vereint') r = B.vereinen(b0, l.buch);
    if (r.art === 'fremd') return null;
    const b = r.art === 'vereint' ? r.buch : b0; if (r.art === 'vergleich') B.anhaengen(b, B.neuesFenster(), r.ops);
    return Object.assign({}, st, { projekt: Object.assign(R.klon(b.S.p), { format: A.p.format, version: A.p.version, versionen: A.p.versionen }), buch: B.packen(b) });
  };
  /* In eine vorhandene Datei: lesen, vereinen, schreiben, nachlesen */
  D.inDatei = async (h) => {
    let gem = null;
    try {
      if (!(await D.erlaubt(h))) return D.hindernis('recht', h.name);
      for (let v = 0; v < D.VERSUCHE; v++) {
        let st;
        const n = h.getFile ? await inhaltVon(h) : { leer: true };
        if (!n.leer) {
          const l = D.lesen(n.text);
          if (!l || l.empf) return D.hindernis('keine', h.name);
          if (l.neuer) return D.hindernis('neuer', h.name);
          abschliessen();
          if (inRunde()) { st = rundenStand(l); if (!st) return D.hindernis('fremd', h.name, l); }
          else {
            const e = D.pruefe(l); if (e.art === 'fremd') return D.hindernis('fremd', h.name, l);
            const schritt = D.uebernehmen(e, l); if (schritt) gem = { schritt, u: e.u };
          }
        }
        const s = await schreibe(h, st);
        if (s) { A.handle = h; D.zeileWeg(); fertig(s); D.melden(h.name, gem); return true; }
      }
      D.meldung(tr('Nicht sicher gespeichert: „{f}“ wird gerade von jemand anderem geschrieben.', { f: h.name }), [[tr('Noch einmal speichern'), () => D.speichern(false)]]);
      return false;
    } catch (e) {
      if (e && e.name === 'NotFoundError') { if (A.handle === h) A.handle = null; return D.hindernis('weg', h.name); }
      if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) return D.hindernis('recht', h.name);
      console.warn(e); return herunterladen(A.dateiname('', '.html'));
    }
  };
  /* Dialog „Speichern unter“: Er leert die gewählte Datei, deshalb wird hier nichts vereint. vorher(): läuft, sobald eine Datei gewählt ist */
  D.neueDatei = async (vorher) => {
    const name = A.dateiname(A.studio() ? '' : tr('bearbeitet'), '.html'), los = () => { if (A.studio()) abschliessen(); if (vorher) vorher(); };
    let h = null;
    if (window.showSaveFilePicker) { try { h = await window.showSaveFilePicker({ suggestedName: name, types: TYP() }); } catch (e) { if (abgebrochen(e)) return false; } }
    los(); if (!h) return herunterladen(name);
    try {
      const s = await schreibe(h); if (!s) { A.handle = h; return D.inDatei(h); }
      A.handle = h; D.zeileWeg(); fertig(s);
      if (A.studio()) D.melden(h.name); else A.toast(tr('Gespeichert: {name}', { name: h.name }));
      return true;
    } catch (e) { return herunterladen(name); }
  };
  /* erstes Speichern einer doppelt angeklickten Datei: Dialog „Öffnen“, denn nur so darf vizfoo sie vorher lesen */
  D.waehlen = async () => {
    A.toast(tr('Wählen Sie „{f}“ und erlauben Sie das Schreiben.', { f: D.ausAdresse() }));
    let h;
    try { [h] = await window.showOpenFilePicker({ types: TYP(), multiple: false }); }
    catch (e) {
      if (!abgebrochen(e)) return herunterladen(A.dateiname('', '.html'));
      D.meldung(tr('Noch nicht gespeichert.'), [[tr('Als neue Datei speichern'), () => D.speichern(true)]]); return false;
    }
    try { localStorage.setItem(D.KENNT, 'ja'); } catch (e) { /* ohne Speicher */ }
    return D.inDatei(h);
  };
  const erstesMal = () => {
    let kennt = false; try { kennt = localStorage.getItem(D.KENNT) === 'ja'; } catch (e) { /* ohne Speicher */ }
    if (kennt) return D.starten(D.waehlen);
    const f = D.ausAdresse();
    dialog({ titel: tr('Speichern in „{f}“', { f }), schmal: true,
      inhalt: '<p>' + esc(tr('Der Browser weiß noch nicht, wo diese Datei liegt. Wählen Sie im nächsten Fenster „{f}“ aus und erlauben Sie das Schreiben.', { f })) + '</p><p>' + esc(tr('Das ist einmal je Fenster nötig. Hat inzwischen jemand anderes gespeichert, führt vizfoo beide Stände zusammen.')) + '</p>',
      knoepfe: [[tr('Abbrechen'), null], [tr('Als neue Datei speichern'), () => { D.speichern(true); }], [tr('Datei auswählen'), () => { D.starten(D.waehlen); }, true]] });
    return Promise.resolve(false);
  };
  /* nur ein Speichervorgang zur Zeit; ein zweiter Wunsch währenddessen läuft danach, wenn noch etwas offen ist */
  D.starten = (fn) => {
    if (D.laeuft) { D.nochmal = true; return D.laeuft; }
    D.laeuft = Promise.resolve(fn()).catch((e) => { console.warn(e); return false; }).then((r) => {
      D.laeuft = null; const noch = D.nochmal; D.nochmal = false;
      return noch && A.dirty && A.handle ? D.speichern(false) : r;
    });
    return D.laeuft;
  };
  D.speichern = (als) => {
    if (D.laeuft) { D.nochmal = true; return D.laeuft; }
    abschliessen();
    if (!A.studio()) return D.starten(() => D.empfaenger(als));
    if (!als && A.handle) return D.starten(() => D.inDatei(A.handle));
    if (!als && vonPlatte() && window.showOpenFilePicker) return erstesMal();
    return D.starten(() => D.neueDatei());
  };
  /* Bearbeitete Empfängerfassung: immer eine eigene neue Datei, ohne Vereinen */
  D.empfaenger = async (als) => {
    if (als || !A.handle) return D.neueDatei();
    try { const s = standBilden(); await schreibeText(A.handle, s.html); fertig(s); A.toast(tr('Gespeichert: {name}', { name: A.handle.name })); return true; }
    catch (e) { return herunterladen(A.dateiname(tr('bearbeitet'), '.html')); }
  };
  A.speichern = (saveAs) => D.speichern(!!saveAs);
  /* Vorlage, aus der etwas Eigenes wird: neue Kennung, danach lassen sich beide nicht mehr vereinen */
  D.alsEigene = () => D.starten(() => D.neueDatei(() => {
    const versionen = D.z.versionen;
    A.buch = B.ausStand(A.buch.S, B.neueId()); A.handle = null; D.z = Object.assign(leer(), { versionen }); A.setDirty(true);
  }));

  /* ================================================================ Bereinigte Kopie */
  D.WEGLASSEN = [['notizen', 'Notizen für den Vortrag', 'Notizen an den Schritten'], ['storyline', 'Storyline und Zielgruppe', 'Plan des Foliensatzes'], ['bausteine', 'Eigene Bausteine', 'Gespeicherte Vorlagen dieses Projekts'], ['versionen', 'Gesicherte Stände', 'Sie enthalten frühere Inhalte']];
  D.kopieDialog = () => {
    const box = document.createElement('div');
    box.innerHTML = '<p>' + esc(tr('Die Kopie enthält nur den jetzigen Stand: keine entfernten Folien, keine zweiten Fassungen, keine früheren Werte. Bearbeitet jemand die Kopie, können Sie sie später einarbeiten.')) + '</p><fieldset class="ko-wahl"><legend>' + esc(tr('Ebenfalls weglassen')) + '</legend>' +
      D.WEGLASSEN.map(([k, t, h]) => '<label><input type="checkbox" data-k="' + k + '" checked><span><b>' + esc(tr(t)) + '</b><small>' + esc(tr(h)) + '</small></span></label>').join('') + '</fieldset>';
    const los = () => { const ohne = {}; $$('[data-k]', box).forEach((n) => { ohne[n.getAttribute('data-k')] = n.checked; }); D.kopieSpeichern(ohne); };
    return A.dialog({ titel: tr('Bereinigte Kopie speichern'), schmal: true, inhalt: box, knoepfe: [[tr('Abbrechen'), null], [tr('Kopie speichern …'), los, true]] });
  };
  D.bereinige = (p, ohne) => {
    (p.grafiken || []).forEach((g) => { delete g.ki; }); if (p.meta) delete p.meta.ki;      /* Kennzeichnung und Regeln für KI gehören zur Runde */
    if (ohne.notizen) (p.grafiken || []).forEach((g) => [g].concat(g.teile || []).forEach((t) => { delete t.notizen; delete t.notiz; (t.schritte || []).forEach((s) => { if (s) delete s.notiz; }); }));
    if (ohne.storyline && p.meta) { delete p.meta.storyline; delete p.meta.zielgruppe; }
    if (ohne.bausteine && p.meta) p.meta.bausteine = [];
    return p;
  };
  /* Stand der Kopie. B.uebergeben trägt auch in das eigene Buch eine Marke ein: Die eigene Datei muss danach wieder gespeichert werden */
  D.kopieStand = (ohne) => {
    abschliessen();
    const kopie = B.uebergeben(inRunde() ? B.ausStand(N.S(), (GS.Runde || {}).id || A.buch.id) : A.buch, (p) => D.bereinige(p, ohne || {}));
    /* in einer Runde merkt sich der gemeinsame Stand die Marke, damit die Kopie später zurück kann */
    if (inRunde() && A.darfBearbeiten()) N.paket([], undefined, { [kopie.ueb]: 1 });
    const p = Object.assign(R.klon(kopie.S.p), { format: A.p.format, version: A.p.version, versionen: ohne && ohne.versionen ? [] : A.p.versionen });
    if (!inRunde()) A.setDirty(true);
    return { cfg: A.cfg, projekt: p, ansicht: { cur: A.cur }, buch: B.packen(kopie) };
  };
  D.kopieSpeichern = (ohne) => D.starten(async () => {
    const name = A.dateiname(tr('Kopie'), '.html'); let h = null;
    if (window.showSaveFilePicker) { try { h = await window.showSaveFilePicker({ suggestedName: name, types: TYP() }); } catch (e) { if (abgebrochen(e)) return false; } }
    const html = A.serialisieren(D.kopieStand(ohne));
    if (h) { try { await schreibeText(h, html); } catch (e) { h = null; } }
    if (!h) A.download(new Blob([html], MIME), name);
    D.meldung(tr('Bereinigte Kopie gespeichert: {f}. Speichern Sie auch Ihre eigene Datei, damit sich die Kopie später einarbeiten lässt.', { f: h ? h.name : name }), [[tr('Eigene Datei speichern'), () => D.speichern(false)]]);
    return true;
  });

  /* ================================================================ Fassung einarbeiten */
  D.istFassung = (f) => !!f && (/\.(html?|json)$/i.test(f.name || '') || /^(text\/html|application\/json)$/.test(f.type || ''));
  const kurz = (titel, text, knoepfe) => dialog({ titel, schmal: true, inhalt: '<p>' + esc(text) + '</p>', knoepfe });
  /* Datei prüfen, Überblick zeigen, nach Zustimmung einarbeiten. h: Verweis auf die Datei beim Ablegen (Versprechen oder null).
     Rückgabe, sobald entschieden ist: true, wenn eingearbeitet wurde */
  D.einarbeiten = async (f, h) => {
    let text, l, e;
    try { text = await f.text(); l = D.lesen(text); } catch (x) { A.toast(tr('Datei nicht lesbar: {f}', { f: x.message })); return false; }
    const griff = await Promise.resolve(h || null).catch(() => null);
    if (!l) {
      let o = null; try { o = JSON.parse(text); } catch (x) { /* keine JSON-Datei */ }
      if (o) A.jsonUebernehmen(o); else A.toast(tr('In der Datei steht kein gespeichertes {n}-Projekt', { n: GS.NAME }));
      return false;
    }
    abschliessen();
    try { e = D.pruefe(l); } catch (x) { console.warn(x); A.toast(tr('Datei nicht lesbar: {f}', { f: x.message })); return false; }
    if (e.art === 'neuer') { kurz(tr('Die Datei stammt aus einer neueren Fassung'), tr('Öffnen Sie „{f}“ mit Doppelklick und ziehen Sie Ihre eigene Datei dort in das Fenster.', { f: f.name })); return false; }
    if (e.art === 'fremd') {
      kurz(tr('Das ist eine andere Präsentation'), tr('In „{f}“ steht „{t}“. Einarbeiten lässt sich nur eine Fassung derselben Präsentation. Sie können aber einzelne Inhalte übernehmen.', { f: f.name, t: titelVon(l) }),
        [[tr('Abbrechen'), null], [tr('Inhalte übernehmen …'), () => { A.jsonUebernehmen(Object.assign({}, l.projekt, { format: GS.FORMAT })); }, true]]);
      return false;
    }
    D.zielMerken(l, griff);
    if (e.u.leer) { if (!inRunde()) D.uebernehmen(e, l); A.toast(tr('„{f}“ enthält nichts Neues. Ihre Präsentation ist auf demselben oder einem neueren Stand.', { f: f.name })); return false; }
    const box = D.uebersicht(e.u), vor = document.createElement('div');
    vor.innerHTML = '<p class="ue-vor">' + esc(tr('Aus „{f}“ kommen: {l}.', { f: f.name, l: D.satz(e.u) })) + '</p>' +
      (e.art === 'vergleich' ? '<p class="ue-vor">' + esc(l.empf ? tr('Die Datei ist eine bearbeitete Empfängerfassung. Was dort fehlt, gilt nicht als gelöscht; abweichende Folien stehen als zweite Fassung daneben.') : tr('Die Datei kennt die gemeinsame Vorgeschichte nicht. Was dort fehlt, gilt nicht als gelöscht; abweichende Folien stehen als zweite Fassung daneben.')) + '</p>' : '');
    box.insertBefore(vor, box.firstChild);
    const ja = await new Promise((gut) => {
      let j = false;
      dialog({ titel: tr('Fassung einarbeiten'), inhalt: box, zu: () => setTimeout(() => gut(j), 0), knoepfe: [[tr('Abbrechen'), null], [tr('Einarbeiten'), () => { j = true; }, true]] });
    });
    if (!ja) return false;
    l = D.lesen(text); e = D.pruefe(l);          /* neu rechnen: Inzwischen kann sich der eigene Stand geändert haben */
    const schritt = D.uebernehmen(e, l); if (!schritt) return false;
    D.meldung(tr('Eingearbeitet: {l}.', { l: D.satz(e.u) }), (e.u.fassungen ? [[tr('Zwei Fassungen ansehen'), () => F.oeffnen()]] : []).concat([[tr('Rückgängig'), () => D.zuruecknehmen(schritt)]]));
    return true;
  };
  /* Zum Speicherziel wird eine abgelegte Datei nur, wenn noch keines bekannt ist und Name und Kennung passen; eine Konfliktkopie nie */
  D.zielMerken = (l, h) => {
    if (!h || h.kind !== 'file' || A.handle || inRunde() || !vonPlatte() || l.empf || h.name.normalize('NFC') !== D.ausAdresse().normalize('NFC') || l.buch.id !== A.buch.id) return;
    A.handle = h;
  };
  D.dateiFragen = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.html,.htm,.json,text/html,application/json';
    inp.onchange = () => { if (inp.files[0]) D.einarbeiten(inp.files[0]); };
    inp.click();
  };
  /* Ablegen im ganzen Fenster. Ohne diese Behandlung würde der Browser die abgelegte HTML-Datei öffnen und das Fenster verlassen */
  const fassungDabei = (ev) => A.p && A.studio() && ev.dataTransfer && Array.from(ev.dataTransfer.items || []).some((x) => x.kind === 'file' && /^(text\/html|application\/json)$/.test(x.type));
  const zone = (an) => { document.body.classList.toggle('fassung-ablegen', an); if (an) document.body.setAttribute('data-ablegen', tr('Loslassen, um die Fassung einzuarbeiten')); };
  let zoneZeit = 0;
  document.addEventListener('dragover', (ev) => {
    if (!fassungDabei(ev) || $('.dlg-hg')) return;
    ev.preventDefault(); ev.stopPropagation(); ev.dataTransfer.dropEffect = 'copy';
    zone(true); clearTimeout(zoneZeit); zoneZeit = setTimeout(() => zone(false), 250);   /* dragover kommt laufend; bleibt es aus, ist der Zeiger fort */
  }, true);
  document.addEventListener('drop', (ev) => {
    zone(false);
    const dt = ev.dataTransfer, l = dt ? Array.from(dt.files || []).filter(D.istFassung) : [];
    if (!l.length || !A.p || !A.studio() || (ev.target.closest && ev.target.closest('.dlg-hg'))) return;
    ev.preventDefault(); ev.stopPropagation();
    const items = Array.from(dt.items || []).filter((x) => x.kind === 'file' && x.getAsFileSystemHandle), griff = l.length === 1 && items.length === 1 ? items[0].getAsFileSystemHandle() : null;
    (async () => { for (const f of l) await D.einarbeiten(f, griff); })();
  }, true);

  /* ================================================================ Gemeinsame Datei beobachten */
  D.schauen = () => D._schaut || (D._schaut = schaue().finally(() => { D._schaut = null; }));
  const schaue = async () => {
    const h = A.handle, ruht = () => A.handle !== h || D.laeuft || inRunde();
    if (!h || !h.getFile || ruht() || document.visibilityState !== 'visible' || !A.studio()) return;
    try {
      const f = await h.getFile(); if (f.lastModified === D.z.marke || ruht()) return;
      const l = D.lesen(await f.text()); if (!l || ruht()) return;      /* mitten im Schreiben: beim nächsten Mal */
      D.z.marke = f.lastModified;
      const name = h.name;
      if (l.neuer) return D.zeile({ art: 'neuer', warn: true, text: () => tr('„{f}“ wurde mit einer neueren Fassung von vizfoo gespeichert.', { f: name }) });
      if (!N._t) N.abgeben(A.undoS[A.undoS.length - 1]);
      const e = D.pruefe(l);
      if (e.art === 'fremd') return D.zeile({ art: 'fremd', warn: true, text: () => tr('In „{f}“ steht jetzt eine andere Präsentation.', { f: name }), knopf: () => tr('Als neue Datei speichern'), tun: () => D.speichern(true) });
      /* eigene, schon gespeicherte Arbeit muss in der Datei stehen; ein gleichzeitiges Speichern kann sie ersetzt haben */
      if (l.buch.id === A.buch.id && D.z.ges && !B.deckt(l.buch.S.ges, D.z.ges)) {
        A.setDirty(true);
        return D.zeile({ art: 'fehlt', warn: true, text: () => tr('In „{f}“ fehlt Arbeit, die Sie schon gespeichert hatten. Vermutlich hat jemand im selben Moment gespeichert.', { f: name }), knopf: () => tr('Erneut speichern'), tun: () => D.speichern(false) });
      }
      if (e.u.leer) { if (!N._t) D.uebernehmen(e, l); return D.zeileWeg(); }
      D.zeile({ art: 'neu', text: () => tr('Die Datei hat sich geändert.'), knopf: () => tr('Einarbeiten'), tun: () => D.ausDateiHolen() });
    } catch (e) { /* Datei kurz nicht erreichbar oder ohne Leserecht */ }
  };
  /* Einarbeiten aus der beobachteten Datei; enthält sie danach alles Eigene, ist nichts zu speichern */
  D.ausDateiHolen = () => D.starten(async () => {
    const h = A.handle; if (!h) return false;
    const n = await inhaltVon(h), l = D.lesen(n.text); if (!l) return false;
    abschliessen();
    const war = A.dirty, e = D.pruefe(l); if (e.art === 'neuer' || e.art === 'fremd') return D.hindernis(e.art, h.name, l);
    const schritt = D.uebernehmen(e, l); D.z.marke = n.marke; if (!schritt) return true;
    if (!war && e.art === 'vereint' && B.deckt(l.buch.S.ges, A.buch.S.ges)) { D.z.ges = { ...A.buch.S.ges }; A.setDirty(false); }
    D.meldung(tr('Aus der Datei übernommen: {l}.', { l: D.satz(e.u) }), [[tr('Ansehen'), () => D.ansehen(e.u, tr('Aus der Datei übernommen'))]].concat(e.u.fassungen ? [[tr('Zwei Fassungen'), () => F.oeffnen()]] : [], [[tr('Zurücknehmen'), () => D.zuruecknehmen(schritt)]]));
    return true;
  });
  setInterval(() => D.schauen(), D.TAKT);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') D.schauen(); });

  /* ================================================================ Menü und Befehlszeile */
  /* Offene Fassungen und Entferntes stehen nur im Menü, wenn die Folienliste mit ihren Zeichen gerade nicht zu sehen ist */
  const listeFehlt = () => { const l = $('.links'); return !l || !l.getClientRects().length || l.getBoundingClientRect().width < 40; };
  D.menu = () => [tr('Datei')].concat(listeFehlt() ? F.befehle().map((b) => [b[0], b[1], b[2]]) : [], [
    [tr('Fassung einarbeiten …'), tr('Datei wählen oder einfach in das Fenster ziehen'), () => D.dateiFragen()],
    [tr('Speichern unter …'), tr('Neue Datei, dieselbe Präsentation'), () => A.speichern(true)],
    [tr('Als eigene Präsentation speichern …'), tr('Etwa aus einer Vorlage; wird nicht mehr zusammengeführt'), () => D.alsEigene()],
    [tr('Bereinigte Kopie speichern …'), tr('Zum Weitergeben: ohne Entferntes und frühere Werte'), () => D.kopieDialog()]
  ]);
  D.befehle = () => [[tr('Fassung einarbeiten …'), tr('Änderungen aus einer anderen Datei übernehmen'), () => D.dateiFragen(), tr('zusammenführen vereinen datei')],
    [tr('Speichern unter …'), tr('Neue Datei, dieselbe Präsentation'), () => A.speichern(true)],
    [tr('Bereinigte Kopie speichern …'), tr('Zum Weitergeben: ohne Entferntes und frühere Werte'), () => D.kopieDialog(), tr('weitergeben')]];
})();
