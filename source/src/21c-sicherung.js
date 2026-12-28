/* vizfoo · Automatische Sicherung: ungespeicherte Änderungen überstehen Absturz, Neuladen und versehentliches Schließen
   Der Stand liegt nur im Browser dieses Geräts (IndexedDB) und verlässt es nicht. Er wird kurz nach jeder Änderung geschrieben und beim
   Speichern der Datei gelöscht. Beim nächsten Öffnen derselben Datei fragt vizfoo, ob der Stand wiederhergestellt werden soll.
   Am KI-Server (MCP) hält der Server den Stand, dort ist die Sicherung aus. Abschaltbar unter „Weitere Funktionen“. */
'use strict';

(() => {
  const A = GS.App, tr = GS.t, esc = GS.esc;
  const C = GS.Sicherung = { id: GS.uid('t'), VERZUG: 1200, TAGE: 30, MAX: 20, SCHALTER: GS.PRODUKT + '-sicherung' };
  const LAGER = 'staende';
  C.ort = () => location.origin + location.pathname;
  C.an = () => {
    if (!A.studio() || !window.indexedDB || document.querySelector('meta[name="vizfoo-bruecke"]')) return false;
    try { return localStorage.getItem(C.SCHALTER) !== 'aus'; } catch (e) { return true; }
  };
  C.schalten = (an) => {
    try { if (an) localStorage.removeItem(C.SCHALTER); else localStorage.setItem(C.SCHALTER, 'aus'); } catch (e) { /* ohne Speicher */ }
    if (an) { if (A.dirty) C.planen(); } else { clearTimeout(C._t); C.alle().then((l) => l.forEach((x) => C.loeschen(x.id))); }
  };
  /* ---------------------------------------------------------------- Datenbank */
  const db = () => C._db || (C._db = new Promise((gut, schlecht) => {
    const r = indexedDB.open(GS.PRODUKT + '-sicherung', 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LAGER, { keyPath: 'id' });
    r.onsuccess = () => gut(r.result); r.onerror = () => schlecht(r.error); r.onblocked = () => schlecht(new Error('blockiert'));
  }));
  const tun = async (art, f) => {
    try {
      const d = await db();
      return await new Promise((gut, schlecht) => { const t = d.transaction(LAGER, art), q = f(t.objectStore(LAGER)); t.oncomplete = () => gut(q && q.result); t.onerror = t.onabort = () => schlecht(t.error); });
    } catch (e) { C.fehler = String((e && e.message) || e); return null; }
  };
  C.alle = async () => (await tun('readonly', (l) => l.getAll())) || [];
  C.loeschen = (id) => tun('readwrite', (l) => l.delete(id));
  /* ---------------------------------------------------------------- Schreiben */
  C.planen = () => { if (!C.an()) return; clearTimeout(C._t); C._t = setTimeout(C.schreiben, C.VERZUG); };
  C.schreiben = async () => {
    clearTimeout(C._t); if (!C.an() || !A.dirty) return;
    const stand = A.stand;
    await tun('readwrite', (l) => l.put({ id: C.id, ort: C.ort(), zeit: Date.now(), titel: String(A.p.meta.titel || ''), version: GS.VERSION, stand: JSON.stringify({ cfg: A.cfg, projekt: A.p, ansicht: { cur: A.cur } }) }));
    /* inzwischen gespeichert: die eben geschriebene Sicherung ist überholt */
    if (!A.dirty) C.loeschen(C.id); else if (A.stand !== stand) C.planen();
  };
  C.erledigt = () => { clearTimeout(C._t); return C.loeschen(C.id); };
  /* ---------------------------------------------------------------- Beim Start */
  /* Ein offenes Fenster hält eine Sperre mit seiner Kennung; Stände ohne Sperre gehören zu geschlossenen oder abgestürzten Fenstern */
  C.offeneFenster = async () => {
    try { const q = await navigator.locks.query(); return new Set(q.held.map((x) => x.name)); } catch (e) { return new Set(); }
  };
  C.start = async () => {
    if (!C.an()) return;
    try { navigator.locks.request(GS.PRODUKT + '-' + C.id, () => new Promise(() => {})).catch(() => {}); } catch (e) { /* ohne Sperren */ }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') C.schreiben(); }); window.addEventListener('pagehide', () => C.schreiben());
    const jetzt = Date.now(), offen = await C.offeneFenster(), l = (await C.alle()).sort((a, b) => b.zeit - a.zeit);
    /* Stände offener Fenster gehören zu laufender Arbeit: weder anbieten noch aufräumen. Gezählt wird je Datei, damit die Arbeit an einer
       Datei nicht die Stände einer anderen verdrängt */
    const zu = l.filter((x) => x.id !== C.id && !offen.has(GS.PRODUKT + '-' + x.id)), jeOrt = {}, bleibt = zu.filter((x) => jetzt - x.zeit <= C.TAGE * 864e5 && (jeOrt[x.ort] = (jeOrt[x.ort] || 0) + 1) <= C.MAX);
    zu.forEach((x) => { if (!bleibt.includes(x)) C.loeschen(x.id); });
    const hier = bleibt.filter((x) => x.ort === C.ort());
    if (hier.length && !A.dirty) C.anbieten(hier);
  };
  /* Mehrere Fenster derselben Datei hinterlassen je einen eigenen Stand. Zur Wahl stehen alle; wiederhergestellt und gelöscht wird nur der
     gewählte, die übrigen bietet vizfoo beim nächsten Öffnen wieder an */
  C.zeit = (x) => A.zeitText(new Date(x.zeit).toISOString());
  C.wiederherstellen = (x, uebrig) => {
    let s = null; try { s = JSON.parse(x.stand); } catch (e) { return A.toast(tr('Die Sicherung ist nicht lesbar.')); }
    A.commit(() => { A.p = A.normalize(s.projekt); A.cur = s.ansicht && A.p.grafiken.some((g) => g.id === s.ansicht.cur) ? s.ansicht.cur : (A.p.grafiken[0] || {}).id; A.sel = null; A.auswahl.clear(); }, { was: 'alles' });
    /* erst löschen, wenn der Stand unter der Kennung dieses Fensters liegt */
    A.titelSetzen(); C.schreiben().then(async () => { if ((await C.alle()).some((y) => y.id === C.id)) C.loeschen(x.id); });
    A.toast(tr('Stand vom {z} wiederhergestellt', { z: C.zeit(x) }) + (uebrig ? '. ' + GS.tn(uebrig, 'Ein weiterer Stand bleibt gesichert und wird beim nächsten Öffnen angeboten.', '{n} weitere Stände bleiben gesichert und werden beim nächsten Öffnen angeboten.') : ''));
  };
  C.anbieten = (l) => {
    const titel = (x) => x.titel || tr('Ohne Titel'), weg = () => { l.forEach((y) => C.loeschen(y.id)); };
    if (l.length === 1) return A.dialog({ titel: tr('Nicht gespeicherte Änderungen gefunden'), schmal: true,
      inhalt: '<p>' + esc(tr('Das Projekt „{t}“ hat Änderungen vom {z}, die nicht in der Datei stehen.', { t: titel(l[0]), z: C.zeit(l[0]) })) + '</p><p>' + esc(tr('Die Sicherung liegt nur in diesem Browser.')) + '</p>',
      knoepfe: [[tr('Verwerfen'), weg], [tr('Wiederherstellen'), () => C.wiederherstellen(l[0], 0), true]] });
    /* Zahl der Grafiken und die zuletzt bearbeitete, damit sich Stände gleichen Titels unterscheiden */
    const angabe = (x) => { try { const s = JSON.parse(x.stand), gs = s.projekt.grafiken, g = gs.find((q) => q.id === (s.ansicht || {}).cur); return GS.tn(gs.length, '1 Grafik', '{n} Grafiken') + (g && g.titel ? ' · ' + tr('zuletzt „{t}“', { t: g.titel.length > 60 ? g.titel.slice(0, 58) + ' …' : g.titel }) : ''); } catch (e) { return ''; } };
    const box = document.createElement('div'); box.innerHTML = '<p>' + esc(tr('{n} Fenster wurden ohne Speichern geschlossen. Wählen Sie den Stand, mit dem Sie weiterarbeiten; die anderen bleiben gesichert.', { n: GS.fmt(l.length, 0) })) + '</p><ul class="si-liste">' +
      l.map((x, i) => '<li><span><b>' + esc(titel(x)) + '</b><small>' + esc([C.zeit(x), angabe(x)].filter(Boolean).join(' · ')) + '</small></span><button type="button" class="btn' + (i ? '' : ' primaer') + '" data-i="' + i + '" aria-label="' + esc(tr('„{t}“ vom {z} wiederherstellen', { t: titel(x), z: C.zeit(x) }) + (angabe(x) ? ', ' + angabe(x) : '')) + '">' + esc(tr('Wiederherstellen')) + '</button></li>').join('') + '</ul><p>' + esc(tr('Die Sicherung liegt nur in diesem Browser.')) + '</p>';
    A.dialog({ titel: tr('Nicht gespeicherte Änderungen gefunden'), schmal: true, inhalt: box, knoepfe: [[tr('Alle verwerfen'), weg], [tr('Später entscheiden'), null]] });
    box.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { b.closest('.dlg').querySelector('[data-zu]').click(); C.wiederherstellen(l[+b.getAttribute('data-i')], l.length - 1); }; });
  };
  /* Beschädigter Stand in der Datei: melden und die Rohdaten anbieten, statt still mit dem Beispielprojekt weiterzumachen */
  C.unlesbar = (roh) => {
    A.dialog({ titel: tr('Das gespeicherte Projekt ist nicht lesbar'), schmal: true,
      inhalt: '<p>' + esc(tr('Die Datei ist vermutlich unvollständig übertragen oder gespeichert worden. Angezeigt wird deshalb das Beispielprojekt.')) + '</p><p>' + esc(tr('Sichern Sie zuerst die Rohdaten. Speichern Sie nicht über diese Datei, sonst gehen die Reste verloren.')) + '</p>',
      knoepfe: [[tr('Schließen'), null], [tr('Rohdaten sichern'), () => { A.download(new Blob([roh], { type: 'application/json;charset=utf-8' }), GS.dateiname(tr('Rohdaten'), '.json')); }, true]] });
  };
})();
